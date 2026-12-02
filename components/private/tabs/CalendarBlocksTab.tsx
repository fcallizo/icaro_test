import { type SubmitEvent, useState } from 'react';
import { CalendarBlock } from '@/lib/private-types';

type CalendarBlocksTabProps = {
  blocks: CalendarBlock[];
  selectedDateLabel: string;
  busyId: string;
  isCreating: boolean;
  onCreate: (startDate: string, endDate: string, reason: string) => Promise<boolean>;
  onDelete: (id: string) => void;
};

function formatDate(date: string) {
  return new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function CalendarBlocksTab({ blocks, selectedDateLabel, busyId, isCreating, onCreate, onDelete }: CalendarBlocksTabProps) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [showPastBlocks, setShowPastBlocks] = useState(false);
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const pastBlocks = blocks.filter((block) => block.endDate < today);
  const visibleBlocks = blocks.filter((block) => showPastBlocks || block.endDate >= today);

  const handleCreate = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (await onCreate(startDate, endDate, reason)) {
      setStartDate('');
      setEndDate('');
      setReason('');
    }
  };

  return (
    <div className="private-tab-panel calendar-blocks-tab" role="tabpanel">
      <section className="private-request-section">
        <h2>Días no disponibles</h2>
        <p className="calendar-blocks-intro">Bloquea días libres, vacaciones u otras fechas. Se marcarán como ocupadas en el calendario.</p>
        {selectedDateLabel && <p className="calendar-blocks-intro">Mostrando bloqueos que incluyen el {selectedDateLabel}.</p>}

        <form className="calendar-block-form" onSubmit={(event) => void handleCreate(event)}>
          <label>
            Desde
            <div className="date-input">
              <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} required />
            </div>
          </label>
          <label>
            Hasta
            <div className="date-input">
              <input type="date" value={endDate} min={startDate || undefined} onChange={(event) => setEndDate(event.target.value)} required />
            </div>
          </label>
          <label className="calendar-block-reason">
            Motivo interno (opcional)
            <input type="text" value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} placeholder="Vacaciones, viaje..." />
          </label>
          <button type="submit" className="private-gold-button" disabled={isCreating}>
            {isCreating ? 'Guardando...' : 'Bloquear fechas'}
          </button>
        </form>

        {pastBlocks.length > 0 && (
          <div className="calendar-block-list-toolbar">
            <label className="private-calendar-toggle private-filter-toggle">
              <input
                type="checkbox"
                checked={showPastBlocks}
                onChange={(event) => setShowPastBlocks(event.currentTarget.checked)}
              />
              <span className="private-calendar-toggle-track" aria-hidden="true" />
              <span className="private-calendar-toggle-text">Mostrar bloqueos pasados ({pastBlocks.length})</span>
            </label>
          </div>
        )}
        <div className="calendar-block-list" aria-live="polite">
          {blocks.length === 0 ? (
            <p className="private-empty-state">
              {selectedDateLabel
                ? `No hay bloqueos que incluyan el ${selectedDateLabel}.`
                : 'Todavía no hay días bloqueados manualmente.'}
            </p>
          ) : visibleBlocks.length === 0 ? (
            <p className="private-empty-state">No hay bloqueos vigentes. Activa el control para mostrar los periodos pasados.</p>
          ) : visibleBlocks.map((block) => (
            <article className="calendar-block-row" key={block.id}>
              <div>
                <strong>{block.startDate === block.endDate ? formatDate(block.startDate) : `${formatDate(block.startDate)} – ${formatDate(block.endDate)}`}</strong>
                <p>{block.reason || 'Sin motivo indicado'}</p>
              </div>
              <button type="button" className="private-material-toggle" disabled={busyId === block.id} onClick={() => onDelete(block.id)}>
                {busyId === block.id ? 'Quitando...' : 'Desbloquear'}
              </button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
