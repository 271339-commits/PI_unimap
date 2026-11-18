import axios from 'axios';
import {
  AcademicCatalogResponse,
  ActiveOperationsResponse,
  AgendaResponse,
  AuditLogItem,
  AuditOrigin,
  AuthUser,
  BlockItem,
  EnvironmentPhysicalStatus,
  EnvironmentType,
  ImpedimentSeverity,
  OccupancyEvaluationResponse,
  OperationalChangeType,
} from '../types/api';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:3333/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

const TOKEN_STORAGE_KEY = 'unifio_occupancy_jwt';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function extractApiErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const serverMessage = err.response?.data?.error?.message;
    if (typeof serverMessage === 'string' && serverMessage.length > 0) {
      return serverMessage;
    }
    return err.message || 'Erro de comunicação com o servidor.';
  }
  if (err instanceof Error) {
    return err.message;
  }
  return 'Ocorreu um erro inesperado.';
}

// ==========================================
// 1. Autenticação
// ==========================================
export async function loginRequest(
  email: string,
  password: string
): Promise<{ token: string; user: AuthUser }> {
  const { data } = await apiClient.post<{ token: string; user: AuthUser }>(
    '/auth/login',
    { email, password }
  );
  return data;
}

export async function fetchMeRequest(): Promise<AuthUser> {
  const { data } = await apiClient.get<{ user: AuthUser }>('/auth/me');
  return data.user;
}

// ==========================================
// 2. Motor de Ocupação e Mapa
// ==========================================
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

// ==========================================
// 3. Minha Agenda
// ==========================================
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

// ==========================================
// 4. Operações Administrativas (Transferência / Cancelamento / Impedimentos)
// ==========================================
function normalizeOptionalString(value?: string): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export async function registerOperationalChange(payload: {
  scheduleId?: string;
  originEnvironmentId?: string;
  type: OperationalChangeType;
  destinationEnvironmentId?: string;
  reason: string;
  startsAt?: string;
  endsAt?: string;
  dayOfWeek?: number;
  referenceAt?: string;
  applyOriginImpediment?: boolean;
  impedimentSeverity?: ImpedimentSeverity;
}) {
  const { data } = await apiClient.post('/operations/register', payload);
  return data;
}

export async function fetchActiveOperations(params?: {
  at?: string;
  referenceAt?: string;
}): Promise<ActiveOperationsResponse> {
  const queryParams: { at?: string; referenceAt?: string } = {};
  const at = normalizeOptionalString(params?.at);
  const referenceAt = normalizeOptionalString(params?.referenceAt);
  if (at) queryParams.at = at;
  if (referenceAt) queryParams.referenceAt = referenceAt;

  const { data } =
    Object.keys(queryParams).length > 0
      ? await apiClient.get<ActiveOperationsResponse>('/operations/active', {
          params: queryParams,
        })
      : await apiClient.get<ActiveOperationsResponse>('/operations/active');
  return data;
}

export async function releaseImpedimentRequest(
  impedimentId: string,
  revertAssociatedTransfers = false,
  referenceAt?: string
) {
  const normalizedRef = normalizeOptionalString(referenceAt);
  const payload: {
    revertAssociatedTransfers: boolean;
    referenceAt?: string;
  } = normalizedRef
    ? { revertAssociatedTransfers, referenceAt: normalizedRef }
    : { revertAssociatedTransfers };

  const { data } = await apiClient.patch(
    `/impediments/${impedimentId}/release`,
    payload
  );
  return data;
}

export async function revokeOperationRequest(
  changeId: string,
  referenceAt?: string
) {
  const normalizedRef = normalizeOptionalString(referenceAt);
  const { data } = normalizedRef
    ? await apiClient.patch(`/operations/${changeId}/revoke`, {
        referenceAt: normalizedRef,
      })
    : await apiClient.patch(`/operations/${changeId}/revoke`);
  return data;
}

// ==========================================
// 5. Histórico Auditável
// ==========================================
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

// ==========================================
// 6. Catálogos e CRUDs
// ==========================================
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

