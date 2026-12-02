import { type Dispatch, type SetStateAction, type SubmitEvent, useState } from 'react';
import { CalendarRequest } from '@/components/common/AvailabilityCalendar';
import { PageHeader } from '@/components/common/PageHeader';
import { PublicLegalFooter } from '@/components/common/PublicLegalFooter';
import { CalendarBlockRange } from '@/lib/private-types';

import { WeddingVideoTab } from './tabs/WeddingVideoTab';
import { WeddingInfoTab } from './tabs/WeddingInfoTab';
import { WeddingReserveTab } from './tabs/WeddingReserveTab';
import { WeddingWorksTab } from './tabs/WeddingWorksTab';
import { ReserveWeddingForm, WeddingPrices, WeddingOffer } from '@/lib/wedding-form';
import { TabMode } from '@/lib/properties';
import { WeddingAboutMeTab } from './tabs/WeddingAboutMeTab';

type WeddingScreenProps = {
  onBackToHome: () => void;
  onShowCinema: () => void;
  weddingForm: ReserveWeddingForm;
  setWeddingForm: Dispatch<SetStateAction<ReserveWeddingForm>>;
  requests: CalendarRequest[];
  blockedRanges: CalendarBlockRange[];
  availabilityError: string | null;
  unifyCalendars: boolean;
  weddingPrices: WeddingPrices;
  weddingOffers: WeddingOffer[];
  isSubmitting: boolean;
  onWeddingSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
};

export function WeddingScreen({
  onBackToHome,
  onShowCinema,
  weddingForm,
  setWeddingForm,
  requests,
  blockedRanges,
  availabilityError,
  unifyCalendars,
  weddingPrices,
  weddingOffers,
  isSubmitting,
  onWeddingSubmit,
}: WeddingScreenProps) {
  const [activeTab, setActiveTab] = useState<TabMode>('video');

  return (
    <div className="page-shell page-shell-tabs page-shell-bodas">
      <PageHeader
        view="wedding"
        theme="light"
        onHome={onBackToHome}
        onCinema={onShowCinema}
        onWedding={() => setActiveTab('video')}
      />

      <main className="content-section content-section-tabs weddings-mode">
        <div className="tabs" role="tablist" aria-label="Servicios de bodas">
          <button type="button" role="tab" aria-selected={activeTab === 'video'} className={activeTab === 'video' ? 'tab active' : 'tab'} onClick={() => setActiveTab('video')}>Inicio</button>
          <button type="button" role="tab" aria-selected={activeTab === 'info'} className={activeTab === 'info' ? 'tab active' : 'tab'} onClick={() => setActiveTab('info')}>Hacemos realidad vuestoros sueños</button>
          <button type="button" role="tab" aria-selected={activeTab === 'trabajos'} className={activeTab === 'trabajos' ? 'tab active' : 'tab'} onClick={() => setActiveTab('trabajos')}>Bodas realizadas</button>
          <button type="button" role="tab" aria-selected={activeTab === 'reserva'} className={activeTab === 'reserva' ? 'tab active' : 'tab'} onClick={() => setActiveTab('reserva')}>Hablemos de vuestra boda</button>
          <button type="button" role="tab" aria-selected={activeTab === 'sobreMi'} className={activeTab === 'sobreMi' ? 'tab active' : 'tab'} onClick={() => setActiveTab('sobreMi')}>Sobre Mi</button>
        </div>

        {activeTab === 'video' && (
          <WeddingVideoTab />
        )}

        {activeTab === 'trabajos' && <WeddingWorksTab />}

        {activeTab === 'info' && (
          <WeddingInfoTab
            prices={weddingPrices}
            offers={weddingOffers}
            onReserve={() => setActiveTab('reserva')}
          />
        )}

        {activeTab === 'reserva' && (
          <WeddingReserveTab
            weddingForm={weddingForm}
            setWeddingForm={setWeddingForm}
            requests={requests}
            blockedRanges={blockedRanges}
            availabilityError={availabilityError}
            unifyCalendars={unifyCalendars}
            isSubmitting={isSubmitting}
            onWeddingSubmit={onWeddingSubmit}
          />
        )}

        {activeTab === 'sobreMi' && (
          <WeddingAboutMeTab />
        )}
      </main>
      <PublicLegalFooter />
    </div>
  );
}
