import React from 'react';
import { AcademicCatalogResponse, AcademicTimeSlotConfig } from '../../types/api';
import { FlattenedEnvironmentItem } from './historyCrudConstants';
import { CreateScheduleFormValues } from './useHistoryAndCrud';
import { OfficialScheduleAllocationForm } from './OfficialScheduleAllocationForm';
import { AcademicCatalogForms } from './AcademicCatalogForms';

interface AcademicCrudTabProps {
  catalog: AcademicCatalogResponse | undefined;
  allEnvironments: FlattenedEnvironmentItem[];
  scheduleSlotOptions?: AcademicTimeSlotConfig[];
  onCreateSchedule: (input: CreateScheduleFormValues) => Promise<boolean>;
  onCreateProfessor: (name: string, email: string) => Promise<boolean>;
  onCreateSubject: (code: string, name: string) => Promise<boolean>;
  onCreateLesson: (
    subjectId: string,
    professorId: string,
    classGroupId: string
  ) => Promise<boolean>;
}

export const AcademicCrudTab: React.FC<AcademicCrudTabProps> = ({
  catalog,
  allEnvironments,
  scheduleSlotOptions,
  onCreateSchedule,
  onCreateProfessor,
  onCreateSubject,
  onCreateLesson,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <OfficialScheduleAllocationForm
        catalog={catalog}
        allEnvironments={allEnvironments}
        slotOptions={scheduleSlotOptions}
        onCreateSchedule={onCreateSchedule}
      />

      <AcademicCatalogForms
        catalog={catalog}
        onCreateProfessor={onCreateProfessor}
        onCreateSubject={onCreateSubject}
        onCreateLesson={onCreateLesson}
      />
    </div>
  );
};

