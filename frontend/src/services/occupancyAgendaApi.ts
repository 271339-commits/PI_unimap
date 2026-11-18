import type { AgendaResponse } from '../types/agenda';
import type {
  EnvironmentPhysicalStatus,
  OccupancyEvaluationResponse,
} from '../types/occupancy';
import { apiClient } from './httpClient';

export async function fetchEnvironmentsOccupancy(params?: {
  blockCode?: string;
  floorLevel?: number;
  search?: string;
  status?: EnvironmentPhysicalStatus;
  at?: string;
}): Promise<OccupancyEvaluationResponse> {
  const { data } = await apiClient.get<OccupancyEvaluationResponse>(
    '/environments/occupancy',
    { params }
  );
  return data;
}

export async function fetchSchedulesAgenda(params?: {
  dayOfWeek?: number;
  professorId?: string;
  classGroupId?: string;
  environmentId?: string;
  search?: string;
  at?: string;
}): Promise<AgendaResponse> {
  const { data } = await apiClient.get<AgendaResponse>('/schedules/agenda', {
    params,
  });
  return data;
}
