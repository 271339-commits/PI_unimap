# TASKS 001 — Suíte Completa de Testes Automatizados

- **Spec:** [SPEC.md](./SPEC.md)
- **Plano:** [PLAN.md](./PLAN.md)
- **Status Global:** AGUARDANDO APROVAÇÃO (Portão de Dependências — `AGENTS.md` Regra 4)

---

## Fila de Execução (Loop Engineering)

### [ ] T01 — [BACKEND] Configurar Vitest, Supertest e Fixtures Reais UNIFIO
- **Depende de:** Aprovação explícita do usuário para instalar `vitest`, `supertest` e `@types/supertest` em `backend/package.json`
- **CAs atendidos:** Infraestrutura base (`CA-01` a `CA-10`)
- **Arquivos permitidos:** `backend/package.json`, `backend/vitest.config.ts`, `backend/tests/helpers/unifioFixtures.ts`, `backend/tests/helpers/dbCleanup.ts`
- **Arquivos proibidos:** `backend/src/**`, `frontend/**`
- **O que fazer:**
  1. Instalar `vitest`, `supertest` e `@types/supertest` em `devDependencies` de `backend/package.json` e adicionar scripts `"test": "vitest run"` e `"test:watch": "vitest"`.
  2. Criar `backend/vitest.config.ts` com `fileParallelism: false` e suporte TypeScript.
  3. Criar `unifioFixtures.ts` com builders tipados de `EnvironmentWithOccupancyRelations` usando apenas salas, blocos, turmas e docentes reais do `seed.ts` (Salas `208`, `210`, `725`, `102`, `6º Termo A`, `Prof. Carlos Alberto Mendes`).
  4. Criar `dbCleanup.ts` para remoção ordenada (respeitando FKs) de registros temporários criados por testes de integração.
- **Checker (Validação):** `cd backend; npx tsc --noEmit`
- **Mensagem de Commit sugerida:** `test(backend): configura vitest, supertest e fixtures reais UNIFIO`

