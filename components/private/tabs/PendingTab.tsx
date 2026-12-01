import { RequestCard } from '@/components/private/RequestCard';
import { PrivateRequest } from '@/lib/private-types';

type PendingTabProps = {
  requests: PrivateRequest[];
  selectedDate: string | null;
  onView: (request: PrivateRequest) => void;
};

export function PendingTab({ requests, selectedDate, onView }: PendingTabProps) {
  const getDates = (request: PrivateRequest) => [
    request.fecha,
    request.fechaPreboda,
    request.fechaPostboda,
  ].filter((date): date is string => Boolean(date));
  const pendingRequests = requests.filter((request) => request.status === 'pending'
    && (!selectedDate || getDates(request).includes(selectedDate)));
  const pendingWeddings = pendingRequests.filter((request) => request.type === 'wedding');
  const pendingProductions = pendingRequests.filter((request) => request.type === 'production');
  const confirmedDates = new Set(
    requests
      .filter((request) => request.status === 'confirmed')
      .flatMap(getDates),
  );
  const pendingDateCounts = new Map<string, number>();
  pendingRequests.forEach((request) => {
    getDates(request).forEach((date) => pendingDateCounts.set(date, (pendingDateCounts.get(date) || 0) + 1));
  });

  const getDateConflict = (request: PrivateRequest) => {
    const requestDates = getDates(request);
    if (requestDates.some((date) => confirmedDates.has(date))) return 'confirmed' as const;
    if (requestDates.some((date) => (pendingDateCounts.get(date) || 0) > 1)) return 'pending' as const;
    return undefined;
  };

  return (
    <div className="private-tab-panel" role="tabpanel">
      <section className="private-request-section">
        <h2>Eventos pendientes</h2>
        <details className="private-request-accordion" open>
          <summary>
            <span className="private-tab__title">
              Solicitudes de boda
              <span className="private-tab__count">{pendingWeddings.length}</span>
            </span>
          </summary>
          <div className="private-request-accordion-content">
            {pendingWeddings.length ? (
              <div className="private-notification-grid">
                {pendingWeddings.map((request) => (
                  <RequestCard key={request.id} request={request} dateConflict={getDateConflict(request)} onView={() => onView(request)} />
                ))}
              </div>
            ) : <p className="private-empty-state">No hay solicitudes de boda pendientes.</p>}
          </div>
        </details>
        <details className="private-request-accordion" open>
          <summary>
            <span  className="private-tab__title">
              Solicitudes cinematográficas
              <span className="private-tab__count">{pendingProductions.length}</span>
            </span>
          </summary>
          <div className="private-request-accordion-content">
            {pendingProductions.length ? (
              <div className="private-notification-grid">
                {pendingProductions.map((request) => (
                  <RequestCard key={request.id} request={request} dateConflict={getDateConflict(request)} onView={() => onView(request)} />
                ))}
              </div>
            ) : <p className="private-empty-state">No hay solicitudes de cine pendientes.</p>}
          </div>
        </details>
      </section>
    </div>
  );
}