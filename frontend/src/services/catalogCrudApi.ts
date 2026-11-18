import type { AcademicCatalogResponse, BlockItem } from '../types/catalog';
import type { EnvironmentType } from '../types/occupancy';
import type { AuditLogItem, AuditOrigin } from '../types/operations';
import { apiClient } from './httpClient';

export async function fetchAuditHistory(params?: {
  origin?: AuditOrigin;
  entityName?: string;
  limit?: number;
}): Promise<AuditLogItem[]> {
  const { data } = await apiClient.get<{ logs: AuditLogItem[] }>(
    '/audit-history',
    { params }
  );
  return data.logs;
}

export async function fetchBlocksCatalog(): Promise<BlockItem[]> {
  const { data } = await apiClient.get<{ blocks: BlockItem[] }>('/blocks');
  return data.blocks;
}

export async function fetchAcademicCatalog(): Promise<AcademicCatalogResponse> {
  const { data } = await apiClient.get<AcademicCatalogResponse>(
    '/academic/catalog'
  );
  return data;
}

export async function createEnvironmentRequest(payload: {
  code: string;
  name: string;
  type: EnvironmentType;
  capacity?: number;
  floorId: string;
}) {
  const { data } = await apiClient.post('/environments', payload);
  return data;
}

export async function toggleEnvironmentActiveRequest(
  environmentId: string,
  isActive: boolean
) {
  const { data } = await apiClient.patch(
    `/environments/${environmentId}/active`,
    { isActive }
  );
  return data;
}

export async function createOfficialScheduleRequest(payload: {
  lessonId: string;
  environmentId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}) {
  const { data } = await apiClient.post('/schedules', payload);
  return data;
}

export async function deactivateOfficialScheduleRequest(scheduleId: string) {
  const { data } = await apiClient.patch(
    `/schedules/${scheduleId}/deactivate`
  );
  return data;
}

export async function createProfessorRequest(payload: {
  name: string;
  email?: string;
  registration?: string;
}) {
  const { data } = await apiClient.post('/professors', payload);
  return data;
}

export async function createSubjectRequest(payload: {
  code: string;
  name: string;
}) {
  const { data } = await apiClient.post('/subjects', payload);
  return data;
}

export async function createClassGroupRequest(payload: {
  name: string;
  semester: number;
  shift: string;
  year: number;
  courseId: string;
}) {
  const { data } = await apiClient.post('/class-groups', payload);
  return data;
}

export async function createLessonRequest(payload: {
  subjectId: string;
  professorId: string;
  classGroupId: string;
}) {
  const { data } = await apiClient.post('/lessons', payload);
  return data;
}
