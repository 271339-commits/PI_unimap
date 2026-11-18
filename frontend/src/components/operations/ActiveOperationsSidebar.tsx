import React from 'react';
import { ShieldAlert, Trash2, Unlock } from 'lucide-react';
import type { ActiveOperationsResponse } from '../../types/api';

interface ActiveOperationsSidebarProps {
  activeOps: ActiveOperationsResponse | undefined;
  onReleaseImpediment: (id: string, revert: boolean) => void | Promise<void>;
  onRevokeChange: (id: string) => void | Promise<void>;
}

export const ActiveOperationsSidebar: React.FC<ActiveOperationsSidebarProps> = ({
  activeOps,
  onReleaseImpediment,
  onRevokeChange,
}) => {
  return (
    <aside className="lg:col-span-5 space-y-5">
      {/* Impedimentos Ativos */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-amber-500 text-slate-950 px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4" aria-hidden="true" />
            <h3 className="text-sm font-black">
              Impedimentos Físicos Ativos ({activeOps?.activeImpediments.length ?? 0})
            </h3>
          </div>
        </div>

        <div className="p-4 space-y-3">
          {!activeOps || activeOps.activeImpediments.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-4">
              Nenhum ambiente com impedimento ativo no momento.
            </p>
          ) : (
            activeOps.activeImpediments.map((imp) => (
              <div
                key={imp.id}
                className="rounded-xl bg-amber-50/70 border border-amber-300 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black text-slate-900">
                    {imp.environment.name}
                  </span>
                  <span className="text-[11px] font-bold bg-amber-200 text-amber-950 px-2 py-0.5 rounded">
                    {imp.severity}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-800">
                  Motivo: {imp.reason}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onReleaseImpediment(imp.id, true)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                    Liberar Sala + Retornar Aulas
                  </button>
                  <button
                    type="button"
                    onClick={() => onReleaseImpediment(imp.id, false)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Apenas Liberar Sala
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Alterações Operacionais Vigentes */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between">
          <h3 className="text-sm font-bold">
            Transferências e Cancelamentos Vigentes (
            {activeOps?.activeChanges.length ?? 0})
          </h3>
        </div>

        <div className="p-4 space-y-2.5 max-h-96 overflow-y-auto">
          {!activeOps || activeOps.activeChanges.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-4">
              Nenhuma transferência ou cancelamento ativo.
            </p>
          ) : (
            activeOps.activeChanges.slice(0, 8).map((ch) => (
              <div
                key={ch.id}
                className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex items-center justify-between gap-2 text-xs"
              >
                <div>
                  <div className="font-bold text-slate-900">
                    Sala {ch.schedule.environment.code} →{' '}
                    {ch.destinationEnvironment
                      ? `Sala ${ch.destinationEnvironment.code}`
                      : 'Cancelada'}{' '}
                    ({ch.schedule.startTime}–{ch.schedule.endTime})
                  </div>
                  <div className="text-slate-600">
                    {ch.schedule.lesson.classGroup.name} •{' '}
                    {ch.schedule.lesson.subject.name} (Dia {ch.schedule.dayOfWeek})
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Motivo: {ch.reason}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onRevokeChange(ch.id)}
                  aria-label="Revogar alteração operacional"
                  className="p-2 rounded-lg text-red-600 hover:bg-red-50 shrink-0"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </aside>
  );
};
