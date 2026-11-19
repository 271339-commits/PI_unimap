import { AuditOrigin, Prisma, PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { SEED_CLASS_GROUPS, SEED_COURSES, SEED_PROFESSORS, SEED_SUBJECTS } from './academicCatalog';
import { SEED_BLOCKS, SEED_DEFAULT_PASSWORD, SEED_ENVIRONMENTS, SEED_FLOORS, SEED_USERS } from './infrastructureCatalog';
import { SEED_ACTIVE_OPERATIONAL_SCENARIO, SEED_SCHEDULE_PAGES, SEED_VALID_FROM, SEED_VALID_UNTIL } from './schedulesCatalog';
import type { SeedExecutionSummary } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

/** Gera chave natural determinística para indexação de andares por bloco e nível. */
export function floorNaturalKey(blockCode: string, level: number): string {
  return `${blockCode}:${level}`;
}

function requireId(map: Map<string, string>, key: string, entityLabel: string): string {
  const id = map.get(key);
  if (!id) throw new Error(`Chave natural não encontrada para ${entityLabel}: "${key}"`);
  return id;
}

/** Limpa todas as tabelas do domínio na ordem inversa de dependências (FK). */
export async function cleanupSeedDatabase(prisma: PrismaClient): Promise<void> {
  await prisma.auditHistory.deleteMany();
  await prisma.operationalChange.deleteMany();
  await prisma.impediment.deleteMany();
  await prisma.schedule.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.classGroup.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.professor.deleteMany();
  await prisma.course.deleteMany();
  await prisma.environment.deleteMany();
  await prisma.floor.deleteMany();
  await prisma.block.deleteMany();
  await prisma.user.deleteMany();
}

async function seedInfrastructure(prisma: PrismaClient, passwordHash: string) {
  const userIdsByEmail = new Map<string, string>();
  for (const user of SEED_USERS) {
    const created = await prisma.user.create({ data: { ...user, passwordHash } });
    userIdsByEmail.set(user.email, created.id);
  }

  const blockIdsByCode = new Map<string, string>();
  for (const block of SEED_BLOCKS) {
    const created = await prisma.block.create({ data: { ...block } });
    blockIdsByCode.set(block.code, created.id);
  }

  const floorIdsByKey = new Map<string, string>();
  for (const floor of SEED_FLOORS) {
    const blockId = requireId(blockIdsByCode, floor.blockCode, 'Block');
    const created = await prisma.floor.create({ data: { level: floor.level, name: floor.name, blockId } });
    floorIdsByKey.set(floorNaturalKey(floor.blockCode, floor.level), created.id);
  }

  const environmentIdsByCode = new Map<string, string>();
  const environmentCodes: string[] = [];
  for (const env of SEED_ENVIRONMENTS) {
    const floorId = requireId(floorIdsByKey, floorNaturalKey(env.blockCode, env.floorLevel), 'Floor');
    const created = await prisma.environment.create({
      data: {
        code: env.code, name: env.name, type: env.type, capacity: env.capacity,
        isActive: env.isActive, floorId, mapPosition: env.mapPosition as unknown as Prisma.InputJsonValue,
      },
    });
    environmentIdsByCode.set(env.code, created.id);
    environmentCodes.push(created.code);
  }

  return { userIdsByEmail, blockIdsByCode, floorIdsByKey, environmentIdsByCode, environmentCodes };
}

async function seedAcademic(prisma: PrismaClient, userIdsByEmail: Map<string, string>) {
  const courseIdsByCode = new Map<string, string>();
  for (const course of SEED_COURSES) {
    const created = await prisma.course.create({ data: { ...course } });
    courseIdsByCode.set(course.code, created.id);
  }

  const classGroupIdsByName = new Map<string, string>();
  for (const cg of SEED_CLASS_GROUPS) {
    const courseId = requireId(courseIdsByCode, cg.courseCode, 'Course');
    const created = await prisma.classGroup.create({
      data: { name: cg.name, semester: cg.semester, shift: cg.shift, year: cg.year, courseId },
    });
    classGroupIdsByName.set(cg.name, created.id);
  }

  const professorIdsByRegistration = new Map<string, string>();
  for (const prof of SEED_PROFESSORS) {
    const created = await prisma.professor.create({
      data: {
        name: prof.name,
        registration: prof.registration,
        ...(prof.email ? { email: prof.email } : {}),
        ...(prof.userEmail ? { userId: requireId(userIdsByEmail, prof.userEmail, 'User') } : {}),
      },
    });
    professorIdsByRegistration.set(prof.registration, created.id);
  }

  const subjectIdsByCode = new Map<string, string>();
  for (const subj of SEED_SUBJECTS) {
    const created = await prisma.subject.create({ data: { ...subj } });
    subjectIdsByCode.set(subj.code, created.id);
  }

  return { courseIdsByCode, classGroupIdsByName, professorIdsByRegistration, subjectIdsByCode };
}

async function seedSchedulePages(
  prisma: PrismaClient,
  environmentIdsByCode: Map<string, string>,
  academic: Awaited<ReturnType<typeof seedAcademic>>
) {
  const validFrom = new Date(SEED_VALID_FROM);
  const validUntil = new Date(SEED_VALID_UNTIL);
  const schedulesByEnvCode = new Map<string, string[]>();
  let allocationsCount = 0;
  let schedulesCount = 0;

  for (const page of SEED_SCHEDULE_PAGES) {
    const classGroupId = requireId(academic.classGroupIdsByName, page.classGroupName, 'ClassGroup');
    const environmentId = requireId(environmentIdsByCode, page.defaultEnvironmentCode, 'Environment');
    const envScheduleIds = schedulesByEnvCode.get(page.defaultEnvironmentCode) ?? [];

    for (const alloc of page.allocations) {
      allocationsCount += 1;
      const subjectId = requireId(academic.subjectIdsByCode, alloc.subjectCode, 'Subject');
      const professorId = requireId(academic.professorIdsByRegistration, alloc.professorRegistration, 'Professor');
      const lesson = await prisma.lesson.upsert({
        where: { subjectId_professorId_classGroupId: { subjectId, professorId, classGroupId } },
        update: {},
        create: { subjectId, professorId, classGroupId, isActive: true },
      });

      for (const slot of alloc.slots) {
        const [startTime, endTime] = slot.split('-');
        const sched = await prisma.schedule.create({
          data: { lessonId: lesson.id, environmentId, dayOfWeek: alloc.dayOfWeek, startTime, endTime, validFrom, validUntil, isActive: true },
        });
        envScheduleIds.push(sched.id);
        schedulesCount += 1;
      }
    }
    schedulesByEnvCode.set(page.defaultEnvironmentCode, envScheduleIds);
  }
  return { schedulesByEnvCode, allocationsCount, schedulesCount };
}

/** Executa a carga oficial completa e determinística da UNIFIO a partir dos catálogos declarativos. */
export async function runOfficialSeed(prisma: PrismaClient): Promise<SeedExecutionSummary> {
  await cleanupSeedDatabase(prisma);
  const passwordHash = await bcrypt.hash(SEED_DEFAULT_PASSWORD, 10);
  const infra = await seedInfrastructure(prisma, passwordHash);
  const academic = await seedAcademic(prisma, infra.userIdsByEmail);
  const { schedulesByEnvCode, allocationsCount, schedulesCount } = await seedSchedulePages(prisma, infra.environmentIdsByCode, academic);

  const scenario = SEED_ACTIVE_OPERATIONAL_SCENARIO;
  const now = new Date();
  const activeStartsAt = new Date(now.getTime() + scenario.startsOffsetDays * DAY_MS);
  const activeEndsAt = new Date(now.getTime() + scenario.endsOffsetDays * DAY_MS);
  const sourceEnvId = requireId(infra.environmentIdsByCode, scenario.sourceEnvironmentCode, 'Environment');
  const destEnvId = requireId(infra.environmentIdsByCode, scenario.destinationEnvironmentCode, 'Environment');
  const shiftStartEnvId = requireId(infra.environmentIdsByCode, scenario.shiftStartEnvironmentCode, 'Environment');
  const adminUserId = requireId(infra.userIdsByEmail, scenario.createdByUserEmail, 'User');

  const impediment = await prisma.impediment.create({
    data: { environmentId: sourceEnvId, severity: scenario.impedimentSeverity, reason: scenario.reason, startsAt: activeStartsAt, endsAt: activeEndsAt, createdByUserId: adminUserId },
  });

  const targetScheduleIds = schedulesByEnvCode.get(scenario.sourceEnvironmentCode) ?? [];
  for (const scheduleId of targetScheduleIds) {
    await prisma.operationalChange.create({
      data: { scheduleId, type: scenario.changeType, destinationEnvironmentId: destEnvId, reason: scenario.reason, startsAt: activeStartsAt, endsAt: activeEndsAt, createdByUserId: adminUserId, isActive: true },
    });
  }

  await prisma.auditHistory.createMany({
    data: [
      { origin: AuditOrigin.AUTOMATIC_ENGINE, actionType: 'SHIFT_START', entityName: 'Schedule', entityId: shiftStartEnvId, description: scenario.shiftStartDescription, occurredAt: new Date(now.getTime() - 3 * HOUR_MS) },
      { origin: AuditOrigin.MANUAL_ADMIN, actionType: 'IMPEDIMENT_CREATED', entityName: 'Impediment', entityId: impediment.id, description: scenario.impedimentAuditDescription, userId: adminUserId, occurredAt: new Date(now.getTime() - 2 * HOUR_MS) },
      { origin: AuditOrigin.MANUAL_ADMIN, actionType: 'ROOM_TRANSFER_REGISTERED', entityName: 'OperationalChange', entityId: destEnvId, description: scenario.transferAuditDescription, userId: adminUserId, occurredAt: new Date(now.getTime() - 119 * MINUTE_MS) },
    ],
  });

  return {
    usersCount: infra.userIdsByEmail.size, blocksCount: infra.blockIdsByCode.size, floorsCount: infra.floorIdsByKey.size,
    environmentsCount: infra.environmentIdsByCode.size, environmentCodes: infra.environmentCodes, coursesCount: academic.courseIdsByCode.size,
    classGroupsCount: academic.classGroupIdsByName.size, professorsCount: academic.professorIdsByRegistration.size,
    subjectsCount: academic.subjectIdsByCode.size, schedulePagesCount: SEED_SCHEDULE_PAGES.length, allocationsCount,
    schedulesCount, impedimentsCount: 1, operationalChangesCount: targetScheduleIds.length, auditHistoryCount: 3,
  };
}
