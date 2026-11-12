import React, { useState } from 'react';
import { Plus, Power } from 'lucide-react';
import { EnvironmentType } from '../../types/api';
import {
  ENVIRONMENT_TYPE_OPTIONS,
  FlattenedEnvironmentItem,
  FlattenedFloorItem,
} from './historyCrudConstants';
import { CreateEnvironmentFormValues } from './useHistoryAndCrud';

interface EnvironmentsCrudTabProps {
  allFloors: FlattenedFloorItem[];
  allEnvironments: FlattenedEnvironmentItem[];
  onCreateEnvironment: (input: CreateEnvironmentFormValues) => Promise<boolean>;
  onToggleEnvironment: (id: string, currentActive: boolean) => Promise<void>;
}

export const EnvironmentsCrudTab: React.FC<EnvironmentsCrudTabProps> = ({
  allFloors,
  allEnvironments,
  onCreateEnvironment,
  onToggleEnvironment,
}) => {
  const [envCode, setEnvCode] = useState('');
  const [envName, setEnvName] = useState('');
  const [envType, setEnvType] = useState<EnvironmentType>('CLASSROOM');
  const [envCapacity, setEnvCapacity] = useState('40');
  const [envFloorId, setEnvFloorId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onCreateEnvironment({
      code: envCode,
      name: envName,
      type: envType,
      capacity: envCapacity,
      floorId: envFloorId,
    });
    if (ok) {
      setEnvCode('');
      setEnvName('');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        method="POST"
        className="lg:col-span-5 rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4"
      >
        <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
          <Plus className="w-4 h-4 text-blue-600" aria-hidden="true" />
          Cadastrar Novo Ambiente (Regra 3 Dígitos D10/D11)
        </h3>

        <div className="space-y-1">
          <label htmlFor="crud-env-floor" className="block text-xs font-bold text-slate-700">Bloco e Andar</label>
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
            <label htmlFor="crud-env-code" className="block text-xs font-bold text-slate-700">Código (3 dígitos)</label>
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
            <label htmlFor="crud-env-cap" className="block text-xs font-bold text-slate-700">Capacidade</label>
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
          <label htmlFor="crud-env-name" className="block text-xs font-bold text-slate-700">Nome de Exibição</label>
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
          <label htmlFor="crud-env-type" className="block text-xs font-bold text-slate-700">Tipo de Ambiente</label>
          <select
            id="crud-env-type"
            name="type"
            value={envType}
            onChange={(e) => setEnvType(e.target.value as EnvironmentType)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            {ENVIRONMENT_TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        <button type="submit" className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-blue-700">
          Salvar Ambiente
        </button>
      </form>

      <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
        <h3 className="text-base font-extrabold text-slate-900">
          Ambientes Cadastrados ({allEnvironments.length}) — Exclusão/Inativação Lógica (RN06)
        </h3>

        <div className="divide-y divide-slate-200">
          {allEnvironments.map((env) => (
            <div key={env.id} className="py-3 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-black text-slate-900">{env.code} — {env.name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      env.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {env.isActive ? 'Ativo' : 'Inativo (GRAY #6b7280)'}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {env.blockName} • {env.floorName} • Tipo: {env.type} • Cap: {env.capacity ?? 40}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onToggleEnvironment(env.id, env.isActive)}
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
  );
};
