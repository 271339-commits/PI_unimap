import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRightLeft,
  CheckCircle2,
  Lock,
  ShieldAlert,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  extractApiErrorMessage,
  fetchActiveOperations,
  fetchEnvironmentsOccupancy,
  fetchSchedulesAgenda,
  registerOperationalChange,
  releaseImpedimentRequest,
  revokeOperationRequest,
} from '../services/api';
import { ImpedimentSeverity, OperationalChangeType } from '../types/api';
import { useAuth } from '../context/AuthContext';
import { getSaoPauloDayOfWeek, WEEKDAY_OPTIONS_PT } from '../utils/timezone';

interface OperationsAdminPageProps {
  preselectedEnvironmentId?: string;
  preselectedScheduleId?: string;
  simulatedAt: string | undefined;
}

export const OperationsAdminPage: React.FC<OperationsAdminPageProps> = ({
  preselectedEnvironmentId,
  preselectedScheduleId,
  simulatedAt,
}) => {
  const { isAdmin, openLoginModal } = useAuth();
  const queryClient = useQueryClient();

  const [originEnvironmentId, setOriginEnvironmentId] = useState<string>(
    preselectedEnvironmentId || ''
  );
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>(
    preselectedScheduleId || ''
  );
  const [operationType, setOperationType] =
    useState<OperationalChangeType>('ROOM_TRANSFER');
  const [impedimentMode, setImpedimentMode] = useState<
    'NONE' | ImpedimentSeverity
  >('BLOCKED');
  const [destinationEnvironmentId, setDestinationEnvironmentId] =
    useState<string>('');
  const [selectedDayOfWeek, setSelectedDayOfWeek] = useState<number>(() =>
    getSaoPauloDayOfWeek(simulatedAt)
  );
  const [reason, setReason] = useState<string>('Manutenção no projetor');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setSelectedDayOfWeek(getSaoPauloDayOfWeek(simulatedAt));
  }, [simulatedAt]);

  const { data: occupancyData } = useQuery({
    queryKey: ['occupancy', '', '', '', '', simulatedAt],
    queryFn: () => fetchEnvironmentsOccupancy({ at: simulatedAt }),
  });

  const { data: agendaData } = useQuery({
    queryKey: ['agenda', selectedDayOfWeek, '', '', '', simulatedAt],
    queryFn: () =>
      fetchSchedulesAgenda({ dayOfWeek: selectedDayOfWeek, at: simulatedAt }),
  });

  const { data: activeOps } = useQuery({
    queryKey: ['active-operations', simulatedAt],
    queryFn: () => fetchActiveOperations({ at: simulatedAt }),
    enabled: isAdmin,
  });

  const environments = occupancyData?.environments ?? [];
  const allSchedules = agendaData?.items ?? [];

  useEffect(() => {
    if (preselectedEnvironmentId) {
      setOriginEnvironmentId(preselectedEnvironmentId);
    }
    if (preselectedScheduleId) {
      setSelectedScheduleId(preselectedScheduleId);
    }
  }, [preselectedEnvironmentId, preselectedScheduleId]);

  useEffect(() => {
    if (!originEnvironmentId && environments.length > 0) {
      const defaultEnv =
        environments.find((e) => e.code === '208') ||
        environments.find((e) => e.code === '709') ||
        environments[0];
      if (defaultEnv) {
        setOriginEnvironmentId(defaultEnv.id);
      }
    }
  }, [environments, originEnvironmentId]);

  // Filtra aulas da sala de origem selecionada
  const schedulesForOrigin = allSchedules.filter(
    (s) => s.plannedEnvironment.id === originEnvironmentId
  );

  // Salas candidatas de destino (destacando salas LIVRES e sinalizando ocupadas/impedidas)
  const destinationCandidates = environments.filter(
    (e) => e.id !== originEnvironmentId && e.isActive
  );

  useEffect(() => {
    if (
      !destinationEnvironmentId ||
      destinationEnvironmentId === originEnvironmentId
    ) {
      const freeRoom =
        destinationCandidates.find((r) => r.code === '210' && r.status === 'FREE') ||
        destinationCandidates.find((r) => r.status === 'FREE') ||
        destinationCandidates[0];
      if (freeRoom) {
        setDestinationEnvironmentId(freeRoom.id);
      }
    }
  }, [destinationCandidates, destinationEnvironmentId, originEnvironmentId]);

  if (!isAdmin) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center max-w-xl mx-auto shadow-sm space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" aria-hidden="true" />
        </div>
        <h2 className="text-xl font-black text-slate-900">
          Área Restrita à Coordenação (RN08)
        </h2>
        <p className="text-sm text-slate-600">
          O registro de transferências de sala, cancelamentos e impedimentos
          físicos exige autenticação de administrador para rastreabilidade no
          Histórico Auditável (`AuditHistory`).
        </p>
        <button
          type="button"
          onClick={openLoginModal}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
        >
          Autenticar como Admin (`coord.es@unifio.edu.br`)
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);

    try {
      await registerOperationalChange({
        originEnvironmentId,
        scheduleId: selectedScheduleId || undefined,
        type: operationType,
        destinationEnvironmentId:
          operationType === 'ROOM_TRANSFER'
            ? destinationEnvironmentId
            : undefined,
        reason,
        dayOfWeek: selectedDayOfWeek,
        referenceAt: simulatedAt,
        applyOriginImpediment: impedimentMode !== 'NONE',
        impedimentSeverity:
          impedimentMode !== 'NONE' ? impedimentMode : undefined,
      });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['occupancy'] }),
        queryClient.invalidateQueries({ queryKey: ['agenda'] }),
        queryClient.invalidateQueries({ queryKey: ['active-operations'] }),
        queryClient.invalidateQueries({ queryKey: ['audit-history'] }),
      ]);

      setSuccessMsg(
        'Alteração operacional registrada com sucesso em transação atômica e sincronizada via WebSocket!'
      );
    } catch (err) {
      setErrorMsg(extractApiErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReleaseImpediment = async (id: string, revert: boolean) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await releaseImpedimentRequest(id, revert, simulatedAt);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['occupancy'] }),
        queryClient.invalidateQueries({ queryKey: ['agenda'] }),
        queryClient.invalidateQueries({ queryKey: ['active-operations'] }),
        queryClient.invalidateQueries({ queryKey: ['audit-history'] }),
      ]);
      setSuccessMsg('Ambiente liberado com sucesso!');
    } catch (err) {
      setErrorMsg(extractApiErrorMessage(err));
    }
  };

  const handleRevokeChange = async (id: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await revokeOperationRequest(id, simulatedAt);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['occupancy'] }),
        queryClient.invalidateQueries({ queryKey: ['agenda'] }),
        queryClient.invalidateQueries({ queryKey: ['active-operations'] }),
        queryClient.invalidateQueries({ queryKey: ['audit-history'] }),
      ]);
      setSuccessMsg('Alteração operacional encerrada com sucesso!');
    } catch (err) {
      setErrorMsg(extractApiErrorMessage(err));
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Formulário Principal de Registro Operacional (7 colunas) */}
      <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ArrowRightLeft className="w-5 h-5 text-blue-400" aria-hidden="true" />
            <div>
              <h2 className="text-base font-extrabold">
                Registrar Alteração Operacional (Admin)
              </h2>
              <p className="text-xs text-slate-300">
                Transação atômica (`prisma.$transaction`) com validação de
                conflitos RN05, RN06, RN07 e RN10
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} method="POST" className="p-6 space-y-5">
          {errorMsg && (
            <div
              role="alert"
              aria-live="assertive"
              className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-800 flex items-start gap-2.5"
            >
              <AlertCircle
                className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800 flex items-start gap-2.5"
            >
              <CheckCircle2
                className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{successMsg}</span>
            </div>
          )}

          {/* 1. Seleção do Ambiente Afetado */}
          <div className="space-y-1.5">
            <label
              htmlFor="origin-env-select"
              className="block text-sm font-bold text-slate-800"
            >
              1. Ambiente de Origem Afetado
            </label>
            <select
              id="origin-env-select"
              name="originEnvironmentId"
              value={originEnvironmentId}
              onChange={(e) => {
                setOriginEnvironmentId(e.target.value);
                setSelectedScheduleId('');
              }}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium text-slate-900 bg-white focus:border-blue-600 focus:outline-none"
            >
              {environments.map((env) => {
                const classInfo = env.currentOccupation
                  ? `(${env.currentOccupation.classGroupName} - ${env.currentOccupation.subjectName})`
                  : `(${env.statusLabel})`;
                return (
                  <option key={env.id} value={env.id}>
                    {env.name} {classInfo}
                  </option>
                );
              })}
            </select>
          </div>

          {/* 2. Escopo da Aula Afetada */}
          <div className="space-y-1.5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <label
                htmlFor="schedule-scope-select"
                className="block text-sm font-bold text-slate-800"
              >
                2. Programação Afetada na Sala de Origem
              </label>
              <div className="flex items-center gap-2 shrink-0">
                <label
                  htmlFor="operation-day-select"
                  className="text-xs font-semibold text-slate-600 whitespace-nowrap"
                >
                  Dia (BRT):
                </label>
                <select
                  id="operation-day-select"
                  name="dayOfWeek"
                  value={selectedDayOfWeek}
                  onChange={(e) => {
                    setSelectedDayOfWeek(Number(e.target.value));
                    setSelectedScheduleId('');
                  }}
                  className="flex-1 sm:flex-initial min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 bg-white focus:border-blue-600 focus:outline-none"
                >
                  {WEEKDAY_OPTIONS_PT.map((day) => (
                    <option key={day.value} value={day.value}>
                      {day.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <select
              id="schedule-scope-select"
              name="scheduleId"
              value={selectedScheduleId}
              onChange={(e) => setSelectedScheduleId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:border-blue-600 focus:outline-none"
            >
              <option value="">
                Todas as aulas programadas desta sala no turno (19:15–22:50)
              </option>
              {schedulesForOrigin.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.startTime} às {s.endTime} — {s.lesson.classGroup.name} (
                  {s.lesson.subject.name} • {s.lesson.professor.name})
                </option>
              ))}
            </select>
          </div>

          {/* 3. Tipo de Alteração Operacional (Radio Buttons < 6 opções) */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-bold text-slate-800">
              3. Tipo de Alteração Operacional
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`flex items-start gap-3 rounded-xl border-2 p-3.5 cursor-pointer transition-all ${
                  operationType === 'ROOM_TRANSFER'
                    ? 'border-blue-600 bg-blue-50/60'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="operationType"
                  value="ROOM_TRANSFER"
                  checked={operationType === 'ROOM_TRANSFER'}
                  onChange={() => setOperationType('ROOM_TRANSFER')}
                  className="mt-1 accent-blue-600"
                />
                <div>
                  <span className="block text-sm font-bold text-slate-900">
                    Transferência de Sala (`ROOM_TRANSFER`)
                  </span>
                  <span className="block text-xs text-slate-600">
                    Realoca a turma para outra sala disponível mantendo a grade
                    oficial intacta (RN02, RN04).
                  </span>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 rounded-xl border-2 p-3.5 cursor-pointer transition-all ${
                  operationType === 'CANCELLATION'
                    ? 'border-blue-600 bg-blue-50/60'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <input
                  type="radio"
                  name="operationType"
                  value="CANCELLATION"
                  checked={operationType === 'CANCELLATION'}
                  onChange={() => setOperationType('CANCELLATION')}
                  className="mt-1 accent-blue-600"
                />
                <div>
                  <span className="block text-sm font-bold text-slate-900">
                    Cancelamento de Aula (`CANCELLATION`)
                  </span>
                  <span className="block text-xs text-slate-600">
                    Libera a sala para `FREE` (Verde) e exibe alerta de
                    cancelamento na agenda (RN11).
                  </span>
                </div>
              </label>
            </div>
          </fieldset>

          {/* 4. Aplicação de Impedimento Físico na Sala de Origem */}
          <fieldset className="space-y-2">
            <legend className="text-sm font-bold text-slate-800">
              4. Estado Físico da Sala de Origem (Impedimento Opcional)
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <label
                className={`flex items-center gap-2.5 rounded-xl border-2 p-3 cursor-pointer text-xs font-bold ${
                  impedimentMode === 'BLOCKED'
                    ? 'border-amber-500 bg-amber-50 text-amber-950'
                    : 'border-slate-200 text-slate-700'
                }`}
              >
                <input
                  type="radio"
                  name="impedimentMode"
                  value="BLOCKED"
                  checked={impedimentMode === 'BLOCKED'}
                  onChange={() => setImpedimentMode('BLOCKED')}
                  className="accent-amber-600"
                />
                <span>Impedido (Amarelo - RN05)</span>
              </label>

              <label
                className={`flex items-center gap-2.5 rounded-xl border-2 p-3 cursor-pointer text-xs font-bold ${
                  impedimentMode === 'UNUSABLE'
                    ? 'border-red-500 bg-red-50 text-red-950'
                    : 'border-slate-200 text-slate-700'
                }`}
              >
                <input
                  type="radio"
                  name="impedimentMode"
                  value="UNUSABLE"
                  checked={impedimentMode === 'UNUSABLE'}
                  onChange={() => setImpedimentMode('UNUSABLE')}
                  className="accent-red-600"
                />
                <span>Inutilizável (Vermelho - RN07)</span>
              </label>

              <label
                className={`flex items-center gap-2.5 rounded-xl border-2 p-3 cursor-pointer text-xs font-bold ${
                  impedimentMode === 'NONE'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                    : 'border-slate-200 text-slate-700'
                }`}
              >
                <input
                  type="radio"
                  name="impedimentMode"
                  value="NONE"
                  checked={impedimentMode === 'NONE'}
                  onChange={() => setImpedimentMode('NONE')}
                  className="accent-emerald-600"
                />
                <span>Sem Bloqueio (Livre)</span>
              </label>
            </div>
          </fieldset>

          {/* 5. Sala de Destino (apenas quando ROOM_TRANSFER) com prevenção visual de indisponíveis */}
          {operationType === 'ROOM_TRANSFER' && (
            <div className="space-y-1.5">
              <label
                htmlFor="dest-env-select"
                className="block text-sm font-bold text-slate-800"
              >
                5. Sala de Destino (Salas Livres destacadas)
              </label>
              <select
                id="dest-env-select"
                name="destinationEnvironmentId"
                value={destinationEnvironmentId}
                onChange={(e) => setDestinationEnvironmentId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium text-slate-900 bg-white focus:border-blue-600 focus:outline-none"
              >
                {destinationCandidates.map((dest) => {
                  const isFree = dest.status === 'FREE';
                  return (
                    <option
                      key={dest.id}
                      value={dest.id}
                      disabled={dest.status === 'BLOCKED' || dest.status === 'UNUSABLE'}
                    >
                      {dest.name} —{' '}
                      {isFree
                        ? '✓ Livre (Disponível)'
                        : `⚠ ${dest.statusLabel} (${
                            dest.currentOccupation?.classGroupName ||
                            dest.activeImpediment?.reason ||
                            'Indisponível'
                          })`}
                    </option>
                  );
                })}
              </select>
              <p className="text-xs text-slate-500">
                Salas impedidas (`BLOCKED`) ou inutilizáveis (`UNUSABLE`) são
                bloqueadas conforme RN05 e RN07.
              </p>
            </div>
          )}

          {/* 6. Motivo da Alteração */}
          <div className="space-y-1.5">
            <label
              htmlFor="operation-reason-input"
              className="block text-sm font-bold text-slate-800"
            >
              6. Motivo da Alteração / Impedimento
            </label>
            <input
              id="operation-reason-input"
              name="reason"
              type="text"
              required
              placeholder="Ex: Manutenção no projetor, falha no ar-condicionado..."
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-extrabold text-white hover:bg-blue-700 disabled:opacity-60 shadow-sm transition-colors"
            >
              <ArrowRightLeft className="w-4 h-4" aria-hidden="true" />
              {isSubmitting
                ? 'Executando Transação Atômica...'
                : 'Confirmar Alteração Operacional'}
            </button>
          </div>
        </form>
      </section>

      {/* Coluna Direita: Impedimentos e Transferências Ativas para Liberação Rápida (5 colunas) */}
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
                      onClick={() => handleReleaseImpediment(imp.id, true)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                      Liberar Sala + Retornar Aulas
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReleaseImpediment(imp.id, false)}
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
                    onClick={() => handleRevokeChange(ch.id)}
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
    </div>
  );
};

