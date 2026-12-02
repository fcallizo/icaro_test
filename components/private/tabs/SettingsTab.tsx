'use client';

import { type SubmitEvent, useState } from 'react';
import { WeddingPrices } from '@/lib/wedding-form';
import { createFormFields } from '@/components/common/FormFields';
import { CinemaOffersManager } from '@/components/private/tabs/CinemaOffersManager';
import { WeddingOffersManager } from '@/components/private/tabs/WeddingOffersManager';

type SettingsTabProps = {
  unifyCalendars: boolean;
  historyRange: number;
  isSavingCalendarSetting: boolean;
  onCalendarUnificationChange: (unify: boolean) => void;
  onHistoryRangeChange: (range: number) => void;
  weddingPrices: WeddingPrices;
  isSavingWeddingPrices: boolean;
  onSaveWeddingPrices: (prices: WeddingPrices) => void;
};

type PriceDraft = Record<keyof WeddingPrices, string>;

const toDraft = (prices: WeddingPrices): PriceDraft => ({
  weddingPhoto: String(prices.weddingPhoto),
  weddingVideo: String(prices.weddingVideo),
  weddingComplete: String(prices.weddingComplete),
  complementaryPhoto: String(prices.complementaryPhoto),
  complementaryVideo: String(prices.complementaryVideo),
  complementaryComplete: String(prices.complementaryComplete),
  discountDuo: String(prices.discountDuo),
  discountTrio: String(prices.discountTrio),
});

