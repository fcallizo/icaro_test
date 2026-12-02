import { randomBytes, createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { PRIVATE_SESSION_COOKIE, getPrivateSessionUser } from '@/lib/private-auth';

const appUrl = process.env.NEXT_PUBLIC_APP_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '');


function isUuid(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

function createToken() {
  return randomBytes(32).toString('base64url');
}

async function isAuthenticated(request: NextRequest) {
  return Boolean(await getPrivateSessionUser(request.cookies.get(PRIVATE_SESSION_COOKIE)?.value));
}

async function isAdmin(request: NextRequest) {
  const user = await getPrivateSessionUser(request.cookies.get(PRIVATE_SESSION_COOKIE)?.value);
  return Boolean(user?.isAdmin);
}

export async function GET(request: NextRequest) {
  if (!(await isAuthenticated(request))) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }
  if (!sql) {
    return NextResponse.json({ error: 'La base de datos no está configurada.' }, { status: 503 });
  }


  const [members, events] = await Promise.all([
    sql`
      SELECT id, name, created_at AS "createdAt", revoked_at AS "revokedAt"
      FROM event_members
      ORDER BY created_at DESC;
    `,
    sql`
      SELECT e.id, e.type AS type, e.event_date AS date,
        COALESCE(w.name, p.name, 'Evento') AS "clientName",
        COALESCE(w.location, p.location) AS location,
        COALESCE((
          SELECT json_agg(a.member_id)
          FROM event_assignments a
          WHERE a.event_id = e.id
        ), '[]'::json) AS "collaboratorIds"
      FROM events e
      LEFT JOIN wedding_requests w
        ON w.event_id = COALESCE(e.parent_event_id, e.id)
        AND e.type IN ('wedding', 'prewedding', 'postwedding')
      LEFT JOIN production_requests p
        ON p.event_id = e.id AND e.type = 'production'
      WHERE e.status = 'confirmed' AND e.event_date IS NOT NULL
      ORDER BY e.event_date, e.type;
    `,
  ]);

  return NextResponse.json(
    { members, events },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}

export async function POST(request: NextRequest) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }
  if (!sql) {
    return NextResponse.json({ error: 'La base de datos no está configurada.' }, { status: 503 });
  }

  const payload: unknown = await request.json().catch(() => ({}));
  const name = typeof payload === 'object' && payload !== null && 'name' in payload
    ? payload.name
    : undefined;
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
    return NextResponse.json({ error: 'Indica un nombre de hasta 100 caracteres.' }, { status: 400 });
  }


  const token = createToken();
  const [member] = await sql`
    INSERT INTO event_members (name, token_hash)
    VALUES (${name.trim()}, ${hashToken(token)})
    RETURNING id, name, created_at AS "createdAt", revoked_at AS "revokedAt";
  `;

  const link = new URL(`/equipo/${token}`, appUrl).toString();
  return NextResponse.json(
    { member, link },
    { status: 201, headers: { 'Cache-Control': 'private, no-store' } },
  );
}

export async function PATCH(request: NextRequest) {
  if (!(await isAuthenticated(request))) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }
  if (!sql) {
    return NextResponse.json({ error: 'La base de datos no está configurada.' }, { status: 503 });
  }

  const payload: unknown = await request.json().catch(() => ({}));
  if (typeof payload !== 'object' || payload === null || !('action' in payload)) {
    return NextResponse.json({ error: 'La acción no es válida.' }, { status: 400 });
  }
  const action = payload.action;


  if (action === 'assign') {
    const memberId = 'memberId' in payload ? payload.memberId : undefined;
    const eventIds = 'eventIds' in payload ? payload.eventIds : undefined;
    if (!isUuid(memberId) || !Array.isArray(eventIds) || eventIds.length > 500 || !eventIds.every(isUuid)) {
      return NextResponse.json({ error: 'La asignación no es válida.' }, { status: 400 });
    }

    const uniqueEventIds = Array.from(new Set(eventIds));
    if (uniqueEventIds.length !== eventIds.length) {
      return NextResponse.json({ error: 'La lista contiene eventos duplicados.' }, { status: 400 });
    }

    const [member] = await sql`
      SELECT id FROM event_members WHERE id = ${memberId} AND revoked_at IS NULL LIMIT 1;
    `;
    if (!member) {
      return NextResponse.json({ error: 'No se encontró un colaborador activo.' }, { status: 404 });
    }

    const validEvents = uniqueEventIds.length
      ? await sql`
        SELECT id FROM events
        WHERE id = ANY(${uniqueEventIds}::uuid[]) AND status = 'confirmed';
      `
      : [];
    if (validEvents.length !== uniqueEventIds.length) {
      return NextResponse.json({ error: 'La asignación incluye eventos no confirmados o inexistentes.' }, { status: 400 });
    }

    await sql`
      WITH removed AS (
        DELETE FROM event_assignments WHERE member_id = ${memberId}
        RETURNING member_id
      ), delete_barrier AS (
        SELECT COUNT(*) FROM removed
      ), inserted AS (
        INSERT INTO event_assignments (member_id, event_id)
        SELECT ${memberId}, e.id
        FROM events e CROSS JOIN delete_barrier
        WHERE e.id = ANY(${uniqueEventIds}::uuid[]) AND e.status = 'confirmed'
        RETURNING event_id
      )
      SELECT COUNT(*) FROM inserted;
    `;
    return NextResponse.json({ success: true });
  }

  if (action === 'rotate') {
    if (!(await isAdmin(request))) {
      return NextResponse.json({ error: 'No autorizado.' }, { status: 403 });
    }

    const memberId = 'memberId' in payload ? payload.memberId : undefined;
    if (!isUuid(memberId)) {
      return NextResponse.json({ error: 'El colaborador no es válido.' }, { status: 400 });
    }

    const token = createToken();
    const [member] = await sql`
      UPDATE event_members SET token_hash = ${hashToken(token)}
      WHERE id = ${memberId} AND revoked_at IS NULL
      RETURNING id;
    `;
    if (!member) {
      return NextResponse.json({ error: 'No se encontró un colaborador activo.' }, { status: 404 });
    }

    const link = new URL(`/equipo/${token}`, appUrl).toString();
    return NextResponse.json({ link }, { headers: { 'Cache-Control': 'private, no-store' } });
  }

  return NextResponse.json({ error: 'La acción no es válida.' }, { status: 400 });
}

export async function DELETE(request: NextRequest) {
  if (!(await isAdmin(request))) {
    return NextResponse.json({ error: 'No autorizado.' }, { status: 401 });
  }
  if (!sql) {
    return NextResponse.json({ error: 'La base de datos no está configurada.' }, { status: 503 });
  }

  const payload: unknown = await request.json().catch(() => ({}));
  const memberId = typeof payload === 'object' && payload !== null && 'memberId' in payload
    ? payload.memberId
    : undefined;
  if (!isUuid(memberId)) {
    return NextResponse.json({ error: 'El colaborador no es válido.' }, { status: 400 });
  }


  const [revoked] = await sql`
    WITH revoked AS (
      UPDATE event_members SET revoked_at = NOW()
      WHERE id = ${memberId} AND revoked_at IS NULL
      RETURNING id
    ), removed AS (
      DELETE FROM event_assignments
      WHERE member_id = (SELECT id FROM revoked)
    )
    SELECT id FROM revoked;
  `;
  if (!revoked) {
    return NextResponse.json({ error: 'No se encontró un colaborador activo.' }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
