import React from 'react';
import { Lock } from 'lucide-react';

interface OperationsRestrictedGuardProps {
  onOpenLoginModal: () => void;
}

export const OperationsRestrictedGuard: React.FC<
  OperationsRestrictedGuardProps
> = ({ onOpenLoginModal }) => {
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
        onClick={onOpenLoginModal}
        className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-700"
      >
        Autenticar como Admin (`coord.es@unifio.edu.br`)
      </button>
    </div>
  );
};