### [ ] T02 — [BACKEND] Testes Unitários de Fuso Horário America/Sao_Paulo (`CA-01`)
- **Depende de:** T01
- **CAs atendidos:** CA-01
- **Arquivos permitidos:** `backend/tests/unit/timezone.spec.ts`
- **Arquivos proibidos:** `backend/src/**`, `frontend/**`
- **O que fazer:** Testar `extractSaoPauloParts` na virada UTC (`2026-11-10T01:30:00.000Z` -> Segunda-feira `22:30` em `2026-11-09`), timestamp inválido lançando erro, `buildSaoPauloDate`, `getSaoPauloDayBounds` e `doTimesOverlap` nos turnos `19:15-20:55` e `21:10-22:50`.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npx vitest run tests/unit/timezone.spec.ts`
- **Mensagem de Commit sugerida:** `test(backend): adiciona testes unitários de timezone America/Sao_Paulo`

### [ ] T03 — [BACKEND] Testes Unitários do Motor de Ocupação e 6 Níveis de Precedência (`CA-02`)
- **Depende de:** T01
- **CAs atendidos:** CA-02
- **Arquivos permitidos:** `backend/tests/unit/occupancyEngine.precedence.spec.ts`
- **Arquivos proibidos:** `backend/src/**`, `frontend/**`
- **O que fazer:** Testar `OccupancyEngineService.evaluateEnvironment` cobrindo todos os 6 níveis (`INACTIVE #6b7280`, `UNUSABLE #ef4444`, `BLOCKED #eab308`, `ROOM_TRANSFER #3b82f6`, `SCHEDULE #3b82f6`, `FREE #22c55e`), `outgoingChange` quando bloqueada ou cancelada, `nextScheduledOccupation` no mesmo dia e `evaluateAllEnvironments` (filtros `search`, `status`, `blockCode`, `floorLevel` e `summary`).
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npx vitest run tests/unit/occupancyEngine.precedence.spec.ts`
- **Mensagem de Commit sugerida:** `test(backend): cobre 6 níveis de precedência e filtros do OccupancyEngineService`

### [ ] T04 — [BACKEND] Testes Unitários de Validação de Alocação e Conflitos (`CA-03`)
- **Depende de:** T01
- **CAs atendidos:** CA-03
- **Arquivos permitidos:** `backend/tests/unit/occupancyEngine.allocation.spec.ts`
- **Arquivos proibidos:** `backend/src/**`, `frontend/**`
- **O que fazer:** Testar `validateEnvironmentAvailabilityForAllocation` cobrindo ambiente inexistente, `INACTIVE` (`RN06`), `BLOCKED`/`UNUSABLE` (`RN05`/`RN07`), conflito com grade oficial (`RN10`), conflito com transferência recebida concorrente (`RN10`), `ignoreScheduleId` e sala destino liberada por `OperationalChange`.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npx vitest run tests/unit/occupancyEngine.allocation.spec.ts`
- **Mensagem de Commit sugerida:** `test(backend): cobre validação de alocação e conflitos RN05-RN10`

### [ ] T05 — [BACKEND] Testes Unitários do Agendador Automático de Turnos (`CA-08`)
- **Depende de:** T01
- **CAs atendidos:** CA-08
- **Arquivos permitidos:** `backend/tests/unit/shiftScheduler.spec.ts`
- **Arquivos proibidos:** `backend/src/**`, `frontend/**`
- **O que fazer:** Usar fake timers para testar `startShiftTransitionScheduler` nos horários `19:15`, `20:55`, `21:10` e `22:50` (Segunda a Sábado), validar deduplicação por `triggerKey`, ausência de disparo no Domingo (`dayOfWeek = 0`) e gravação de `AuditHistory` (`AUTOMATIC_ENGINE`) + emissão de `occupancy:updated`.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npx vitest run tests/unit/shiftScheduler.spec.ts`
- **Mensagem de Commit sugerida:** `test(backend): cobre shiftScheduler automático de turnos`

### [ ] T06 — [BACKEND] Testes de Integração de Autenticação JWT e RBAC (`CA-04`)
- **Depende de:** T01
- **CAs atendidos:** CA-04
- **Arquivos permitidos:** `backend/tests/integration/auth.rbac.spec.ts`
- **Arquivos proibidos:** `backend/src/**`, `frontend/**`
- **O que fazer:** Via `supertest(app)` contra o banco populado pelo `seed.ts`, testar `POST /api/v1/auth/login` (`coord.es@unifio.edu.br`, `carlos.mendes@unifio.edu.br`, `aluno.es@unifio.edu.br`, senha incorreta `401`), `GET /api/v1/auth/me` (token válido, ausente `401 MISSING_TOKEN`, inválido `401 INVALID_TOKEN`) e bloqueio `403 FORBIDDEN_ADMIN_ONLY` para `STUDENT` e `PROFESSOR` nas rotas administrativas.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npx vitest run tests/integration/auth.rbac.spec.ts`
- **Mensagem de Commit sugerida:** `test(backend): adiciona testes de integração para auth JWT e RBAC`

### [ ] T07 — [BACKEND] Testes de Integração de Ocupação e Agenda Acadêmica (`CA-02`, `CA-05`)
- **Depende de:** T06
- **CAs atendidos:** CA-02, CA-05
- **Arquivos permitidos:** `backend/tests/integration/occupancy.agenda.spec.ts`
- **Arquivos proibidos:** `backend/src/**`, `frontend/**`
- **O que fazer:** Testar `GET /api/v1/environments/occupancy` em horário noturno (`19:30` e `21:30` em `America/Sao_Paulo`), validando a transferência real do seed (`208` -> `BLOCKED`, `210` -> `OCCUPIED` por `ROOM_TRANSFER` do `6º Termo A`, `725` -> `OCCUPIED` `6º Termo B`), filtros (`search`, `blockCode`, `status`) e `GET /api/v1/schedules/agenda` (filtros e fallback de fim de semana para `dayOfWeek = 1`).
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npx vitest run tests/integration/occupancy.agenda.spec.ts`
- **Mensagem de Commit sugerida:** `test(backend): adiciona testes de integração para ocupação e agenda`

### [ ] T08 — [BACKEND] Testes de Integração de Operações, Impedimentos, CRUDs e Auditoria (`CA-06`, `CA-07`)
- **Depende de:** T06
- **CAs atendidos:** CA-06, CA-07
- **Arquivos permitidos:** `backend/tests/integration/operations.impediments.spec.ts`, `backend/tests/integration/crud.schedules.audit.spec.ts`
- **Arquivos proibidos:** `backend/src/**`, `frontend/**`
- **O que fazer:**
  1. Em `operations.impediments.spec.ts`: testar `POST /api/v1/operations/register` (`ROOM_TRANSFER`, `CANCELLATION`, impedimento), `GET /api/v1/operations/active`, `PATCH /api/v1/operations/:id/revoke`, `PATCH /api/v1/impediments/:id/release` (com `revertAssociatedTransfers`) e geração de `AuditHistory`.
  2. Em `crud.schedules.audit.spec.ts`: testar `/api/v1/health`, `/blocks`, `/floors`, `/environments` (incluindo regex 3 dígitos `D10/D11`, erro `P2002` `409` e `PATCH /environments/:id/active`), `/academic/catalog`, `/professors`, `/subjects`, `/class-groups`, `/lessons`, `/schedules` (criar e desativar) e `/audit-history`, limpando todos os registros temporários em `afterAll`.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npx vitest run tests/integration/operations.impediments.spec.ts tests/integration/crud.schedules.audit.spec.ts`
- **Mensagem de Commit sugerida:** `test(backend): cobre operações, impedimentos, CRUDs e auditoria via API`

### [ ] T09 — [BACKEND] Testes Diagnósticos dos Bugs 4.1 a 4.6 do `TECH_DEBT.md` (`CA-10`)
- **Depende de:** T07, T08
- **CAs atendidos:** CA-10
- **Arquivos permitidos:** `backend/tests/integration/techDebt.bugs.spec.ts`
- **Arquivos proibidos:** `backend/src/**`, `frontend/**`
- **O que fazer:** Escrever casos reproduzíveis para os 6 itens da Seção 4 do `TECH_DEBT.md` (`4.1` seleção em dias diferentes de segunda / `scheduleId: undefined`, `4.2` dessincronia `simulatedAt` vs `releasedAt`, `4.4` impedimento de 2 dias bloqueando grade semestral, `4.5` inativação de bloco ignorada por `OccupancyEngineService`, `4.6` erro `P2025`/`P2003` caindo em `500`), documentando explicitamente no código o estado atual vs. o contrato alvo para as futuras Specs de correção.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npm test`
- **Mensagem de Commit sugerida:** `test(backend): adiciona suíte diagnóstica dos bugs 4.1 a 4.6 do TECH_DEBT`

### [ ] T10 — [FRONTEND] Configurar Vitest e Testes de Geometria Espacial 2D e Apresentação (`CA-09`)
- **Depende de:** Aprovação explícita do usuário para instalar `vitest` em `frontend/package.json`
- **CAs atendidos:** CA-09
- **Arquivos permitidos:** `frontend/package.json`, `frontend/vitest.config.ts`, `frontend/src/constants/spatial/__tests__/spatialNodes.spec.ts`
- **Arquivos proibidos:** `backend/**`, `frontend/src/components/**`, `frontend/src/pages/**`
- **O que fazer:**
  1. Instalar `vitest` em `devDependencies` de `frontend/package.json` e adicionar `"test": "vitest run"`.
  2. Criar `frontend/vitest.config.ts`.
  3. Testar `toWorldCoords` (rotação de blocos), `resolveLiveRoomPresentation` (sala ocupada, impedida com transferência de saída, livre com próxima aula, livre no turno) e `buildSpatialNodes` cruzando `RAW_SPATIAL_DEFINITIONS` com DTOs reais das salas `208`, `210` e `725`.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; npm test; npm run build`
- **Mensagem de Commit sugerida:** `test(frontend): configura vitest e cobre lógica espacial 2D do mapa`
