import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { createRateLimitBucket, consumeRateLimitBuckets } from '@/lib/rate-limit';
import { createEmailSender } from '@/lib/email';
import { getPrivatePasswordUrl, issuePrivateAuthToken, normalizeEmail } from '@/lib/private-account';

const GENERIC_RESPONSE = {
  message: 'Si el correo está asociado a una cuenta, recibirás instrucciones para establecer la contraseña. Revisa también la carpeta de spam.',
};
const SERVICE_UNAVAILABLE_RESPONSE = {
  error: 'El servicio de recuperación no está disponible en este momento. Inténtalo más tarde.',
};
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type PasswordResetFailureStage =
  | 'database_unconfigured'
  | 'email_provider_unconfigured'
  | 'password_url_unconfigured'
  | 'token_creation_failed'
  | 'email_delivery_failed'
  | 'token_cleanup_failed'
  | 'request_processing_failed';

function logPasswordResetFailure(
  requestId: string,
  stage: PasswordResetFailureStage,
  error?: unknown,
) {
  console.error(JSON.stringify({
    event: 'private_password_reset_failure',
    requestId,
    stage,
    ...(error instanceof Error ? { errorName: error.name } : {}),
  }));
}

export async function POST(request: NextRequest) {
  const requestId = randomUUID();
  const respond = (body: { message: string } | { error: string }, status = 200) =>
    NextResponse.json(body, { status, headers: { 'x-request-id': requestId } });

  const parsedPayload: unknown = await request.json().catch(() => ({}));
  const payload = typeof parsedPayload === 'object' && parsedPayload !== null && !Array.isArray(parsedPayload)
    ? parsedPayload as Record<string, unknown>
    : {};
  const email = typeof payload.email === 'string' ? normalizeEmail(payload.email) : '';
  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return respond({ error: 'Introduce un correo electrónico válido.' }, 400);
  }

  const db = sql;
  if (!db) {
    logPasswordResetFailure(requestId, 'database_unconfigured');
    return respond(SERVICE_UNAVAILABLE_RESPONSE, 503);
  }

  try {
    const rawIp = request.headers.get('x-real-ip')
      ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    const clientIp = rawIp && isIP(rawIp) ? rawIp : 'unknown';
    const retryAfter = await consumeRateLimitBuckets([
      { bucketKey: createRateLimitBucket('password-reset-ip', clientIp), maxAttempts: 20, windowSeconds: 900, cooldownSeconds: 900 },
      { bucketKey: createRateLimitBucket('password-reset-email', email), maxAttempts: 5, windowSeconds: 900, cooldownSeconds: 900 },
    ]);
    if (retryAfter > 0) {
      return respond(GENERIC_RESPONSE);
    }

    const sender = createEmailSender();
    if (!sender) {
      logPasswordResetFailure(requestId, 'email_provider_unconfigured');
      return respond(SERVICE_UNAVAILABLE_RESPONSE, 503);
    }

    if (!getPrivatePasswordUrl(request, 'configuration-check')) {
      logPasswordResetFailure(requestId, 'password_url_unconfigured');
      return respond(SERVICE_UNAVAILABLE_RESPONSE, 503);
    }

    const [user] = await db`
      SELECT id::text AS id, email FROM users WHERE LOWER(email) = ${email} LIMIT 1;
    `;
    if (!user) return respond(GENERIC_RESPONSE);

    let token: string;
    try {
      token = await issuePrivateAuthToken(user.id, 'reset');
    } catch (error) {
      logPasswordResetFailure(requestId, 'token_creation_failed', error);
      return respond(GENERIC_RESPONSE);
    }

    const removeResetToken = async () => {
      try {
        await db`DELETE FROM private_auth_tokens WHERE user_id = ${user.id}::uuid;`;
      } catch (error) {
        logPasswordResetFailure(requestId, 'token_cleanup_failed', error);
      }
    };

    const actionUrl = getPrivatePasswordUrl(request, token);
    if (!actionUrl) {
      logPasswordResetFailure(requestId, 'password_url_unconfigured');
      await removeResetToken();
      return respond(GENERIC_RESPONSE);
    }

    try {
      await sender({
        to: user.email,
        subject: 'Restablece tu contraseña de Ícaro Studio',
        text: 'Hemos recibido una solicitud para establecer o restablecer la contraseña de tu cuenta privada. Si no has sido tú, ignora este mensaje. El enlace caduca en una hora.',
        action: { label: 'Establecer contraseña', url: actionUrl },
        footer: 'Este mensaje contiene un enlace de seguridad para el área privada de Ícaro Studio.',
      });
    } catch (error) {
      logPasswordResetFailure(requestId, 'email_delivery_failed', error);
      await removeResetToken();
    }

    return respond(GENERIC_RESPONSE);
  } catch (error) {
    logPasswordResetFailure(requestId, 'request_processing_failed', error);
    return respond(SERVICE_UNAVAILABLE_RESPONSE, 503);
  }
}
