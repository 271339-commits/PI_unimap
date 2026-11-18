import React, { useId } from 'react';
import { Search } from 'lucide-react';
import type { AcademicCatalogResponse } from '../../types/api';

interface AgendaFilterBarProps {
  catalog: AcademicCatalogResponse | undefined;
  selectedClassGroupId: string;
  selectedProfessorId: string;
  searchTerm: string;
  onChangeClassGroupId: (value: string) => void;
  onChangeProfessorId: (value: string) => void;
  onChangeSearchTerm: (value: string) => void;
}

export const AgendaFilterBar: React.FC<AgendaFilterBarProps> = ({
  catalog,
  selectedClassGroupId,
  selectedProfessorId,
  searchTerm,
  onChangeClassGroupId,
  onChangeProfessorId,
  onChangeSearchTerm,
}) => {
  const searchId = useId();

  return (
    <search className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-4">
          <label
            htmlFor="agenda-classgroup-select"
            className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
          >
            Filtrar por Turma / Termo
          </label>
          <select
            id="agenda-classgroup-select"
            name="classGroupId"
            value={selectedClassGroupId}
            onChange={(e) => onChangeClassGroupId(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:border-blue-600 focus:outline-none"
          >
            <option value="">Todas as Turmas (2º, 4º e 6º Termo A)</option>
            {catalog?.classGroups.map((cg) => (
              <option key={cg.id} value={cg.id}>
                {cg.name} ({cg.course.name})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-4">
          <label
            htmlFor="agenda-professor-select"
            className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
          >
            Filtrar por Professor(a)
          </label>
          <select
            id="agenda-professor-select"
            name="professorId"
            value={selectedProfessorId}
            onChange={(e) => onChangeProfessorId(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:border-blue-600 focus:outline-none"
          >
            <option value="">Todos os Docentes</option>
            {catalog?.professors.map((prof) => (
              <option key={prof.id} value={prof.id}>
                {prof.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-4">
          <label
            htmlFor={searchId}
            className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
          >
            Buscar Disciplina ou Docente
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id={searchId}
              type="search"
              name="search"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              placeholder="Ex: Arquitetura, Requisitos, Mendes..."
              value={searchTerm}
              onChange={(e) => onChangeSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>
      </div>
    </search>
  );
};
