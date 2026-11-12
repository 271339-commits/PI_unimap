import React from 'react';
import { Cpu, ShieldCheck, UserCheck } from 'lucide-react';
import { AuditLogItem, AuditOrigin } from '../../types/api';
import {
  AUDIT_ORIGIN_FILTER_OPTIONS,
  formatAuditTimestampBR,
} from './historyCrudConstants';

interface AuditTimelineTabProps {
  logs: AuditLogItem[];
  loadingLogs: boolean;
  originFilter: AuditOrigin | '';
  onChangeOriginFilter: (origin: AuditOrigin | '') => void;
}

export const AuditTimelineTab: React.FC<AuditTimelineTabProps> = ({
  logs,
  loadingLogs,
  originFilter,
  onChangeOriginFilter,
}) => {
  return (
    <section className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
      <div className="bg-slate-900 text-white px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-400" aria-hidden="true" />
            Histórico Auditável Imutável (`AuditHistory` — RN09 / US51)
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Rastreabilidade unificada de registros manuais da coordenação e
            transições automáticas do motor temporal
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-800 p-1 rounded-xl">
          {AUDIT_ORIGIN_FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => onChangeOriginFilter(opt.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                originFilter === opt.value
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6">
        {loadingLogs ? (
          <p className="text-sm text-slate-500 text-center py-8">
            Carregando linha do tempo auditável...
          </p>
        ) : logs.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-8">
            Nenhum evento encontrado para o filtro selecionado.
          </p>
        ) : (
          <ol className="relative border-l-2 border-slate-200 ml-3 space-y-5">
            {logs.map((log) => {
              const isManual = log.origin === 'MANUAL_ADMIN';
              const formattedTime = formatAuditTimestampBR(log.occurredAt);

              return (
                <li key={log.id} className="ml-6">
                  <span
                    className={`absolute -left-3.5 flex h-7 w-7 items-center justify-center rounded-full ring-4 ring-white ${
                      isManual
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-blue-600 text-white'
                    }`}
                  >
                    {isManual ? (
                      <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </span>

                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold uppercase ${
                            isManual
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-blue-100 text-blue-900 border border-blue-300'
                          }`}
                        >
                          {isManual
                            ? 'Registro Manual (Admin)'
                            : 'Transição Automática (Motor)'}
                        </span>
                        <span className="text-xs font-mono font-semibold text-slate-500">
                          {log.actionType}
                        </span>
                      </div>

                      <time className="text-xs font-semibold text-slate-500">
                        {formattedTime} (BRT)
                      </time>
                    </div>

                    <p className="text-sm font-bold text-slate-900 mt-2">
                      {log.description}
                    </p>

                    {log.user && (
                      <p className="text-xs text-slate-600 mt-1">
                        Responsável: <strong>{log.user.name}</strong> (
                        {log.user.email})
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
};

