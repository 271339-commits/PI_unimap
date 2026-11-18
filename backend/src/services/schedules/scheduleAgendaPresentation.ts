import { OperationalChangeType } from '@prisma/client';

export const DAY_LABELS: Record<number, string> = {
  0: 'Domingo',
  1: 'Segunda-feira',
  2: 'Terça-feira',
  3: 'Quarta-feira',
  4: 'Quinta-feira',
  5: 'Sexta-feira',
  6: 'Sábado',
};

export interface AgendaAlertDTO {
  id: string;
  type: OperationalChangeType;
  title: string;
  description: string;
  classGroupName: string;
  subjectName: string;
  professorName: string;
  originEnvironmentCode: string;
  destinationEnvironmentCode: string | null;
  reason: string;
  startTime: string;
  endTime: string;
}

export interface AgendaChangeDetailsDTO {
  id: string;
  type: OperationalChangeType;
  reason: string;
  originEnvironmentCode: string;
  destinationEnvironmentCode: string | null;
  startsAt: string;
  endsAt: string;
}

export interface TransferredAgendaAlertParams {
  id: string;
  type?: OperationalChangeType;
  classGroupName: string;
  subjectName: string;
  professorName: string;
  originEnvironmentCode: string;
  destinationEnvironmentCode: string;
  reason: string;
  startTime: string;
  endTime: string;
}

export interface CancelledAgendaAlertParams {
  id: string;
  type?: OperationalChangeType;
  classGroupName: string;
  subjectName: string;
  professorName: string;
  originEnvironmentCode: string;
  reason: string;
  startTime: string;
  endTime: string;
}

export interface AgendaChangeDetailsParams {
  id: string;
  type: OperationalChangeType;
  reason: string;
  originEnvironmentCode: string;
  destinationEnvironmentCode: string | null;
  startsAt: Date;
  endsAt: Date;
}

export interface AgendaLessonSource {
  id: string;
  subject: { id: string; code: string; name: string };
  professor: { id: string; name: string; email: string | null };
  classGroup: {
    id: string;
    name: string;
    semester: number;
    shift: string;
    course: { name: string };
  };
}

/**
 * Monta o alerta consolidado da agenda para transferência de sala (ROOM_TRANSFER).
 */
export function buildTransferredAgendaAlert(
  params: TransferredAgendaAlertParams
): AgendaAlertDTO {
  return {
    id: params.id,
    type: params.type ?? OperationalChangeType.ROOM_TRANSFER,
    title: `! Aviso: ${params.classGroupName} transferida da Sala ${params.originEnvironmentCode} para ${params.destinationEnvironmentCode}`,
    description: `Aula transferida da sala ${params.originEnvironmentCode} para a sala ${params.destinationEnvironmentCode}. Motivo: ${params.reason}`,
    classGroupName: params.classGroupName,
    subjectName: params.subjectName,
    professorName: params.professorName,
    originEnvironmentCode: params.originEnvironmentCode,
    destinationEnvironmentCode: params.destinationEnvironmentCode,
    reason: params.reason,
    startTime: params.startTime,
    endTime: params.endTime,
  };
}

/**
 * Monta o alerta consolidado da agenda para cancelamento de aula (CANCELLATION).
 */
export function buildCancelledAgendaAlert(
  params: CancelledAgendaAlertParams
): AgendaAlertDTO {
  return {
    id: params.id,
    type: params.type ?? OperationalChangeType.CANCELLATION,
    title: `! Aviso: Aula de ${params.subjectName} (${params.classGroupName}) cancelada`,
    description: `Aula na Sala ${params.originEnvironmentCode} (${params.startTime} - ${params.endTime}) foi cancelada. Motivo: ${params.reason}`,
    classGroupName: params.classGroupName,
    subjectName: params.subjectName,
    professorName: params.professorName,
    originEnvironmentCode: params.originEnvironmentCode,
    destinationEnvironmentCode: null,
    reason: params.reason,
    startTime: params.startTime,
    endTime: params.endTime,
  };
}

/**
 * Formata os detalhes da alteração operacional ativa anexada a um item da agenda.
 */
export function buildAgendaChangeDetails(
  params: AgendaChangeDetailsParams
): AgendaChangeDetailsDTO {
  return {
    id: params.id,
    type: params.type,
    reason: params.reason,
    originEnvironmentCode: params.originEnvironmentCode,
    destinationEnvironmentCode: params.destinationEnvironmentCode,
    startsAt: params.startsAt.toISOString(),
    endsAt: params.endsAt.toISOString(),
  };
}

/**
 * Projeta os metadados acadêmicos da aula (disciplina, docente e turma) no formato AgendaItemDTO.
 */
export function buildAgendaLessonDTO(lesson: AgendaLessonSource) {
  return {
    id: lesson.id,
    subject: { id: lesson.subject.id, code: lesson.subject.code, name: lesson.subject.name },
    professor: { id: lesson.professor.id, name: lesson.professor.name, email: lesson.professor.email },
    classGroup: {
      id: lesson.classGroup.id,
      name: lesson.classGroup.name,
      semester: lesson.classGroup.semester,
      shift: lesson.classGroup.shift,
      courseName: lesson.classGroup.course.name,
    },
  };
}

export const scheduleAgendaPresentation = {
  DAY_LABELS,
  buildTransferredAgendaAlert,
  buildCancelledAgendaAlert,
  buildAgendaChangeDetails,
  buildAgendaLessonDTO,
};
