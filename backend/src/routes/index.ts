import { Router } from 'express';
import { auditController } from '../controllers/AuditController';
import { authController } from '../controllers/AuthController';
import { crudController } from '../controllers/CrudController';
import { occupancyController } from '../controllers/OccupancyController';
import { operationController } from '../controllers/OperationController';
import { scheduleController } from '../controllers/ScheduleController';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware';

export const apiRouter = Router();

// Healthcheck
apiRouter.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'UNIFIO Occupancy System API',
    timezone: 'America/Sao_Paulo',
    timestamp: new Date().toISOString(),
  });
});

// 1. Autenticação
apiRouter.post('/auth/login', (req, res, next) => authController.login(req, res, next));
apiRouter.get('/auth/me', authenticate, (req, res, next) => authController.me(req, res, next));

// 2. Motor de Ocupação e Consulta Pública (Mapa e Agenda)
apiRouter.get('/environments/occupancy', (req, res, next) =>
  occupancyController.getEnvironmentsOccupancy(req, res, next)
);
apiRouter.get('/schedules/config', (req, res, next) =>
  scheduleController.getScheduleConfig(req, res, next)
);
apiRouter.get('/schedules/agenda', (req, res, next) =>
  scheduleController.getAgenda(req, res, next)
);

// 3. Catálogo público de apoio para filtros (Blocos, Andares, Professores, Turmas)
apiRouter.get('/blocks', (req, res, next) => crudController.listBlocks(req, res, next));
apiRouter.get('/floors', (req, res, next) => crudController.listFloors(req, res, next));
apiRouter.get('/environments', (req, res, next) =>
  crudController.listEnvironments(req, res, next)
);
apiRouter.get('/academic/catalog', (req, res, next) =>
  crudController.getAcademicCatalog(req, res, next)
);

// 4. Operações Administrativas (Alterações Operacionais e Impedimentos - RN08/RN09)
apiRouter.post('/operations/register', authenticate, requireAdmin, (req, res, next) =>
  operationController.register(req, res, next)
);
apiRouter.get('/operations/active', authenticate, requireAdmin, (req, res, next) =>
  operationController.listActive(req, res, next)
);
apiRouter.patch('/operations/:id/revoke', authenticate, requireAdmin, (req, res, next) =>
  operationController.revokeOperation(req, res, next)
);
apiRouter.patch('/impediments/:id/release', authenticate, requireAdmin, (req, res, next) =>
  operationController.releaseImpediment(req, res, next)
);

// 5. Histórico Auditável (US51)
apiRouter.get('/audit-history', authenticate, requireAdmin, (req, res, next) =>
  auditController.listAuditHistory(req, res, next)
);

// 6. CRUDs Estruturais e Acadêmicos (Autenticado ADMIN - US04 a US19)
apiRouter.post('/blocks', authenticate, requireAdmin, (req, res, next) =>
  crudController.createBlock(req, res, next)
);
apiRouter.patch('/blocks/:id/active', authenticate, requireAdmin, (req, res, next) =>
  crudController.toggleBlockActive(req, res, next)
);
apiRouter.post('/floors', authenticate, requireAdmin, (req, res, next) =>
  crudController.createFloor(req, res, next)
);
apiRouter.post('/environments', authenticate, requireAdmin, (req, res, next) =>
  crudController.createEnvironment(req, res, next)
);
apiRouter.patch('/environments/:id/active', authenticate, requireAdmin, (req, res, next) =>
  crudController.toggleEnvironmentActive(req, res, next)
);

apiRouter.post('/professors', authenticate, requireAdmin, (req, res, next) =>
  crudController.createProfessor(req, res, next)
);
apiRouter.post('/subjects', authenticate, requireAdmin, (req, res, next) =>
  crudController.createSubject(req, res, next)
);
apiRouter.post('/class-groups', authenticate, requireAdmin, (req, res, next) =>
  crudController.createClassGroup(req, res, next)
);
apiRouter.post('/lessons', authenticate, requireAdmin, (req, res, next) =>
  crudController.createLesson(req, res, next)
);

apiRouter.post('/schedules', authenticate, requireAdmin, (req, res, next) =>
  scheduleController.createSchedule(req, res, next)
);
apiRouter.patch('/schedules/:id/deactivate', authenticate, requireAdmin, (req, res, next) =>
  scheduleController.deactivateSchedule(req, res, next)
);

