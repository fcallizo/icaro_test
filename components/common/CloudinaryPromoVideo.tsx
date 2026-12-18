'use client';

import { useEffect, useRef, useState } from 'react';

type PromoKind = 'cinema' | 'wedding';
type VideoState =
  | { status: 'loading' }
  | { status: 'ready'; url: string }
  | { status: 'empty' }
  | { status: 'error'; message: string };

export function CloudinaryPromoVideo({ kind }: { kind: PromoKind }) {
  const [videoState, setVideoState] = useState<VideoState>({ status: 'loading' });
  const [isFullscreenOpen, setIsFullscreenOpen] = useState(false);
  const fullscreenButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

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

  useEffect(() => {
    if (!isFullscreenOpen) return;

    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsFullscreenOpen(false);
    };

    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      fullscreenButtonRef.current?.focus();
    };
  }, [isFullscreenOpen]);

  if (videoState.status === 'ready') {
    return (
      <>
        <div className="promo-video-container">
          <video
            src={videoState.url}
            autoPlay={!isFullscreenOpen}
            loop={!isFullscreenOpen}
            playsInline
            preload="metadata"
            className="hero-video"
          />
          <button
            type="button"
            className="promo-video-fullscreen-button"
            ref={fullscreenButtonRef}
            onClick={() => setIsFullscreenOpen(true)}
            aria-haspopup="dialog"
            aria-label="Ver vídeo en pantalla completa"
            title="Ver vídeo en pantalla completa"
          >
            <span className="icon-mask icon-maxim" aria-hidden="true" />
            {/* <svg
              viewBox="0 0 24 24"
              width="24"
              height="24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" />
            </svg> */}
          </button>
        </div>
        {isFullscreenOpen && (
          <div
            className="works-lightbox promo-video-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label="Vídeo promocional"
            onClick={() => setIsFullscreenOpen(false)}
          >
            <button
              type="button"
              className="works-lightbox-close"
              ref={closeButtonRef}
              onClick={() => setIsFullscreenOpen(false)}
              aria-label="Cerrar vídeo"
            >
              ×
            </button>
            <video
              src={videoState.url}
              className="promo-video-lightbox-player"
              controls
              autoPlay
              playsInline
              preload="metadata"
              onClick={(event) => event.stopPropagation()}
            />
          </div>
        )}
      </>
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
