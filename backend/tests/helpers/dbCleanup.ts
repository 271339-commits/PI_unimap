import { prisma } from '../../src/config/prisma';

/**
 * Rastreia IDs de registros temporários criados durante testes de integração
 * para removê-los na ordem segura de chaves estrangeiras, preservando o seed oficial.
 */
export class TestCleanupTracker {
  private readonly auditIds = new Set<string>();
  private readonly auditEntityIds = new Set<string>();
  private readonly operationalChangeIds = new Set<string>();
  private readonly impedimentIds = new Set<string>();
  private readonly scheduleIds = new Set<string>();
  private readonly lessonIds = new Set<string>();
  private readonly classGroupIds = new Set<string>();
  private readonly subjectIds = new Set<string>();
  private readonly professorIds = new Set<string>();
  private readonly environmentIds = new Set<string>();
  private readonly floorIds = new Set<string>();
  private readonly blockIds = new Set<string>();
  private readonly startedAt = new Date();

  trackAudit(id: string): void {
    this.auditIds.add(id);
  }

  trackAuditEntity(entityId: string): void {
    this.auditEntityIds.add(entityId);
  }

  trackOperationalChange(id: string): void {
    this.operationalChangeIds.add(id);
    this.auditEntityIds.add(id);
  }

  trackImpediment(id: string): void {
    this.impedimentIds.add(id);
    this.auditEntityIds.add(id);
  }

  trackSchedule(id: string): void {
    this.scheduleIds.add(id);
    this.auditEntityIds.add(id);
  }

  trackLesson(id: string): void {
    this.lessonIds.add(id);
    this.auditEntityIds.add(id);
  }

  trackClassGroup(id: string): void {
    this.classGroupIds.add(id);
    this.auditEntityIds.add(id);
  }

  trackSubject(id: string): void {
    this.subjectIds.add(id);
    this.auditEntityIds.add(id);
  }

  trackProfessor(id: string): void {
    this.professorIds.add(id);
    this.auditEntityIds.add(id);
  }

  trackEnvironment(id: string): void {
    this.environmentIds.add(id);
    this.auditEntityIds.add(id);
  }

  trackFloor(id: string): void {
    this.floorIds.add(id);
    this.auditEntityIds.add(id);
  }

  trackBlock(id: string): void {
    this.blockIds.add(id);
    this.auditEntityIds.add(id);
  }

  async cleanupAll(): Promise<void> {
    if (this.auditIds.size > 0) {
      await prisma.auditHistory.deleteMany({
        where: { id: { in: Array.from(this.auditIds) } },
      });
    }

    if (this.auditEntityIds.size > 0) {
      await prisma.auditHistory.deleteMany({
        where: {
          entityId: { in: Array.from(this.auditEntityIds) },
          occurredAt: { gte: this.startedAt },
        },
      });
    }

    if (this.operationalChangeIds.size > 0) {
      await prisma.operationalChange.deleteMany({
        where: { id: { in: Array.from(this.operationalChangeIds) } },
      });
    }

    if (this.impedimentIds.size > 0) {
      await prisma.impediment.deleteMany({
        where: { id: { in: Array.from(this.impedimentIds) } },
      });
    }

    if (this.scheduleIds.size > 0) {
      await prisma.schedule.deleteMany({
        where: { id: { in: Array.from(this.scheduleIds) } },
      });
    }

    if (this.lessonIds.size > 0) {
      await prisma.lesson.deleteMany({
        where: { id: { in: Array.from(this.lessonIds) } },
      });
    }

    if (this.classGroupIds.size > 0) {
      await prisma.classGroup.deleteMany({
        where: { id: { in: Array.from(this.classGroupIds) } },
      });
    }

    if (this.subjectIds.size > 0) {
      await prisma.subject.deleteMany({
        where: { id: { in: Array.from(this.subjectIds) } },
      });
    }

    if (this.professorIds.size > 0) {
      await prisma.professor.deleteMany({
        where: { id: { in: Array.from(this.professorIds) } },
      });
    }

    if (this.environmentIds.size > 0) {
      await prisma.environment.deleteMany({
        where: { id: { in: Array.from(this.environmentIds) } },
      });
    }

    if (this.floorIds.size > 0) {
      await prisma.floor.deleteMany({
        where: { id: { in: Array.from(this.floorIds) } },
      });
    }

    if (this.blockIds.size > 0) {
      await prisma.block.deleteMany({
        where: { id: { in: Array.from(this.blockIds) } },
      });
    }
  }
}
