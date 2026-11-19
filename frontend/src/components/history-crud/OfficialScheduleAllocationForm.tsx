import React, { useEffect, useMemo, useState } from 'react';
import { CalendarPlus } from 'lucide-react';
import { AcademicCatalogResponse, AcademicTimeSlotConfig } from '../../types/api';
import {
  ACADEMIC_WEEKDAY_OPTIONS,
  FlattenedEnvironmentItem,
  parseScheduleSlotOptions,
  ScheduleTimeSlot,
  UNIFIO_SCHEDULE_SLOT_OPTIONS,
} from './historyCrudConstants';
import { CreateScheduleFormValues } from './useHistoryAndCrud';

const TIME_HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export function resolveSyncedScheduleSlot(
  currentSlot: ScheduleTimeSlot,
  slotOptions: AcademicTimeSlotConfig[]
): ScheduleTimeSlot {
  if (currentSlot === 'CUSTOM') return 'CUSTOM';
  if (slotOptions.some((opt) => opt.value === currentSlot)) return currentSlot;
  return slotOptions[0]?.value ?? 'CUSTOM';
}

export function validateCustomScheduleRange(customStart: string, customEnd: string): string | null {
  const start = customStart.trim();
  const end = customEnd.trim();
  if (!TIME_HHMM_REGEX.test(start) || !TIME_HHMM_REGEX.test(end)) {
    return 'Informe os horários de início e término no formato HH:mm.';
  }
  if (start >= end) {
    return 'O horário de início deve ser anterior ao horário de término.';
  }
  return null;
}

interface OfficialScheduleAllocationFormProps {
  catalog: AcademicCatalogResponse | undefined;
  allEnvironments: FlattenedEnvironmentItem[];
  slotOptions?: AcademicTimeSlotConfig[];
  initialSlot?: ScheduleTimeSlot;
  onCreateSchedule: (input: CreateScheduleFormValues) => Promise<boolean>;
}

export const OfficialScheduleAllocationForm: React.FC<
  OfficialScheduleAllocationFormProps
> = ({ catalog, allEnvironments, slotOptions, initialSlot, onCreateSchedule }) => {
  const effectiveSlotOptions = useMemo(
    () =>
      slotOptions && slotOptions.length > 0
        ? slotOptions
        : import.meta.env?.VITE_SCHEDULE_SLOTS_JSON
          ? parseScheduleSlotOptions()
          : UNIFIO_SCHEDULE_SLOT_OPTIONS,
    [slotOptions]
  );

  const [schedLessonId, setSchedLessonId] = useState('');
  const [schedEnvironmentId, setSchedEnvironmentId] = useState('');
  const [schedDayOfWeek, setSchedDayOfWeek] = useState(1);
  const [schedSlot, setSchedSlot] = useState<ScheduleTimeSlot>(
    () => initialSlot ?? effectiveSlotOptions[0]?.value ?? '19:15-20:55'
  );
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [slotError, setSlotError] = useState<string | null>(null);

  useEffect(() => {
    const nextSlot = resolveSyncedScheduleSlot(schedSlot, effectiveSlotOptions);
    if (nextSlot !== schedSlot) setSchedSlot(nextSlot);
  }, [effectiveSlotOptions, schedSlot]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSlotError(null);
    let resolvedSlot = schedSlot;
    if (schedSlot === 'CUSTOM') {
      const error = validateCustomScheduleRange(customStart, customEnd);
      if (error) {
        setSlotError(error);
        return;
      }
      resolvedSlot = `${customStart.trim()}-${customEnd.trim()}`;
    }
    await onCreateSchedule({
      lessonId: schedLessonId,
      environmentId: schedEnvironmentId,
      dayOfWeek: schedDayOfWeek,
      slot: resolvedSlot,
    });
  };

  return (
    <form onSubmit={handleSubmit} method="POST" className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
      <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
        <CalendarPlus className="w-4 h-4 text-blue-600" aria-hidden="true" />
        Alocar Aula na Grade Oficial (`Schedule` — RN01 / RN10)
      </h3>

      <div className="space-y-1">
        <label htmlFor="sched-lesson-select" className="block text-xs font-bold text-slate-700">
          Aula (Turma + Disciplina + Professor)
        </label>
        <select
          id="sched-lesson-select" name="lessonId" value={schedLessonId}
          onChange={(e) => setSchedLessonId(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          {catalog?.lessons.map((l) => (
            <option key={l.id} value={l.id}>{l.classGroup.name} — {l.subject.name} ({l.professor.name})</option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <label htmlFor="sched-env-select" className="block text-xs font-bold text-slate-700">
          Ambiente Planejado
        </label>
        <select
          id="sched-env-select" name="environmentId" value={schedEnvironmentId}
          onChange={(e) => setSchedEnvironmentId(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
        >
          {allEnvironments.filter((e) => e.isActive).map((e) => (
            <option key={e.id} value={e.id}>{e.code} — {e.name}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label htmlFor="sched-day-select" className="block text-xs font-bold text-slate-700">Dia da Semana</label>
          <select
            id="sched-day-select" name="dayOfWeek" value={schedDayOfWeek}
            onChange={(e) => setSchedDayOfWeek(Number(e.target.value))}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            {ACADEMIC_WEEKDAY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label htmlFor="sched-slot-select" className="block text-xs font-bold text-slate-700">Horário UNIFIO</label>
          <select
            id="sched-slot-select" name="slot" value={schedSlot}
            onChange={(e) => { setSchedSlot(e.target.value as ScheduleTimeSlot); setSlotError(null); }}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            {effectiveSlotOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
            <option value="CUSTOM">Horário Personalizado (HH:mm - HH:mm)</option>
          </select>
        </div>
      </div>

      {schedSlot === 'CUSTOM' && (
        <div className="grid grid-cols-2 gap-3">
          {[
            { id: 'sched-custom-start', name: 'customStart', label: 'Início Personalizado', value: customStart, setter: setCustomStart },
            { id: 'sched-custom-end', name: 'customEnd', label: 'Término Personalizado', value: customEnd, setter: setCustomEnd },
          ].map((field) => (
            <div key={field.id} className="space-y-1">
              <label htmlFor={field.id} className="block text-xs font-bold text-slate-700">{field.label}</label>
              <input
                id={field.id} name={field.name} type="time" value={field.value} required
                onChange={(e) => { field.setter(e.target.value); setSlotError(null); }}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              />
            </div>
          ))}
        </div>
      )}

      {slotError && (
        <p role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-bold text-red-700">
          {slotError}
        </p>
      )}

      <button
        type="submit"
        className="w-full min-h-[44px] rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-blue-700"
      >
        Alocar na Programação Oficial
      </button>
    </form>
  );
};

