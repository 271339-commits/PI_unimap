import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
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
  fetchScheduleConfig,
  toggleEnvironmentActiveRequest,
} from '../../services/api';
import { AuditOrigin, EnvironmentType } from '../../types/api';
import {
  FlattenedEnvironmentItem,
  FlattenedFloorItem,
  mergeScheduleSlotOptions,
  ScheduleTimeSlot,
} from './historyCrudConstants';

export interface CreateEnvironmentFormValues {
  code: string;
  name: string;
  type: EnvironmentType;
  capacity: string;
  floorId: string;
}

export interface CreateScheduleFormValues {
  lessonId: string;
  environmentId: string;
  dayOfWeek: number;
  slot: ScheduleTimeSlot;
}

export function useHistoryAndCrud(isAdmin: boolean) {
  const queryClient = useQueryClient();
  const [originFilter, setOriginFilter] = useState<AuditOrigin | ''>('');
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);

  const { data: logs = [], isLoading: loadingLogs } = useQuery({
    queryKey: ['audit-history', originFilter],
    queryFn: () => fetchAuditHistory({ origin: originFilter || undefined, limit: 100 }),
    enabled: isAdmin,
  });

  const { data: blocks = [] } = useQuery({ queryKey: ['blocks'], queryFn: fetchBlocksCatalog });
  const { data: catalog } = useQuery({ queryKey: ['academic-catalog'], queryFn: fetchAcademicCatalog });
  const { data: scheduleConfig } = useQuery({
    queryKey: ['schedule-config'],
    queryFn: fetchScheduleConfig,
    staleTime: 300_000,
  });
  const scheduleSlotOptions = mergeScheduleSlotOptions(scheduleConfig?.timeSlots);

  const allFloors: FlattenedFloorItem[] = blocks.flatMap((b) =>
    b.floors.map((fl) => ({ ...fl, blockCode: b.code, blockName: b.name }))
  );

  const allEnvironments: FlattenedEnvironmentItem[] = blocks.flatMap((b) =>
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

  const runMutation = async (
    action: () => Promise<void>,
    keysToInvalidate: string[],
    successMessage: string
  ): Promise<boolean> => {
    setFeedbackError(null);
    setFeedbackSuccess(null);
    try {
      await action();
      await Promise.all(
        keysToInvalidate.map((key) => queryClient.invalidateQueries({ queryKey: [key] }))
      );
      setFeedbackSuccess(successMessage);
      return true;
    } catch (err) {
      setFeedbackError(extractApiErrorMessage(err));
      return false;
    }
  };

  const createEnvironment = async (input: CreateEnvironmentFormValues): Promise<boolean> => {
    const targetFloorId = input.floorId || allFloors[0]?.id;
    if (!targetFloorId) {
      setFeedbackSuccess(null);
      setFeedbackError('Selecione um andar válido.');
      return false;
    }
    return runMutation(
      () =>
        createEnvironmentRequest({
          code: input.code,
          name: input.name,
          type: input.type,
          capacity: Number(input.capacity) || 40,
          floorId: targetFloorId,
        }).then(() => undefined),
      ['blocks', 'occupancy', 'audit-history'],
      'Ambiente cadastrado com sucesso!'
    );
  };

  const toggleEnvironment = async (id: string, currentActive: boolean): Promise<void> => {
    await runMutation(
      () => toggleEnvironmentActiveRequest(id, !currentActive).then(() => undefined),
      ['blocks', 'occupancy', 'audit-history'],
      `Status administrativo do ambiente atualizado (${!currentActive ? 'Ativo' : 'Inativo - RN06'})!`
    );
  };

  const createProfessor = async (name: string, email: string): Promise<boolean> =>
    runMutation(
      () => createProfessorRequest({ name, email: email || undefined }).then(() => undefined),
      ['academic-catalog', 'audit-history'],
      'Docente cadastrado com sucesso!'
    );

  const createSubject = async (code: string, name: string): Promise<boolean> =>
    runMutation(
      () => createSubjectRequest({ code, name }).then(() => undefined),
      ['academic-catalog', 'audit-history'],
      'Disciplina cadastrada com sucesso!'
    );

  const createLesson = async (
    subjectIdArg: string,
    professorIdArg: string,
    classGroupIdArg: string
  ): Promise<boolean> => {
    const subjectId = subjectIdArg || catalog?.subjects[0]?.id;
    const professorId = professorIdArg || catalog?.professors[0]?.id;
    const classGroupId = classGroupIdArg || catalog?.classGroups[0]?.id;
    if (!subjectId || !professorId || !classGroupId) return false;
    return runMutation(
      () => createLessonRequest({ subjectId, professorId, classGroupId }).then(() => undefined),
      ['academic-catalog', 'audit-history'],
      'Vínculo de Aula (Disciplina + Professor + Turma) criado!'
    );
  };

  const createSchedule = async (input: CreateScheduleFormValues): Promise<boolean> => {
    const lessonId = input.lessonId || catalog?.lessons[0]?.id;
    const environmentId = input.environmentId || allEnvironments[0]?.id;
    if (!lessonId || !environmentId) return false;
    const [startTime, endTime] = input.slot.split('-');
    if (!startTime || !endTime || startTime >= endTime) {
      setFeedbackSuccess(null);
      setFeedbackError('Informe uma faixa horária válida (início < término).');
      return false;
    }
    return runMutation(
      () =>
        createOfficialScheduleRequest({
          lessonId,
          environmentId,
          dayOfWeek: input.dayOfWeek,
          startTime,
          endTime,
        }).then(() => undefined),
      ['occupancy', 'agenda', 'audit-history'],
      'Programação oficial alocada na grade sem conflitos (RN01, RN10)!'
    );
  };

  return {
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
  };
}
