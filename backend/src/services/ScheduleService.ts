import { createOfficialSchedule, deactivateOfficialSchedule, getScheduleAgenda, getScheduleConfig } from './schedules';
import type { AgendaFilterParams, CreateOfficialScheduleInput, ScheduleConfigDTO } from './schedules';

export type { AgendaFilterParams, CreateOfficialScheduleInput, ScheduleConfigDTO };

/**
 * Facade para consulta da agenda semanal ("Minha Agenda") e gestão da grade oficial.
 */
export class ScheduleService {
  /** Retorna as configurações parametrizadas de horários, presets e turnos em America/Sao_Paulo. */
  getScheduleConfig(): ScheduleConfigDTO {
    return getScheduleConfig();
  }

  /** Consulta a agenda ("Minha Agenda") com alertas de transferências/cancelamentos ativos. */
  async getAgenda(params: AgendaFilterParams) {
    return getScheduleAgenda(params);
  }

  /** Cria programação oficial na grade (RN01, RN10) e grava log em AuditHistory. */
  async createSchedule(input: CreateOfficialScheduleInput, adminUserId: string, referenceAt?: Date | string) {
    return createOfficialSchedule(input, adminUserId, referenceAt);
  }

  /** Exclusão lógica de programação oficial (RN09, US18 - proibido DELETE físico). */
  async deactivateSchedule(scheduleId: string, adminUserId: string) {
    return deactivateOfficialSchedule(scheduleId, adminUserId);
  }
}

export const scheduleService = new ScheduleService();
