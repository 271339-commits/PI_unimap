import {
  createOfficialSchedule,
  deactivateOfficialSchedule,
  getScheduleAgenda,
} from './schedules';
import type { AgendaFilterParams, CreateOfficialScheduleInput } from './schedules';

export type { AgendaFilterParams, CreateOfficialScheduleInput };

/**
 * Facade para consulta da agenda semanal ("Minha Agenda") e gestão da grade oficial.
 */
export class ScheduleService {
  /**
   * Consulta a agenda ("Minha Agenda") filtrada por professor, turma, sala ou dia da semana,
   * destacando alertas visuais de transferências/cancelamentos ativos no timestamp avaliado.
   */
  async getAgenda(params: AgendaFilterParams) {
    return getScheduleAgenda(params);
  }

  /**
   * Cria programação oficial na grade (RN01, RN10) e grava log em AuditHistory.
   */
  async createSchedule(input: CreateOfficialScheduleInput, adminUserId: string) {
    return createOfficialSchedule(input, adminUserId);
  }

  /**
   * Exclusão lógica de programação oficial (RN09, US18 - proibido DELETE físico).
   */
  async deactivateSchedule(scheduleId: string, adminUserId: string) {
    return deactivateOfficialSchedule(scheduleId, adminUserId);
  }
}

export const scheduleService = new ScheduleService();
