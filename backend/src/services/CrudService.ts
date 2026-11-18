import type { EnvironmentType, Prisma } from '@prisma/client';
import { academicCrudService, infrastructureCrudService } from './crud';

/**
 * Facade para operações administrativas de infraestrutura física e catálogo acadêmico.
 */
export class CrudService {
  // Blocos
  async listBlocks(includeInactive = true) {
    return infrastructureCrudService.listBlocks(includeInactive);
  }

  async createBlock(
    data: { code: string; name: string; description?: string },
    adminUserId: string
  ) {
    return infrastructureCrudService.createBlock(data, adminUserId);
  }

  async toggleBlockActive(id: string, isActive: boolean, adminUserId: string) {
    return infrastructureCrudService.toggleBlockActive(id, isActive, adminUserId);
  }

  // Andares
  async listFloors(blockId?: string) {
    return infrastructureCrudService.listFloors(blockId);
  }

  async createFloor(
    data: { blockId: string; level: number; name: string },
    adminUserId: string
  ) {
    return infrastructureCrudService.createFloor(data, adminUserId);
  }

  // Ambientes (Regra D10/D11)
  async listEnvironments() {
    return infrastructureCrudService.listEnvironments();
  }

  async createEnvironment(
    data: {
      code: string;
      name: string;
      type: EnvironmentType;
      capacity?: number;
      floorId: string;
      mapPosition?: Prisma.InputJsonValue;
    },
    adminUserId: string
  ) {
    return infrastructureCrudService.createEnvironment(data, adminUserId);
  }

  async toggleEnvironmentActive(id: string, isActive: boolean, adminUserId: string) {
    return infrastructureCrudService.toggleEnvironmentActive(id, isActive, adminUserId);
  }

  // Catálogo Acadêmico
  async listAcademicCatalog() {
    return academicCrudService.listAcademicCatalog();
  }

  async createProfessor(
    data: { name: string; email?: string; registration?: string },
    adminUserId: string
  ) {
    return academicCrudService.createProfessor(data, adminUserId);
  }

  async createSubject(
    data: { code: string; name: string },
    adminUserId: string
  ) {
    return academicCrudService.createSubject(data, adminUserId);
  }

  async createClassGroup(
    data: {
      name: string;
      semester: number;
      shift: string;
      year: number;
      courseId: string;
    },
    adminUserId: string
  ) {
    return academicCrudService.createClassGroup(data, adminUserId);
  }

  async createLesson(
    data: {
      subjectId: string;
      professorId: string;
      classGroupId: string;
    },
    adminUserId: string
  ) {
    return academicCrudService.createLesson(data, adminUserId);
  }
}

export const crudService = new CrudService();
