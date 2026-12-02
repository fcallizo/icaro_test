'use client';

import { type SubmitEvent, useState } from 'react';
import Link from 'next/link';
import { StatusToast, StatusToastTone } from '@/components/common/StatusToast';
import { PageTheme } from '@/lib/properties';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: StatusToastTone; surface?: PageTheme } | null>(null);
  
  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/private/password-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const responseBody: unknown = await response.json().catch(() => null);
      const data = typeof responseBody === 'object' && responseBody !== null
        ? responseBody as Record<string, unknown>
        : {};
      if (!response.ok) {
        throw new Error(typeof data.error === 'string' ? data.error : 'No se pudo procesar la solicitud. Inténtalo más tarde.');
      }
      if (typeof data.message !== 'string') {
        throw new Error('No se pudo procesar la solicitud. Inténtalo más tarde.');
      }
      setToast({ message: data.message, tone: 'success' });
    } catch (submitError) {
      setToast({ message: submitError instanceof Error ? submitError.message : 'No se pudo procesar la solicitud.', tone: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="page-shell private-page">
      <div className="grain-layer" />
      <section className="private-account-card">
        <span className="eyebrow">ÁREA PRIVADA</span>
        <h1>Restablecer contraseña</h1>
        <p>Introduce el correo de tu cuenta. Si está asociado a una cuenta, recibirás instrucciones para establecer una nueva contraseña. Revisa también la carpeta de spam.</p>
        <form className="private-login-form" onSubmit={handleSubmit}>
          <label htmlFor="reset-email">Correo electrónico</label>
          <input
            id="reset-email"
            type="email"
            autoComplete="email"
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <button type="submit" className="private-gold-button" disabled={isSubmitting}>
            {isSubmitting ? 'Enviando...' : 'Enviar enlace'}
          </button>
        </form>
        <Link href="/private" className="private-forgot-link">Volver al inicio de sesión</Link>
      </section>
      <StatusToast message={toast?.message || ''} tone={toast?.tone || 'success'} surface={toast?.surface} onDismiss={() => setToast(null)} />
    </main>
  );
}
