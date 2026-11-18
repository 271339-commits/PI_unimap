import React from 'react';
import type { AgendaItemDTO, EvaluatedEnvironmentDTO, OperationalChangeType } from '../../types/api';
import { getEnvironmentStatusPresentation } from '../../utils/occupancyPresentation';
import { WEEKDAY_OPTIONS_PT } from '../../utils/timezone';
import { IMPEDIMENT_MODE_OPTIONS, OPERATION_TYPE_OPTIONS, type ImpedimentMode } from './operationsHelpers';

export interface OperationsScopeStepFieldsProps {
  environments: EvaluatedEnvironmentDTO[];
  schedulesForOrigin: AgendaItemDTO[];
  originEnvironmentId: string;
  selectedScheduleId: string;
  selectedDayOfWeek: number;
  operationType: OperationalChangeType;
  impedimentMode: ImpedimentMode;
  onOriginEnvironmentChange: (value: string) => void;
  onScheduleIdChange: (value: string) => void;
  onDayOfWeekChange: (value: number) => void;
  onOperationTypeChange: (value: OperationalChangeType) => void;
  onImpedimentModeChange: (value: ImpedimentMode) => void;
}

export const OperationsScopeStepFields: React.FC<OperationsScopeStepFieldsProps> = ({
  environments,
  schedulesForOrigin,
  originEnvironmentId,
  selectedScheduleId,
  selectedDayOfWeek,
  operationType,
  impedimentMode,
  onOriginEnvironmentChange,
  onScheduleIdChange,
  onDayOfWeekChange,
  onOperationTypeChange,
  onImpedimentModeChange,
}) => (
  <>
    {/* 1. Seleção do Ambiente Afetado */}
    <div className="space-y-1.5">
      <label htmlFor="origin-env-select" className="block text-sm font-bold text-slate-800">
        1. Ambiente de Origem Afetado
      </label>
      <select
        id="origin-env-select" name="originEnvironmentId" value={originEnvironmentId}
        onChange={(e) => {
          onOriginEnvironmentChange(e.target.value);
          onScheduleIdChange('');
        }}
        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium text-slate-900 bg-white focus:border-blue-600 focus:outline-none"
      >
        {environments.map((env) => {
          const statusText = getEnvironmentStatusPresentation(env.status).statusLabel;
          const classInfo = env.currentOccupation
            ? `(${env.currentOccupation.classGroupName} - ${env.currentOccupation.subjectName})`
            : `(${statusText})`;
          return <option key={env.id} value={env.id}>{env.name} {classInfo}</option>;
        })}
      </select>
    </div>

    {/* 2. Escopo da Aula Afetada */}
    <div className="space-y-1.5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <label htmlFor="schedule-scope-select" className="block text-sm font-bold text-slate-800">
          2. Programação Afetada na Sala de Origem
        </label>
        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="operation-day-select" className="text-xs font-semibold text-slate-600 whitespace-nowrap">
            Dia (BRT):
          </label>
          <select
            id="operation-day-select" name="dayOfWeek" value={selectedDayOfWeek}
            onChange={(e) => {
              onDayOfWeekChange(Number(e.target.value));
              onScheduleIdChange('');
            }}
            className="flex-1 sm:flex-initial min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 bg-white focus:border-blue-600 focus:outline-none"
          >
            {WEEKDAY_OPTIONS_PT.map((day) => (
              <option key={day.value} value={day.value}>{day.label}</option>
            ))}
          </select>
        </div>
      </div>
      <select
        id="schedule-scope-select" name="scheduleId" value={selectedScheduleId}
        onChange={(e) => onScheduleIdChange(e.target.value)}
        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:border-blue-600 focus:outline-none"
      >
        <option value="">Todas as aulas programadas desta sala no turno (19:15–22:50)</option>
        {schedulesForOrigin.map((s) => (
          <option key={s.id} value={s.id}>
            {s.startTime} às {s.endTime} — {s.lesson.classGroup.name} ({s.lesson.subject.name} • {s.lesson.professor.name})
          </option>
        ))}
      </select>
    </div>

    {/* 3. Tipo de Alteração Operacional (Radio Buttons < 6 opções) */}
    <fieldset className="space-y-2">
      <legend className="text-sm font-bold text-slate-800">3. Tipo de Alteração Operacional</legend>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {OPERATION_TYPE_OPTIONS.map((opt) => (
          <label
            key={opt.value}
            className={`flex items-start gap-3 rounded-xl border-2 p-3.5 cursor-pointer transition-all ${
              operationType === opt.value ? opt.activeClassName : opt.inactiveClassName
            }`}
          >
            <input
              type="radio" name="operationType" value={opt.value}
              checked={operationType === opt.value}
              onChange={() => onOperationTypeChange(opt.value)}
              className={opt.radioClassName}
            />
            <div>
              <span className="block text-sm font-bold text-slate-900">{opt.label}</span>
              <span className="block text-xs text-slate-600">{opt.description}</span>
            </div>
          </label>
        ))}
      </div>
    </fieldset>

    {/* 4. Aplicação de Impedimento Físico na Sala de Origem */}
    <fieldset className="space-y-2">
      <legend className="text-sm font-bold text-slate-800">
        4. Estado Físico da Sala de Origem (Impedimento Opcional)
      </legend>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {IMPEDIMENT_MODE_OPTIONS.map((opt) => (
          <label
            key={opt.value}
            className={`flex items-center gap-2.5 rounded-xl border-2 p-3 cursor-pointer text-xs font-bold ${
              impedimentMode === opt.value ? opt.activeClassName : opt.inactiveClassName
            }`}
          >
            <input
              type="radio" name="impedimentMode" value={opt.value}
              checked={impedimentMode === opt.value}
              onChange={() => onImpedimentModeChange(opt.value)}
              className={opt.radioClassName}
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  </>
);
