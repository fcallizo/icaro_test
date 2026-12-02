'use client';

import { type SubmitEvent, useEffect, useState } from 'react';
import { LandingSelector } from '@/components/LandingSelector';
import { CinemaScreen } from '@/components/cinema/CinemaScreen';
import { WeddingScreen } from '@/components/wedding/WeddingScreen';
import { StatusToast, StatusToastTone } from '@/components/common/StatusToast';
import { CalendarBlockRange } from '@/lib/private-types';
import { DEFAULT_WEDDING_PRICES, WeddingOffer, WeddingPrices } from '@/lib/wedding-form';
import { DEFAULT_CINEMA_PRICES, CinemaPrice } from '@/lib/cinema-forms';
import { EventType, PageTheme, PageView } from '@/lib/properties';

type RequestItem = {
  id: string;
  type: EventType;
  nombre: string;
  email: string;
  telefono?: string;
  fecha: string;
  status?: string;
  lugar?: string;
  detalles?: string;
  tipo?: string;
  presupuesto?: string;
  created_at?: string;
};

const initialWeddingForm = {
  nombre: '',
  email: '',
  telNovia: '',
  fecha: '',
  tipoPack: '',
  ceremonia: '',
  detalles: '',
};

const initialProductionForm = {
  nombre: '',
  email: '',
  telefono: '',
  fecha: '',
  tipo: '',
  presupuesto: '',
  detalles: '',
};

export default function HomePage() {
  const [view, setView] = useState<PageView>('selector');
  const [weddingForm, setWeddingForm] = useState(initialWeddingForm);
  const [productionForm, setProductionForm] = useState(initialProductionForm);
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [blockedRanges, setBlockedRanges] = useState<CalendarBlockRange[]>([]);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);
  const [unifyCalendars, setUnifyCalendars] = useState(false);
  const [weddingPrices, setWeddingPrices] = useState<WeddingPrices>(DEFAULT_WEDDING_PRICES);
  const [cinemaPrices, setCinemaPrices] = useState<CinemaPrice[]>(DEFAULT_CINEMA_PRICES);
  const [weddingOffers, setWeddingOffers] = useState<WeddingOffer[]>([]);
  const [toast, setToast] = useState<{ message: string; tone: StatusToastTone; surface?: PageTheme } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const loadRequests = async () => {
      try {
        const response = await fetch('/api/requests');
        if (!response.ok) {
          throw new Error('La solicitud de disponibilidad no se completó.');
        }

        const data = await response.json();
        if (data.dbConfigured !== true) {
          setAvailabilityError('No se pudo cargar la disponibilidad. El calendario puede no estar actualizado; recarga la página antes de elegir una fecha.');
          return;
        }

        if (Array.isArray(data.requests)) {
          setRequests(data.requests);
        }
        if (Array.isArray(data.blockedRanges)) {
          setBlockedRanges(data.blockedRanges as CalendarBlockRange[]);
        }
        setUnifyCalendars(Boolean(data.unifyCalendars));
        if (data.weddingPrices) setWeddingPrices(data.weddingPrices as WeddingPrices);
        if (data.cinemaPrices) setCinemaPrices(data.cinemaPrices as CinemaPrice[]);
        if (Array.isArray(data.weddingOffers)) setWeddingOffers(data.weddingOffers as WeddingOffer[]);
        setAvailabilityError(null);
      } catch (error) {
        console.warn('No se pudieron cargar las solicitudes:', error);
        setAvailabilityError('No se pudo cargar la disponibilidad. El calendario puede no estar actualizado; recarga la página antes de elegir una fecha.');
      }
    };

    loadRequests();
  }, []);

  const handleWeddingSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const companyWebsite = new FormData(event.currentTarget).get('companyWebsite');
    setIsSubmitting(true);
    setToast(null);
    try {
      const response = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'wedding',
          companyWebsite,
          ...weddingForm,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Error al guardar la solicitud');
      }

      setRequests((current) => [data.request, ...current]);
      setWeddingForm(initialWeddingForm);
      setToast({ message: '¡Solicitud de boda enviada correctamente!', tone: 'success', surface: 'light' });
    } catch (error) {
      setToast({ message: error instanceof Error ? error.message : 'No se pudo enviar.', tone: 'error', surface: 'light' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleProductionSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const companyWebsite = new FormData(event.currentTarget).get('companyWebsite');
    setIsSubmitting(true);
    setToast(null);

    try {
      const response = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'production',
          companyWebsite,
          ...productionForm,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Error al guardar la producción');
      }

      setRequests((current) => [data.request, ...current]);
      setProductionForm(initialProductionForm);
      setToast({ message: '¡Solicitud de producción enviada correctamente!', tone: 'success' });
    } catch (error) {
      setToast({ message: error instanceof Error ? error.message : 'No se pudo enviar.', tone: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (view === 'selector') {
    return <LandingSelector onSelect={setView} />;
  }

  if (view === 'cinema') {
    return (
      <>
        <CinemaScreen
          onBackToHome={() => setView('selector')}
          onShowWedding={() => setView('wedding')}
          productionForm={productionForm}
          setProductionForm={setProductionForm}
          requests={requests}
          blockedRanges={blockedRanges}
          availabilityError={availabilityError}
          cinemaPrices={cinemaPrices}
          unifyCalendars={unifyCalendars}
          isSubmitting={isSubmitting}
          onProductionSubmit={handleProductionSubmit}
        />
        <StatusToast message={toast?.message || ''} tone={toast?.tone || 'success'} surface={toast?.surface} onDismiss={() => setToast(null)} />
      </>
    );
  }

  return (
    <>
      <WeddingScreen
        onBackToHome={() => setView('selector')}
        onShowCinema={() => setView('cinema')}
        weddingForm={weddingForm}
        setWeddingForm={setWeddingForm}
        requests={requests}
        blockedRanges={blockedRanges}
        availabilityError={availabilityError}
        unifyCalendars={unifyCalendars}
        weddingPrices={weddingPrices}
        weddingOffers={weddingOffers}
        isSubmitting={isSubmitting}
        onWeddingSubmit={handleWeddingSubmit}
      />
      <StatusToast message={toast?.message || ''} tone={toast?.tone || 'success'} surface={toast?.surface} onDismiss={() => setToast(null)} />
    </>
  );
}
