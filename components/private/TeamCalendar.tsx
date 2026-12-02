'use client';

import { useEffect, useState } from 'react';
import { AvailabilityCalendar, CalendarRequest } from '@/components/common/AvailabilityCalendar';
import { eventTypeLabel, RUTA_LOGO_ALAS } from '@/lib/properties';
import { formatDateOnlyInMadrid } from '@/lib/date-time';

type AssignedEvent = {
  id: string;
  type: CalendarRequest['type'];
  date: string;
  status: string;
  clientName: string;
  colleagues: string[];
  details: Record<string, string | number | null>;
};

type TeamCalendarData = { memberName: string; events: AssignedEvent[] };
type SectionDef = { title: string; fields: string[], type: string; };

// ----- Layout por tipo (aquí ordenas los campos a tu gusto) -----
const WEDDING_TYPES = new Set(['wedding', 'prewedding', 'postwedding']);
const MAP_LOCATION_FIELDS = new Set([
  'groom_location',
  'bride_location',
  'ceremony_location',
  'location',
  'prewedding_location',
  'postwedding_location',
]);
const isWedding = (type: string) => WEDDING_TYPES.has(type);

const WEDDING_SECTIONS: SectionDef[] = [
  {
    title: 'Ubicación y hora',
    fields: [
      'groom_location',
      'groom_departure_time',
      'bride_location',
      'bride_departure_time',
      'ceremony_location',
      'ceremony_time',
      'location',
      'cocktail_time',
      'open_bar_time',
    ],
    type: 'wedding',
  },
  {
    title: 'Información de preboda',
    fields: [
      'prewedding_date',
      'prewedding_location',
    ],
    type: 'prewedding',
  },
  {
    title: 'Información de postboda',
    fields: [
      'postwedding_date',
      'postwedding_location',
    ],
    type: 'postwedding',
  },
];

const PRODUCTION_SECTIONS: SectionDef[] = [
  {
    title: 'Ubicación y hora',
    fields: ['location', 'event_time'],
    type: 'default',
  },
  {
    title: 'Material del evento',
    fields: [
      'camera_setup',
      'drone_setup',
      'lighting_setup',
      'sound_setup',
      'logistics',
    ],
    type: 'default',
  },
];


function formatFieldName(value: string) {
  const labels: Record<string, string> = {
    name: 'Nombre',
    groom_phone: 'Teléfono del novio',
    bride_phone: 'Teléfono de la novia',
    groom_location: 'Casa del novio',
    groom_departure_time: 'Hora de salida del novio',
    bride_location: 'Casa de la novia',
    bride_departure_time: 'Hora de salida de la novia',
    ceremony_location: 'Ceremonia',
    ceremony_time: 'Hora de la ceremonia',
    location: 'Lugar',
    event_time: 'Hora',
    cocktail_time: 'Hora del cóctel',
    open_bar_time: 'Hora de la barra libre',
    prewedding_date: 'Fecha de preboda',
    prewedding_location: 'Lugar de preboda',
    postwedding_date: 'Fecha de postboda',
    postwedding_location: 'Lugar de postboda',
    phone: 'Teléfono',
    camera_setup: 'Cámara',
    drone_setup: 'Dron',
    lighting_setup: 'Iluminación',
    sound_setup: 'Sonido',
    logistics: 'Logística',
  };
  return labels[value] || value.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toLocaleUpperCase('es-ES'));
}
function formatFieldValue(value: string | number) {
  return typeof value === 'number' ? new Intl.NumberFormat('es-ES').format(value) : value;
}

function getDirectionsUrl(destination: string) {
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  url.searchParams.set('destination', destination);
  return url.toString();
}

// ----- Tarjeta tipo formulario, con secciones -----
function EventCard({ event }: { event: AssignedEvent }) {
  const wedding = isWedding(event.type);
  const sections = wedding ? WEDDING_SECTIONS : PRODUCTION_SECTIONS;

  return (
    <article className={`team-assigned-event ${wedding ? 'is-wedding' : 'is-production'}`}>
      <div className="team-assigned-event-heading">
        <div>
          <span className="event-type-tag">{eventTypeLabel(event.type)}</span>
          <h3>{event.clientName}</h3>
        </div>
        <time dateTime={event.date}>
          {formatDateOnlyInMadrid(event.date, { day: 'numeric', month: 'long', year: 'numeric' })}
        </time>
      </div>

      {event.colleagues.length > 0 && (
        <section className="event-section team-event-colleagues">
          <h4>Compañeros</h4>
          <p>{event.colleagues.join(', ')}</p>
        </section>
      )}

      {sections.map((section) => {
        if (event.type !== section.type && section.type !== 'default') return null;
        const rows = section.fields
          .map((k) => [k, event.details[k]] as [string, string | number | null])
          .filter(
            (row): row is [string, string | number] =>
              row[1] !== null && row[1] !== ''
          );
        if (rows.length === 0) return null; // oculta secciones vacías
        return (
          <section className="event-section" key={section.title}>
            <h4>{section.title}</h4>
            <dl className="team-event-details">
              {rows.map(([field, value]) => (
                <div key={field}>
                  <dt>{formatFieldName(field)}</dt>
                  <dd>
                    {formatFieldValue(value)}
                    {MAP_LOCATION_FIELDS.has(field) && typeof value === 'string' && (
                      <div>
                        <a
                          className="team-event-map-link"
                          href={getDirectionsUrl(value)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Cómo llegar
                        </a>
                      </div>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        );
      })}
    </article>
  );
}

export function TeamCalendar({ token }: { token: string }) {
  const [data, setData] = useState<TeamCalendarData | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/equipo/${encodeURIComponent(token)}`, { cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'No se pudo cargar el calendario.');
        setData(result as TeamCalendarData);
      })
      .catch((loadError: unknown) => setError(loadError instanceof Error ? loadError.message : 'No se pudo cargar el calendario.'))
      .finally(() => setIsLoading(false));
  }, [token]);

  const visibleEvents = data?.events.filter((event) => !selectedDate || event.date === selectedDate) || [];

  return (
    <main className="page-shell team-calendar-page">
      <header className="team-calendar-header">
        <img src={RUTA_LOGO_ALAS} alt="Ícaro Studio" />
        <div>
          <span className="eyebrow">CALENDARIO DE EQUIPO</span>
          <h1>{data ? `Hola, ${data.memberName}` : 'Eventos asignados'}</h1>
        </div>
      </header>
      <section className="team-calendar-content">
        {isLoading ? (
          <p className="private-state-message">Cargando tu calendario...</p>
        ) : error ? (
          <p className="team-calendar-error" role="alert">{error}</p>
        ) : data ? (
          <>
            <AvailabilityCalendar
              title="Tus trabajos asignados"
              requests={data.events.map((event) => ({ type: event.type, fecha: event.date, status: event.status }))}
              selectedDate={selectedDate}
              onDateSelect={setSelectedDate}
            />
            <div className="team-calendar-list-heading">
              <h2>{selectedDate ? `Trabajos para el día ${formatDateOnlyInMadrid(selectedDate)}` : 'Todos tus trabajos'}</h2>
              {selectedDate && <button type="button" onClick={() => setSelectedDate(null)}>Ver todos</button>}
            </div>
            {visibleEvents.length === 0 ? (
              <p className="private-empty-state">No tienes trabajos asignados{selectedDate ? ' para esta fecha' : ''}.</p>
            ) : (
              <div className="team-assigned-events">
                {visibleEvents.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            )}
          </>
        ) : null}
      </section>
    </main>
  );
}