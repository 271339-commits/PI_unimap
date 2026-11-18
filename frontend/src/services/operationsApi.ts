import type {
  ImpedimentSeverity,
  OperationalChangeType,
} from '../types/occupancy';
import type { ActiveOperationsResponse } from '../types/operations';
import { apiClient, normalizeOptionalString } from './httpClient';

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
