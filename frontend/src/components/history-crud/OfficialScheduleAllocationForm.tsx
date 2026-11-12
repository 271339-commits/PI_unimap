import React, { useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { AcademicCatalogResponse } from '../../types/api';
import {
  ACADEMIC_WEEKDAY_OPTIONS,
  FlattenedEnvironmentItem,
  ScheduleTimeSlot,
  UNIFIO_SCHEDULE_SLOT_OPTIONS,
} from './historyCrudConstants';
import { CreateScheduleFormValues } from './useHistoryAndCrud';

interface OfficialScheduleAllocationFormProps {
  catalog: AcademicCatalogResponse | undefined;
  allEnvironments: FlattenedEnvironmentItem[];
  onCreateSchedule: (input: CreateScheduleFormValues) => Promise<boolean>;
}

export const OfficialScheduleAllocationForm: React.FC<
  OfficialScheduleAllocationFormProps
> = ({ catalog, allEnvironments, onCreateSchedule }) => {
  const [schedLessonId, setSchedLessonId] = useState('');
  const [schedEnvironmentId, setSchedEnvironmentId] = useState('');
  const [schedDayOfWeek, setSchedDayOfWeek] = useState(1);
  const [schedSlot, setSchedSlot] = useState<ScheduleTimeSlot>('19:15-20:55');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onCreateSchedule({
      lessonId: schedLessonId,
      environmentId: schedEnvironmentId,
      dayOfWeek: schedDayOfWeek,
      slot: schedSlot,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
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
            {ACADEMIC_WEEKDAY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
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
            onChange={(e) => setSchedSlot(e.target.value as ScheduleTimeSlot)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            {UNIFIO_SCHEDULE_SLOT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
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
  );
};

