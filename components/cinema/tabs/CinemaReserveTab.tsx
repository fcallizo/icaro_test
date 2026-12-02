import type { Dispatch, SetStateAction, SubmitEvent } from 'react';
import { AvailabilityCalendar, CalendarRequest } from '@/components/common/AvailabilityCalendar';
import { PrivacyFormNotice } from '@/components/common/PrivacyFormNotice';
import { CalendarBlockRange } from '@/lib/private-types';
import { ContactPanel } from '@/components/common/ContactPanel';
import { ReserveProductionForm } from '@/lib/cinema-forms';
import { createFormFields } from '@/components/common/FormFields';
import { RequestHoneypot } from '@/components/common/RequestHoneypot';
import { getTodayInMadrid } from '@/lib/date-time';

type CinemaReserveTabProps = {
  productionForm: ReserveProductionForm;
  setProductionForm: Dispatch<SetStateAction<ReserveProductionForm>>;
  requests: CalendarRequest[];
  blockedRanges: CalendarBlockRange[];
  availabilityError: string | null;
  unifyCalendars: boolean;
  isSubmitting: boolean;
  onProductionSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
};

export function CinemaReserveTab({
  productionForm,
  setProductionForm,
  requests,
  blockedRanges,
  availabilityError,
  unifyCalendars,
  isSubmitting,
  onProductionSubmit,
}: CinemaReserveTabProps) {
  const minDate = getTodayInMadrid();
  const { input, inputPhone, textarea, inputSuffix } = createFormFields({
    values: productionForm,
    idPrefix: 'wedding-reserve',
    onChange: (field, value) => setProductionForm((current) => ({ ...current, [field]: value })),
    dateInputWrapper: true,
    minDate,
    textareaClassName: 'field-group',
    emptyOption: 'Seleccionen una opción',
  });

  return (
    <div className="tab-panel" role="tabpanel">
      <div className="hero-block">
        <h1>Solicitar Producción</h1>
        <p>Indicanos Brevemente aquella idea que tengas en mente y te ayudamos a hacerla realidad.</p>
      </div>

      <div className="reservation-layout">
        <div>
          {availabilityError && <p className="availability-load-error" role="alert">{availabilityError}</p>}
          <AvailabilityCalendar
            title="Calendario de Producción"
            requests={requests}
            manualBlockedRanges={blockedRanges}
            requestTypes={unifyCalendars ? undefined : ['production']}
          />

          <div className="booking-form contact-panel">
            <ContactPanel classType="dark-link" />
          </div>
        </div>

        <div className="booking-form card-dark">
          <form onSubmit={onProductionSubmit}>
            {input('nombre', 'Nombre / Empresa', 'text', true, false, false, '')}
            <div className="two-col">
              {input('email', 'Correo de contacto', 'email', true, false, false, 'nombre@ejemplo.com')}
              {inputPhone('telefono', 'Teléfono de Contacto', true, false)}
            </div>
            <div className="two-col">
              {input('fecha', 'Fecha de Realización', 'date', true, false, false, '')}
              {inputSuffix('presupuesto', 'Presupuesto estimado', true, false, false)}
            </div>
            {input('tipo', 'Tipo de producción', 'text', true, false, false, 'Ej: Publicidad, Videoclip, Corporativo')}
            {textarea('detalles', 'Idea principal', false, 'Explícanos brevemente tu idea para el rodaje...')}
            <RequestHoneypot />
            <PrivacyFormNotice />
            <button type="submit" className="submit-btn" disabled={isSubmitting}>{isSubmitting ? 'Enviando...' : 'Enviar solicitud técnica'}</button>
          </form>
        </div>
      </div>
    </div>
  );
}