export function SettingsTab({
  unifyCalendars,
  historyRange,
  isSavingCalendarSetting,
  onCalendarUnificationChange,
  onHistoryRangeChange,
  weddingPrices,
  isSavingWeddingPrices,
  onSaveWeddingPrices,
}: SettingsTabProps) {
  const [draft, setDraft] = useState<PriceDraft>(() => toDraft(weddingPrices));
  const [previousWeddingPrices, setPreviousWeddingPrices] = useState(weddingPrices);

  if (previousWeddingPrices !== weddingPrices) {
    setPreviousWeddingPrices(weddingPrices);
    setDraft(toDraft(weddingPrices));
  }

  const { inputSuffix } = createFormFields({
    values: draft,
    idPrefix: 'settings',
    onChange: (field, value) => setDraft((current) => ({ ...current, [field]: value })),
    wideClassName: 'wide',
    emptyOption: 'Seleccionar...',
  });

  const savePrices = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const prices = Object.fromEntries(
      Object.entries(draft).map(([key, value]) => [key, Number(value)]),
    ) as WeddingPrices;
    onSaveWeddingPrices(prices);
  };

  return (
    <div className="private-tab-panel calendar-blocks-tab" role="tabpanel">
      <section className="private-request-section">
        <h2>Panel de configuración</h2>

        <details className="private-settings-accordion" open>
          <summary>Propiedades generales</summary>
          <div className="private-settings-accordion-content">
            <p className="private-settings-description">
              Características que afectan al funcionamiento de la aplicación.
            </p>
            <div className="settings-tab-pannel">
              <div className="private-calendar-controls">
                <label className="private-calendar-toggle">
                  <input
                    type="checkbox"
                    role="switch"
                    checked={unifyCalendars}
                    disabled={isSavingCalendarSetting}
                    onChange={(event) =>
                      onCalendarUnificationChange(event.currentTarget.checked)
                    }
                  />
                  <span className="private-calendar-toggle-track" aria-hidden="true" />
                  <span className="private-calendar-toggle-text">Unificar calendarios</span>
                </label>

                <p>
                  Las fechas confirmadas de bodas y cine se bloquearán en ambos calendarios públicos.
                </p>
              </div>
              <div className="private-calendar-controls">
                <label className="closed-events-filter" htmlFor="closed-events-period">
                  Periodo de búsqueda
                  <select
                    id="closed-events-period"
                    disabled={isSavingCalendarSetting}
                    value={historyRange}
                    onChange={(event) => {onHistoryRangeChange(parseInt(event.target.value))}}
                  >
                    <option value={1}>Último mes</option>
                    <option value={6}>Últimos 6 meses</option>
                    <option value={12}>Último año</option>
                    <option value={60}>Últimos 5 años</option>
                    <option value={-1}>Siempre</option>
                  </select>
                </label>

                <p>
                  Muestra los eventos finalizados y rechazados dentro del periodo seleccionado.
                </p>
              </div>
            </div>
          </div>
        </details>

        <details className="private-settings-accordion" open>
          <summary>Cinematografía</summary>
          <div className="private-settings-accordion-content">
            <CinemaOffersManager />
          </div>
        </details>

        <details className="private-settings-accordion" open>
          <summary>Bodas</summary>
          <div className="private-settings-accordion-content">
            <form className="wedding-prices-editor" onSubmit={savePrices}>
              <div className="wedding-prices-admin-header">
                <div>
                  <h4>Tarifas y descuentos</h4>
                  <p>
                    Define las tarifas de tus servicios y los descuentos que se
                    aplicarán al contratar varios servicios.
                  </p>
                </div>
              </div>

              <section className="wedding-price-group">
                <div className="wedding-price-group-heading">
                  <span className="wedding-price-group-number">01</span>
                  <div>
                    <h4>Servicios de boda</h4>
                    <p>Tarifas principales para el día de la boda.</p>
                  </div>
                </div>

                <div className="wedding-price-cards">
                  <article className="wedding-price-card">
                    {inputSuffix('weddingPhoto', 'Reportaje fotográfico', true)}
                  </article>

                  <article className="wedding-price-card">
                    {inputSuffix('weddingVideo', 'Película documental', true)}
                  </article>

                  <article className="wedding-price-card">
                    {inputSuffix('weddingComplete', 'Pack completo', true)}
                  </article>
                </div>
              </section>

              <section className="wedding-price-group">
                <div className="wedding-price-group-heading">
                  <span className="wedding-price-group-number">02</span>
                  <div>
                    <h4>Preboda y postboda</h4>
                    <p>Los mismos precios para ambas opciones.</p>
                  </div>
                </div>

                <div className="wedding-price-cards">
                  <article className="wedding-price-card">
                    {inputSuffix('complementaryPhoto', 'Sesión fotográfica', true)}
                  </article>

                  <article className="wedding-price-card">
                    {inputSuffix('complementaryVideo', 'Película documental', true)}
                  </article>

                  <article className="wedding-price-card">
                    {inputSuffix('complementaryComplete', 'Pack completo', true)}
                  </article>
                </div>
              </section>

              <section className="wedding-price-group wedding-discounts-group">
                <div className="wedding-price-group-heading">
                  <span className="wedding-price-group-number">03</span>
                  <div>
                    <h4>Descuentos por pack</h4>
                  </div>
                </div>

                <div className="wedding-discount-cards">
                  <article className="wedding-discount-card">
                    <div>
                      <span className="wedding-discount-label">PACK DUO</span>
                      <h5>Dos servicios</h5>
                      <p>Descuento al combinar dos servicios.</p>
                    </div>

                    {inputSuffix('discountDuo', 'Descuento DUO', true, false, false, '%')}
                  </article>

                  <article className="wedding-discount-card">
                    <div>
                      <span className="wedding-discount-label">PACK TRÍO</span>
                      <h5>Tres servicios</h5>
                      <p>Descuento al contratar los tres servicios.</p>
                    </div>

                    {inputSuffix('discountTrio', 'Descuento TRÍO', true, false, false, '%')}
                  </article>
                </div>
              </section>

              <div className="wedding-prices-footer">
                <p>Los cambios se aplicarán cuando guardes la configuración.</p>

                <button
                  type="submit"
                  className="private-gold-button"
                  disabled={isSavingWeddingPrices}
                >
                  {isSavingWeddingPrices ? 'Guardando precios...' : 'Guardar precios de boda'}
                </button>
              </div>
            </form>
            <WeddingOffersManager />
          </div>
        </details>
      </section>
    </div>
  );
}
