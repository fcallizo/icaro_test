'use client';

import { useEffect, useState } from 'react';

type PromoKind = 'cinema' | 'wedding';
type VideoState =
  | { status: 'loading' }
  | { status: 'ready'; url: string }
  | { status: 'empty' }
  | { status: 'error'; message: string };

export function CloudinaryPromoVideo({ kind }: { kind: PromoKind }) {
  const [videoState, setVideoState] = useState<VideoState>({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();

    const loadVideo = async () => {
      try {
        const response = await fetch(`/api/promo-video?kind=${kind}`, {
          signal: controller.signal,
          cache: 'no-store',
        });
        const data = (await response.json()) as { video?: string | null; error?: string };

        if (!response.ok) {
          throw new Error(data.error || 'No se pudo cargar el vídeo promocional.');
        }

        setVideoState(
          data.video
            ? { status: 'ready', url: data.video }
            : { status: 'empty' }
        );
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error('No se pudo cargar el vídeo promocional:', error);
        setVideoState({
          status: 'error',
          message: error instanceof Error ? error.message : 'No se pudo cargar el vídeo promocional.',
        });
      }
    };

    loadVideo();
  }, [kind]);

  if (videoState.status === 'ready') {
    return (
      <video
        src={videoState.url}
        autoPlay
        loop
        playsInline
        preload="metadata"
        className="hero-video"
      />
    );
  }

  if (videoState.status === 'loading') {
    return (
      <div className="promo-video-loading" role="status" aria-live="polite">
        <span className="promo-video-spinner" aria-hidden="true" />
      </div>
    );
  }

  if (videoState.status === 'empty') {
    return (
      <div className="promo-video-empty" role="status">
        <span className="promo-video-empty-accent" aria-hidden="true" />
        <p>No hay ningún vídeo promocional publicado en este momento.</p>
      </div>
    );
  }

  return <p role="alert">{videoState.message}</p>;
}
