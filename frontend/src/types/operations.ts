import type { Role } from './auth';
import type { ImpedimentSeverity, OperationalChangeType } from './occupancy';

export type AuditOrigin = 'MANUAL_ADMIN' | 'AUTOMATIC_ENGINE';

export interface AuditLogItem {
  id: string;
  origin: AuditOrigin;
  actionType: string;
  entityName: string;
  entityId: string;
  description: string;
  metadata: Record<string, unknown> | null;
  userId: string | null;
  occurredAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
  } | null;
}

export interface ActiveOperationsResponse {
  activeImpediments: {
    id: string;
    environmentId: string;
    severity: ImpedimentSeverity;
    reason: string;
    startsAt: string;
    endsAt: string | null;
    environment: {
      id: string;
      code: string;
      name: string;
      floor: { level: number; name: string; block: { code: string; name: string } };
    };
    createdBy: { id: string; name: string; email: string };
  }[];
  activeChanges: {
    id: string;
    scheduleId: string;
    type: OperationalChangeType;
    reason: string;
    startsAt: string;
    endsAt: string;
    destinationEnvironment: { id: string; code: string; name: string } | null;
    schedule: {
      id: string;
      dayOfWeek: number;
      startTime: string;
      endTime: string;
      environment: { id: string; code: string; name: string };
      lesson: {
        subject: { code: string; name: string };
        professor: { name: string };
        classGroup: { name: string };
      };
    };
    createdBy: { id: string; name: string; email: string };
  }[];
}
