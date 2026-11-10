import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  BookOpen,
  Building2,
  CalendarPlus,
  CheckCircle2,
  Cpu,
  History,
  Lock,
  Plus,
  Power,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import {
  createEnvironmentRequest,
  createLessonRequest,
  createOfficialScheduleRequest,
  createProfessorRequest,
  createSubjectRequest,
  extractApiErrorMessage,
  fetchAcademicCatalog,
  fetchAuditHistory,
  fetchBlocksCatalog,
  toggleEnvironmentActiveRequest,
} from '../services/api';
import { AuditOrigin, EnvironmentType } from '../types/api';
import { useAuth } from '../context/AuthContext';

export const HistoryAndCrudPage: React.FC = () => {
  const { isAdmin, openLoginModal } = useAuth();
  const queryClient = useQueryClient();

  const [activeSubTab, setActiveSubTab] = useState<
    'AUDIT' | 'ENVIRONMENTS' | 'ACADEMIC'
  >('AUDIT');
  const [originFilter, setOriginFilter] = useState<AuditOrigin | ''>('');

  // Form states para Novo Ambiente (3 dígitos)
  const [envCode, setEnvCode] = useState('');
  const [envName, setEnvName] = useState('');
  const [envType, setEnvType] = useState<EnvironmentType>('CLASSROOM');
  const [envCapacity, setEnvCapacity] = useState('40');
  const [envFloorId, setEnvFloorId] = useState('');

  // Form states para Cadastros Acadêmicos e Grade Oficial
  const [profName, setProfName] = useState('');
  const [profEmail, setProfEmail] = useState('');
  const [subjCode, setSubjCode] = useState('');
  const [subjName, setSubjName] = useState('');
  const [lessonSubjectId, setLessonSubjectId] = useState('');
  const [lessonProfessorId, setLessonProfessorId] = useState('');
  const [lessonClassGroupId, setLessonClassGroupId] = useState('');

  const [schedLessonId, setSchedLessonId] = useState('');
  const [schedEnvironmentId, setSchedEnvironmentId] = useState('');
  const [schedDayOfWeek, setSchedDayOfWeek] = useState(1);
  const [schedSlot, setSchedSlot] = useState<'19:15-20:55' | '21:10-22:50'>(
    '19:15-20:55'
  );

  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  const { data: logs = [], isLoading: loadingLogs } = useQuery({
    queryKey: ['audit-history', originFilter],
    queryFn: () =>
      fetchAuditHistory({
        origin: originFilter || undefined,
        limit: 100,
      }),
    enabled: isAdmin,
  });

  const { data: blocks = [] } = useQuery({
    queryKey: ['blocks'],
    queryFn: fetchBlocksCatalog,
  });

  const { data: catalog } = useQuery({
    queryKey: ['academic-catalog'],
    queryFn: fetchAcademicCatalog,
  });

  const allFloors = blocks.flatMap((b) =>
    b.floors.map((fl) => ({
      ...fl,
      blockCode: b.code,
      blockName: b.name,
    }))
  );

  const allEnvironments = blocks.flatMap((b) =>
    b.floors.flatMap((fl) =>
      fl.environments.map((e) => ({
        ...e,
        blockCode: b.code,
        blockName: b.name,
        floorLevel: fl.level,
        floorName: fl.name,
      }))
    )
  );

  if (!isAdmin) {
    return (
      <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center max-w-xl mx-auto shadow-sm space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" aria-hidden="true" />
        </div>
        <h2 className="text-xl font-black text-slate-900">
          Histórico Auditável e Cadastros Administrativos (US51)
        </h2>
        <p className="text-sm text-slate-600">
          Autentique-se como Administrador para visualizar o log imutável de
          transições manuais e automáticas e gerenciar ambientes e grade oficial.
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

  const handleCreateEnvironment = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackError(null);
    setFeedbackSuccess(null);
    try {
      const targetFloorId = envFloorId || allFloors[0]?.id;
      if (!targetFloorId) {
        setFeedbackError('Selecione um andar válido.');
        return;
      }
      await createEnvironmentRequest({
        code: envCode,
        name: envName,
        type: envType,
        capacity: Number(envCapacity) || 40,
        floorId: targetFloorId,
      });
      setEnvCode('');
      setEnvName('');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['blocks'] }),
        queryClient.invalidateQueries({ queryKey: ['occupancy'] }),
        queryClient.invalidateQueries({ queryKey: ['audit-history'] }),
      ]);
      setFeedbackSuccess('Ambiente cadastrado com sucesso!');
    } catch (err) {
      setFeedbackError(extractApiErrorMessage(err));
    }
  };

  const handleToggleEnvironment = async (id: string, currentActive: boolean) => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    try {
      await toggleEnvironmentActiveRequest(id, !currentActive);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['blocks'] }),
        queryClient.invalidateQueries({ queryKey: ['occupancy'] }),
        queryClient.invalidateQueries({ queryKey: ['audit-history'] }),
      ]);
      setFeedbackSuccess(
        `Status administrativo do ambiente atualizado (${!currentActive ? 'Ativo' : 'Inativo - RN06'})!`
      );
    } catch (err) {
      setFeedbackError(extractApiErrorMessage(err));
    }
  };

  const handleCreateProfessor = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackError(null);
    setFeedbackSuccess(null);
    try {
      await createProfessorRequest({
        name: profName,
        email: profEmail || undefined,
      });
      setProfName('');
      setProfEmail('');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['academic-catalog'] }),
        queryClient.invalidateQueries({ queryKey: ['audit-history'] }),
      ]);
      setFeedbackSuccess('Docente cadastrado com sucesso!');
    } catch (err) {
      setFeedbackError(extractApiErrorMessage(err));
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackError(null);
    setFeedbackSuccess(null);
    try {
      await createSubjectRequest({ code: subjCode, name: subjName });
      setSubjCode('');
      setSubjName('');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['academic-catalog'] }),
        queryClient.invalidateQueries({ queryKey: ['audit-history'] }),
      ]);
      setFeedbackSuccess('Disciplina cadastrada com sucesso!');
    } catch (err) {
      setFeedbackError(extractApiErrorMessage(err));
    }
  };

  const handleCreateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackError(null);
    setFeedbackSuccess(null);
    try {
      const subjectId = lessonSubjectId || catalog?.subjects[0]?.id;
      const professorId = lessonProfessorId || catalog?.professors[0]?.id;
      const classGroupId = lessonClassGroupId || catalog?.classGroups[0]?.id;
      if (!subjectId || !professorId || !classGroupId) return;

      await createLessonRequest({ subjectId, professorId, classGroupId });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['academic-catalog'] }),
        queryClient.invalidateQueries({ queryKey: ['audit-history'] }),
      ]);
      setFeedbackSuccess('Vínculo de Aula (Disciplina + Professor + Turma) criado!');
    } catch (err) {
      setFeedbackError(extractApiErrorMessage(err));
    }
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackError(null);
    setFeedbackSuccess(null);
    try {
      const lessonId = schedLessonId || catalog?.lessons[0]?.id;
      const environmentId = schedEnvironmentId || allEnvironments[0]?.id;
      if (!lessonId || !environmentId) return;

      const [startTime, endTime] = schedSlot.split('-');
      await createOfficialScheduleRequest({
        lessonId,
        environmentId,
        dayOfWeek: schedDayOfWeek,
        startTime,
        endTime,
      });

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['occupancy'] }),
        queryClient.invalidateQueries({ queryKey: ['agenda'] }),
        queryClient.invalidateQueries({ queryKey: ['audit-history'] }),
      ]);
      setFeedbackSuccess(
        'Programação oficial alocada na grade sem conflitos (RN01, RN10)!'
      );
    } catch (err) {
      setFeedbackError(extractApiErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      {/* Navegação Interna entre Auditoria e CRUDs */}
      <div className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveSubTab('AUDIT')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition-all ${
              activeSubTab === 'AUDIT'
                ? 'bg-slate-900 text-white shadow'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <History className="w-4 h-4" aria-hidden="true" />
            Timeline de Auditoria & Motor Temporal (US51)
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('ENVIRONMENTS')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition-all ${
              activeSubTab === 'ENVIRONMENTS'
                ? 'bg-slate-900 text-white shadow'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Building2 className="w-4 h-4" aria-hidden="true" />
            Estrutura Física & Salas (Blocos 2, 3, 7)
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('ACADEMIC')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition-all ${
              activeSubTab === 'ACADEMIC'
                ? 'bg-slate-900 text-white shadow'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            Cadastros Acadêmicos & Grade Oficial
          </button>
        </div>
      </div>

      {feedbackError && (
        <div
          role="alert"
          className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-800 flex items-center gap-2.5"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" aria-hidden="true" />
          <span>{feedbackError}</span>
        </div>
      )}

      {feedbackSuccess && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800 flex items-center gap-2.5"
        >
          <CheckCircle2
            className="w-5 h-5 text-emerald-600 shrink-0"
            aria-hidden="true"
          />
          <span>{feedbackSuccess}</span>
        </div>
      )}

      {/* SUB-ABA 1: TIMELINE DO HISTÓRICO AUDITÁVEL */}
      {activeSubTab === 'AUDIT' && (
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
              <button
                type="button"
                onClick={() => setOriginFilter('')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  originFilter === ''
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Todos
              </button>
              <button
                type="button"
                onClick={() => setOriginFilter('MANUAL_ADMIN')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  originFilter === 'MANUAL_ADMIN'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Manual (Admin)
              </button>
              <button
                type="button"
                onClick={() => setOriginFilter('AUTOMATIC_ENGINE')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                  originFilter === 'AUTOMATIC_ENGINE'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Motor Automático
              </button>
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
                  const formattedTime = new Intl.DateTimeFormat('pt-BR', {
                    timeZone: 'America/Sao_Paulo',
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  }).format(new Date(log.occurredAt));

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
      )}

      {/* SUB-ABA 2: ESTRUTURA FÍSICA E AMBIENTES */}
      {activeSubTab === 'ENVIRONMENTS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Formulário Novo Ambiente */}
          <form
            onSubmit={handleCreateEnvironment}
            method="POST"
            className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4"
          >
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-blue-600" aria-hidden="true" />
              Cadastrar Novo Ambiente (Regra 3 Dígitos D10/D11)
            </h3>

            <div className="space-y-1">
              <label
                htmlFor="crud-env-floor"
                className="block text-xs font-bold text-slate-700"
              >
                Bloco e Andar
              </label>
              <select
                id="crud-env-floor"
                name="floorId"
                value={envFloorId}
                onChange={(e) => setEnvFloorId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {allFloors.map((fl) => (
                  <option key={fl.id} value={fl.id}>
                    {fl.blockName} — {fl.name} (Nível {fl.level})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="crud-env-code"
                  className="block text-xs font-bold text-slate-700"
                >
                  Código (3 dígitos)
                </label>
                <input
                  id="crud-env-code"
                  name="code"
                  type="text"
                  pattern="\d{3}"
                  maxLength={3}
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  required
                  placeholder="Ex: 714"
                  value={envCode}
                  onChange={(e) => setEnvCode(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="crud-env-cap"
                  className="block text-xs font-bold text-slate-700"
                >
                  Capacidade
                </label>
                <input
                  id="crud-env-cap"
                  name="capacity"
                  type="number"
                  min={1}
                  max={500}
                  value={envCapacity}
                  onChange={(e) => setEnvCapacity(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="crud-env-name"
                className="block text-xs font-bold text-slate-700"
              >
                Nome de Exibição
              </label>
              <input
                id="crud-env-name"
                name="name"
                type="text"
                required
                placeholder="Ex: Sala 714 - Central 07"
                value={envName}
                onChange={(e) => setEnvName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="crud-env-type"
                className="block text-xs font-bold text-slate-700"
              >
                Tipo de Ambiente
              </label>
              <select
                id="crud-env-type"
                name="type"
                value={envType}
                onChange={(e) => setEnvType(e.target.value as EnvironmentType)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="CLASSROOM">Sala de Aula (`CLASSROOM`)</option>
                <option value="LABORATORY">Laboratório (`LABORATORY`)</option>
                <option value="AUDITORIUM">Auditório (`AUDITORIUM`)</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-blue-700"
            >
              Salvar Ambiente
            </button>
          </form>

          {/* Lista de Ambientes Cadastrados com Ativação/Inativação Lógica (RN06) */}
          <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">
              Ambientes Cadastrados ({allEnvironments.length}) — Exclusão/Inativação
              Lógica (RN06)
            </h3>

            <div className="divide-y divide-slate-200">
              {allEnvironments.map((env) => (
                <div
                  key={env.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black text-slate-900">
                        {env.code} — {env.name}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          env.isActive
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {env.isActive ? 'Ativo' : 'Inativo (GRAY #6b7280)'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {env.blockName} • {env.floorName} • Tipo: {env.type} • Cap:{' '}
                      {env.capacity ?? 40}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleEnvironment(env.id, env.isActive)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border transition-colors ${
                      env.isActive
                        ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                        : 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" aria-hidden="true" />
                    {env.isActive ? 'Inativar Sala' : 'Reativar Sala'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-ABA 3: CADASTROS ACADÊMICOS E PROGRAMAÇÃO OFICIAL */}
      {activeSubTab === 'ACADEMIC' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Alocação de Programação Oficial (Schedule - RN01 e RN10) */}
          <form
            onSubmit={handleCreateSchedule}
            method="POST"
            className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4"
          >
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <CalendarPlus className="w-4 h-4 text-blue-600" aria-hidden="true" />
              Alocar Aula na Grade Oficial (`Schedule` — RN01 / RN10)
            </h3>

            <div className="space-y-1">
              <label
                htmlFor="sched-lesson-select"
                className="block text-xs font-bold text-slate-700"
              >
                Aula (Turma + Disciplina + Professor)
              </label>
              <select
                id="sched-lesson-select"
                name="lessonId"
                value={schedLessonId}
                onChange={(e) => setSchedLessonId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {catalog?.lessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.classGroup.name} — {l.subject.name} ({l.professor.name})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="sched-env-select"
                className="block text-xs font-bold text-slate-700"
              >
                Ambiente Planejado
              </label>
              <select
                id="sched-env-select"
                name="environmentId"
                value={schedEnvironmentId}
                onChange={(e) => setSchedEnvironmentId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {allEnvironments
                  .filter((e) => e.isActive)
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.code} — {e.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="sched-day-select"
                  className="block text-xs font-bold text-slate-700"
                >
                  Dia da Semana
                </label>
                <select
                  id="sched-day-select"
                  name="dayOfWeek"
                  value={schedDayOfWeek}
                  onChange={(e) => setSchedDayOfWeek(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value={1}>Segunda-feira</option>
                  <option value={2}>Terça-feira</option>
                  <option value={3}>Quarta-feira</option>
                  <option value={4}>Quinta-feira</option>
                  <option value={5}>Sexta-feira</option>
                </select>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="sched-slot-select"
                  className="block text-xs font-bold text-slate-700"
                >
                  Horário UNIFIO
                </label>
                <select
                  id="sched-slot-select"
                  name="slot"
                  value={schedSlot}
                  onChange={(e) =>
                    setSchedSlot(
                      e.target.value as '19:15-20:55' | '21:10-22:50'
                    )
                  }
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="19:15-20:55">1º Horário (19:15 às 20:55)</option>
                  <option value="21:10-22:50">2º Horário (21:10 às 22:50)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-blue-700"
            >
              Alocar na Programação Oficial
            </button>
          </form>

          {/* Cadastro Rápido de Professor, Disciplina e Vínculo */}
          <div className="space-y-4">
            <form
              onSubmit={handleCreateProfessor}
              method="POST"
              className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3"
            >
              <h4 className="text-sm font-extrabold text-slate-900">
                Cadastrar Docente
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="prof-name-input" className="block text-xs font-bold text-slate-700 mb-1">
                    Nome Completo
                  </label>
                  <input
                    id="prof-name-input"
                    name="name"
                    type="text"
                    required
                    placeholder="Prof. Nome Sobrenome"
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="prof-email-input" className="block text-xs font-bold text-slate-700 mb-1">
                    E-mail Institucional
                  </label>
                  <input
                    id="prof-email-input"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    placeholder="docente@unifio.edu.br"
                    value={profEmail}
                    onChange={(e) => setProfEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Adicionar Docente
              </button>
            </form>

            <form
              onSubmit={handleCreateSubject}
              method="POST"
              className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3"
            >
              <h4 className="text-sm font-extrabold text-slate-900">
                Cadastrar Disciplina
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label htmlFor="subj-code-input" className="block text-xs font-bold text-slate-700 mb-1">
                    Código
                  </label>
                  <input
                    id="subj-code-input"
                    name="code"
                    type="text"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    required
                    placeholder="ES-BD2"
                    value={subjCode}
                    onChange={(e) => setSubjCode(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="subj-name-input" className="block text-xs font-bold text-slate-700 mb-1">
                    Nome da Disciplina
                  </label>
                  <input
                    id="subj-name-input"
                    name="name"
                    type="text"
                    required
                    placeholder="Banco de Dados II"
                    value={subjName}
                    onChange={(e) => setSubjName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Adicionar Disciplina
              </button>
            </form>

            <form
              onSubmit={handleCreateLesson}
              method="POST"
              className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm space-y-3"
            >
              <h4 className="text-sm font-extrabold text-slate-900">
                Vincular Aula (Disciplina + Professor + Turma)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label htmlFor="lesson-cg-select" className="block text-xs font-bold text-slate-700 mb-1">
                    Turma
                  </label>
                  <select
                    id="lesson-cg-select"
                    name="classGroupId"
                    value={lessonClassGroupId}
                    onChange={(e) => setLessonClassGroupId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-white"
                  >
                    {catalog?.classGroups.map((cg) => (
                      <option key={cg.id} value={cg.id}>
                        {cg.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="lesson-subj-select" className="block text-xs font-bold text-slate-700 mb-1">
                    Disciplina
                  </label>
                  <select
                    id="lesson-subj-select"
                    name="subjectId"
                    value={lessonSubjectId}
                    onChange={(e) => setLessonSubjectId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-white"
                  >
                    {catalog?.subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="lesson-prof-select" className="block text-xs font-bold text-slate-700 mb-1">
                    Professor
                  </label>
                  <select
                    id="lesson-prof-select"
                    name="professorId"
                    value={lessonProfessorId}
                    onChange={(e) => setLessonProfessorId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 text-xs bg-white"
                  >
                    {catalog?.professors.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Criar Vínculo de Aula
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

