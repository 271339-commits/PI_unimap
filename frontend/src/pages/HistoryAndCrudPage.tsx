import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Building2,
  CheckCircle2,
  History,
  Lock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  AcademicCrudTab,
  AuditTimelineTab,
  EnvironmentsCrudTab,
  HistoryCrudSubTab,
  useHistoryAndCrud,
} from '../components/history-crud';

export const HistoryAndCrudPage: React.FC = () => {
  const { isAdmin, openLoginModal } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState<HistoryCrudSubTab>('AUDIT');

  const {
    originFilter,
    setOriginFilter,
    logs,
    loadingLogs,
    catalog,
    allFloors,
    allEnvironments,
    scheduleSlotOptions,
    feedbackError,
    feedbackSuccess,
    createEnvironment,
    toggleEnvironment,
    createProfessor,
    createSubject,
    createLesson,
    createSchedule,
  } = useHistoryAndCrud(isAdmin);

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
          Autenticar como Administrador (Coordenação)
        </button>
      </div>
    );
  }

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
        <AuditTimelineTab
          logs={logs}
          loadingLogs={loadingLogs}
          originFilter={originFilter}
          onChangeOriginFilter={setOriginFilter}
        />
      )}

      {/* SUB-ABA 2: ESTRUTURA FÍSICA E AMBIENTES */}
      {activeSubTab === 'ENVIRONMENTS' && (
        <EnvironmentsCrudTab
          allFloors={allFloors}
          allEnvironments={allEnvironments}
          onCreateEnvironment={createEnvironment}
          onToggleEnvironment={toggleEnvironment}
        />
      )}

      {/* SUB-ABA 3: CADASTROS ACADÊMICOS E PROGRAMAÇÃO OFICIAL */}
      {activeSubTab === 'ACADEMIC' && (
        <AcademicCrudTab
          catalog={catalog}
          allEnvironments={allEnvironments}
          scheduleSlotOptions={scheduleSlotOptions}
          onCreateSchedule={createSchedule}
          onCreateProfessor={createProfessor}
          onCreateSubject={createSubject}
          onCreateLesson={createLesson}
        />
      )}
    </div>
  );
};
