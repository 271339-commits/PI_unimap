import React from 'react';
import { AlertTriangle, MapPin } from 'lucide-react';
import type { AgendaAlertDTO } from '../../types/api';

interface AgendaOperationalAlertsProps {
  alerts: AgendaAlertDTO[];
  onInspectRoomInMap: (roomCode: string) => void;
}

export const AgendaOperationalAlerts: React.FC<AgendaOperationalAlertsProps> = ({
  alerts,
  onInspectRoomInMap,
}) => {
  if (alerts.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Avisos Operacionais de Transferência e Cancelamento"
      className="space-y-2.5"
    >
      {alerts.map((alert) => {
        const destinationCode = alert.destinationEnvironmentCode;

        return (
          <div
            key={alert.id}
            role="alert"
            className="rounded-2xl bg-amber-50 border-2 border-amber-400 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-amber-400/30 text-amber-900 shrink-0 mt-0.5">
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-black text-amber-950">
                  {alert.title}
                </h3>
                <p className="text-xs text-amber-900 font-medium mt-0.5">
                  {alert.description} • Disciplina:{' '}
                  <strong>{alert.subjectName}</strong> ({alert.professorName})
                </p>
              </div>
            </div>

            {destinationCode && (
              <button
                type="button"
                onClick={() => onInspectRoomInMap(destinationCode)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-950 shrink-0 self-start sm:self-center"
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                Ver Sala {destinationCode} no Mapa
              </button>
            )}
          </div>
        );
      })}
    </section>
  );
};
