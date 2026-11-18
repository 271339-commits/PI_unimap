export type {
  CreateBlockInput,
  CreateFloorInput,
  CreateEnvironmentInput,
} from './infrastructureCrudService';

export {
  listBlocks,
  createBlock,
  toggleBlockActive,
  listFloors,
  createFloor,
  listEnvironments,
  createEnvironment,
  toggleEnvironmentActive,
  infrastructureCrudService,
} from './infrastructureCrudService';

export type {
  CreateProfessorInput,
  CreateSubjectInput,
  CreateClassGroupInput,
  CreateLessonInput,
} from './academicCrudService';

export {
  listAcademicCatalog,
  createProfessor,
  createSubject,
  createClassGroup,
  createLesson,
  academicCrudService,
} from './academicCrudService';
