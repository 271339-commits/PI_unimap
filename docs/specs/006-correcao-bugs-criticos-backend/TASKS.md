# TASKS 006 — Correção de Bugs Críticos de Backend em Runtime e Falhas Lógicas

- **Spec:** [SPEC.md](./SPEC.md)
- **Plano:** [PLAN.md](./PLAN.md)
- **Status Global:** EM EXECUÇÃO

---

## Fila de Execução (Loop Engineering)

### [!] T01 — [BACKEND] Mapear Erros Prisma `P2025`, `P2003` e `P2023` em `error.middleware.ts` (`#01` / `4.6`)
- **Depende de:** Nenhuma
- **CAs atendidos:** CA-01
- **Arquivos permitidos:**
  - `backend/src/middlewares/error.middleware.ts`
  - `backend/tests/integration/techDebt.bugs.spec.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/schema.prisma`, `backend/prisma/seed.ts`, `backend/prisma/seed/**`
- **O que fazer:**
  1. Em `backend/src/middlewares/error.middleware.ts` (`<= 200` linhas físicas), ampliar o tratamento de `Prisma.PrismaClientKnownRequestError` (preservando `P2002 -> 409 UNIQUE_CONSTRAINT_VIOLATION`) para mapear:
     - `P2025` -> HTTP `404`, `code: 'RECORD_NOT_FOUND'`, mensagem amigável sem vazar stack/SQL e `details: err.meta`;
     - `P2003` -> HTTP `400`, `code: 'FOREIGN_KEY_VIOLATION'`, mensagem amigável indicando referência inexistente e `details: err.meta`;
     - `P2023` -> HTTP `400`, `code: 'INVALID_IDENTIFIER'`, mensagem amigável para UUID/identificador malformado.
  2. Em `backend/tests/integration/techDebt.bugs.spec.ts` (`<= 200` linhas físicas), atualizar o bloco `[Bug 4.6]` para validar que `PATCH /api/v1/environments/00000000-0000-0000-0000-000000000000/active` retorna `404` (`RECORD_NOT_FOUND`) e `POST /api/v1/floors` com `blockId` inexistente retorna `400` (`FOREIGN_KEY_VIOLATION`).
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npm test`
- **Mensagem de Commit sugerida:** `fix(backend): mapeia erros Prisma P2025, P2003 e P2023 no errorHandler`

---

### [ ] T02 — [BACKEND] Respeitar `Block.isActive` no Motor de Precedência e Alocação (`#02` / `4.5` — Parte 1)
- **Depende de:** T01
- **CAs atendidos:** CA-02
- **Arquivos permitidos:**
  - `backend/src/services/occupancy/occupancyPrecedenceEvaluator.ts`
  - `backend/src/services/occupancy/occupancyAllocationValidator.ts`
  - `backend/tests/integration/techDebt.bugs.spec.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/schema.prisma`
- **O que fazer:**
  1. Em `backend/src/services/occupancy/occupancyPrecedenceEvaluator.ts` (`<= 200` linhas físicas), considerar `!env.isActive || !env.floor.block.isActive` no Nível 1 de precedência (`INACTIVE`, `precedenceLevel: 1`, `currentOccupation: null`, `activeChange: null`, `activeImpediment: null`, `nextScheduledOccupation: null`) e calcular `baseInfo.isActive` como `env.isActive && env.floor.block.isActive`.
  2. Em `backend/src/services/occupancy/occupancyAllocationValidator.ts` (`<= 200` linhas físicas), bloquear alocação/transferência por `RN06` também quando `!env.floor.block.isActive`, retornando `available: false` com menção explícita a bloco inativo e `RN06`.
  3. Em `backend/tests/integration/techDebt.bugs.spec.ts` (`<= 200` linhas físicas), atualizar o bloco `[Bug 4.5]` para validar que a Sala `305` do `Bloco 3` inativado retorna `status: 'INACTIVE'` (`precedenceLevel: 1`) no fuso `America/Sao_Paulo` (`at=2026-11-16T19:30:00.000-03:00`) e restaura `FREE` ao reativar.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npm test`
- **Mensagem de Commit sugerida:** `fix(backend): propaga inativacao de bloco (RN06) no motor de ocupacao e alocacao`

---

### [ ] T03 — [BACKEND] Expor Endpoint `PATCH /api/v1/blocks/:id/active` em `CrudController` e `routes/index.ts` (`#02` / `4.5` — Parte 2)
- **Depende de:** T02
- **CAs atendidos:** CA-02
- **Arquivos permitidos:**
  - `backend/src/controllers/CrudController.ts`
  - `backend/src/routes/index.ts`
  - `backend/tests/integration/techDebt.bugs.spec.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/schema.prisma`
- **O que fazer:**
  1. Em `backend/src/controllers/CrudController.ts` (mantendo estritamente `<= 200` linhas físicas), adicionar schema Zod `toggleActiveSchema = z.object({ isActive: z.boolean() })` e implementar o método `toggleBlockActive(req, res, next)` delegando para `crudService.toggleBlockActive(id, parsed.isActive, req.user!.sub)`.
  2. Em `backend/src/routes/index.ts` (`<= 200` linhas físicas), registrar `apiRouter.patch('/blocks/:id/active', authenticate, requireAdmin, (req, res, next) => crudController.toggleBlockActive(req, res, next))`.
  3. Em `backend/tests/integration/techDebt.bugs.spec.ts` (mantendo estritamente `<= 200` linhas físicas; remover o import não mais utilizado de `crudService`), atualizar o cenário `[Bug 4.5]` para alternar o estado do `Bloco 3` via requisição HTTP autenticada `PATCH /api/v1/blocks/${block3Id}/active` (mantendo a restauração `{ isActive: true }` no bloco `finally`). A asserção explícita do spy Socket.IO `emitOccupancyUpdated` do `CA-02` fica concentrada em `spec006.regression.spec.ts` (`T09`) para preservar folga no teto de 200 linhas em `techDebt.bugs.spec.ts` até `T08`.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npm test`
- **Mensagem de Commit sugerida:** `feat(backend): expoe endpoint PATCH /api/v1/blocks/:id/active para toggle administrativo`

---

### [ ] T04 — [BACKEND] Diferenciar `allocationMode` (`OPERATIONAL_TRANSFER` vs `OFFICIAL_SCHEDULE`) nos Contratos e Validador (`#03` / `4.4` — Parte 1)
- **Depende de:** T02
- **CAs atendidos:** CA-03
- **Arquivos permitidos:**
  - `backend/src/types/occupancy.types.ts`
  - `backend/src/services/occupancy/occupancyAllocationValidator.ts`
  - `backend/tests/unit/occupancyModules.spec.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/schema.prisma`
- **O que fazer:**
  1. Em `backend/src/types/occupancy.types.ts` (`<= 200` linhas físicas), adicionar os campos opcionais `allocationMode?: 'OPERATIONAL_TRANSFER' | 'OFFICIAL_SCHEDULE'` e `referenceAt?: Date` em `AllocationAvailabilityParams`.
  2. Em `backend/src/services/occupancy/occupancyAllocationValidator.ts` (`<= 200` linhas físicas), ao validar `env.impediments`:
     - Manter bloqueio total (`RN05`/`RN07`) para qualquer impedimento sobreposto quando `allocationMode` for `'OPERATIONAL_TRANSFER'` (padrão);
     - Quando `allocationMode === 'OFFICIAL_SCHEDULE'`, bloquear **somente** se o impedimento sobreposto for indefinido (`imp.endsAt === null && imp.startsAt <= params.endsAt`) ou cobrir integralmente toda a janela da grade (`imp.startsAt <= params.startsAt && imp.endsAt >= params.endsAt`), ignorando manutenções pontuais finitas dentro do semestre.
  3. Em `backend/tests/unit/occupancyModules.spec.ts` (mantendo folga abaixo de `200` linhas físicas — alvo `~172` linhas para comportar os testes de `T06`), adicionar asserções unitárias concisas para `allocationMode: 'OFFICIAL_SCHEDULE'` (bloqueio pontual de 2 dias liberado, impedimento indefinido `endsAt: null` bloqueado, `Block.isActive = false` bloqueado por `RN06`).
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npm test`
- **Mensagem de Commit sugerida:** `fix(backend): diferencia bloqueio pontual de interdição recorrente no occupancyAllocationValidator`

---

### [ ] T05 — [BACKEND] Aplicar `allocationMode: 'OFFICIAL_SCHEDULE'` em `ScheduleService.createSchedule` (`#03` / `4.4` — Parte 2)
- **Depende de:** T04
- **CAs atendidos:** CA-03
- **Arquivos permitidos:**
  - `backend/src/services/ScheduleService.ts`
  - `backend/tests/integration/techDebt.bugs.spec.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/schema.prisma`
- **O que fazer:**
  1. Em `backend/src/services/ScheduleService.ts` (edição cirúrgica preservando tamanho sem inflar o arquivo legado), validar `validFrom < validUntil` (retornando `400 INVALID_SCHEDULE_VALIDITY` se inválida ou `NaN`) e passar `allocationMode: 'OFFICIAL_SCHEDULE'` na chamada `occupancyEngineService.validateEnvironmentAvailabilityForAllocation(...)` dentro de `createSchedule`.
  2. Em `backend/tests/integration/techDebt.bugs.spec.ts` (mantendo estritamente `<= 200` linhas físicas), atualizar o teste `[Bug 4.4]` para validar que cadastrar grade semestral (`POST /api/v1/schedules`) no `Lab. Inf. 713` sob manutenção pontual `BLOCKED` de 2 dias (`2026-11-16` a `2026-11-18` em `-03:00`) retorna `201 Created` (rastreando o `scheduleId` criado no `tracker.trackSchedule`), mantendo `Lab. Inf. 713` como `BLOCKED` durante os 2 dias no `/environments/occupancy`.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npm test`
- **Mensagem de Commit sugerida:** `fix(backend): permite cadastro de grade semestral sob impedimento pontual no ScheduleService`

---

### [ ] T06 — [BACKEND] Alinhar Repositório de Ambientes e Motor de Ocupação com Janela Temporal de `releasedAt` (`#04` / `4.2` — Camada Leitura)
- **Depende de:** T04
- **CAs atendidos:** CA-05
- **Arquivos permitidos:**
  - `backend/src/repositories/environment.repository.ts`
  - `backend/src/services/OccupancyEngineService.ts`
  - `backend/src/services/occupancy/occupancyChangeResolvers.ts`
  - `backend/src/services/occupancy/index.ts`
  - `backend/tests/unit/occupancyModules.spec.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/schema.prisma`
- **O que fazer:**
  1. Em `backend/src/repositories/environment.repository.ts` (`<= 200` linhas físicas), remover o filtro fixo `where: { releasedAt: null }` de `environmentOccupancyInclude.impediments` e criar helper `buildOccupancyInclude(at?: Date)` aplicando `{ where: at ? { OR: [{ releasedAt: null }, { releasedAt: { gt: at } }] } : { releasedAt: null } }` nos métodos `findAllForOccupancy(filters)` (aceitando `at?: Date`) e `findByIdForOccupancy(id, at?)`, mantendo `EnvironmentWithOccupancyRelations` inalterado.
  2. Em `backend/src/services/OccupancyEngineService.ts` (`<= 200` linhas físicas), repassar `at: spParts.originalTimestamp` para `environmentRepository.findAllForOccupancy(...)`.
  3. Em `backend/src/services/occupancy/occupancyChangeResolvers.ts` (mantendo estritamente `<= 200` linhas físicas — atualmente `197` linhas), exportar `isImpedimentActiveAt` mantendo a semântica `(imp.releasedAt === null || imp.releasedAt > ts) && imp.startsAt <= ts && (imp.endsAt === null || imp.endsAt >= ts)` em simetria exata com o repositório.
  4. Em `backend/src/services/occupancy/index.ts` (`<= 200` linhas físicas), reexportar `isImpedimentActiveAt` junto aos demais helpers de `./occupancyChangeResolvers`.
  5. Em `backend/tests/unit/occupancyModules.spec.ts` (mantendo estritamente `<= 200` linhas físicas), importar `isImpedimentActiveAt` de `../../src/services/occupancy` e adicionar asserções unitárias cobrindo `releasedAt === null`, `releasedAt > ts` (ativo no instante passado anterior à liberação), `releasedAt <= ts` (inativo após liberação), `endsAt === null` e limites `[startsAt, endsAt]`.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npm test`
- **Mensagem de Commit sugerida:** `fix(backend): sincroniza consulta de impedimentos no repository com janela releasedAt > ts`

---

### [ ] T07 — [BACKEND] Criar `resolveSaoPauloReferenceDate` e Suportar `referenceAt` no Validador de Alocação (`#04` / `4.2` — Preparação)
- **Depende de:** T06
- **CAs atendidos:** CA-04, CA-05
- **Arquivos permitidos:**
  - `backend/src/utils/timezone.ts`
  - `backend/src/services/occupancy/occupancyAllocationValidator.ts`
  - `backend/tests/unit/timezone.spec.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/schema.prisma`
- **O que fazer:**
  1. Em `backend/src/utils/timezone.ts` (`<= 200` linhas físicas), implementar e exportar `resolveSaoPauloReferenceDate(referenceAt?: Date | string | null): Date`, retornando `new Date()` quando omitido/vazio e lançando `AppError` (`400 INVALID_REFERENCE_TIME`) quando inválido.
  2. Em `backend/src/services/occupancy/occupancyAllocationValidator.ts` (`<= 200` linhas físicas), considerar `params.referenceAt`: ignorar impedimento quando `imp.releasedAt !== null && (!params.referenceAt || imp.releasedAt <= params.referenceAt)` e repassar `params.referenceAt` opcional para `environmentRepository.findByIdForOccupancy(params.environmentId, params.referenceAt)`.
  3. Em `backend/tests/unit/timezone.spec.ts` (`<= 200` linhas físicas), adicionar testes unitários para `resolveSaoPauloReferenceDate` (ISO `-03:00`, `Date`, `undefined` e erro `400 INVALID_REFERENCE_TIME`).
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npm test`
- **Mensagem de Commit sugerida:** `feat(backend): adiciona resolveSaoPauloReferenceDate e suporte a referenceAt no allocationValidator`

---

### [ ] T08 — [BACKEND] Corrigir Escopo Diário (`4.1`) e Suportar `referenceAt` (`4.2`) em `OperationService`, `OperationController` e `techDebt.bugs.spec.ts` (`#04`)
- **Depende de:** T05, T07
- **CAs atendidos:** CA-04, CA-05
- **Arquivos permitidos:**
  - `backend/src/services/OperationService.ts`
  - `backend/src/controllers/OperationController.ts`
  - `backend/tests/integration/techDebt.bugs.spec.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/schema.prisma`
- **O que fazer:**
  1. Em `backend/src/services/OperationService.ts` (edição cirúrgica sem inflar além de ~`508–512` linhas; a decomposição pertence à Spec 008):
     - Adicionar `dayOfWeek?: number` e `referenceAt?: string` em `RegisterOperationInput`;
     - Remover integralmente o bloco `else` fallback semanal (`lines 67-73`), resolvendo `targetDayOfWeek = input.dayOfWeek ?? extractSaoPauloParts(input.startsAt ? startsAt : refDate).dayOfWeek` em `America/Sao_Paulo`;
     - Substituir `new Date()` por `const refDate = resolveSaoPauloReferenceDate(referenceAt)` em `registerOperation`, `releaseImpediment`, `revokeOperationalChange` e `listActiveOperationsAndImpediments` (cobrindo `startsAt`/`endsAt` default, `releasedAt`, `endsAt: { gte: refDate }`, `AuditHistory` `timeHHmm` e `emitOccupancyUpdated.occurredAt`) e repassar `referenceAt: refDate` para `validateEnvironmentAvailabilityForAllocation`;
     - Em `listActiveOperationsAndImpediments`, usar obrigatoriamente `where: { AND: [{ OR: [{ releasedAt: null }, { releasedAt: { gt: refDate } }] }, { OR: [{ endsAt: null }, { endsAt: { gte: refDate } }] }] }` na consulta de `prisma.impediment.findMany` (pois duas chaves `OR` irmãs causam erro `TS1117`).
  2. Em `backend/src/controllers/OperationController.ts` (`<= 200` linhas físicas), atualizar `registerOperationSchema` (`dayOfWeek?`, `referenceAt?`), ler `?at=` / `?referenceAt=` em `listActive`, e validar `referenceAt?` em `releaseImpediment` e `revokeOperation` via `schema.parse(req.body ?? {})` tratando body ausente/vazio com segurança.
  3. Em `backend/tests/integration/techDebt.bugs.spec.ts` (mantendo estritamente `<= 200` linhas físicas, removendo imports não mais usados como `occupancyEngineService` e `unifioFixtures`):
     - Atualizar `[Bug 4.1]`: (a) validar que Domingo (`2026-11-15T14:00:00.000-03:00` até `2026-11-20T23:00:00.000-03:00`) sem `scheduleId` e sem `applyOriginImpediment` retorna `400 SCHEDULE_REQUIRED`; e (b) validar transferência `725 -> 305` na Segunda-feira (`2026-11-16T19:00:00.000-03:00` até `2026-11-20T23:00:00.000-03:00`) retornando `201 Created`, **registrando cada mudança criada em `tracker.trackOperationalChange(ch.id)` e revogando todas via `PATCH /api/v1/operations/${ch.id}/revoke` antes do encerramento do caso `[Bug 4.1]`** (evitando poluição de estado que faria `[Bug 4.5]`, em `at=2026-11-16T19:30:00.000-03:00`, encontrar a Sala `305` como `OCCUPIED` em vez de `FREE` ao reativar o `Bloco 3`);
     - Atualizar `[Bug 4.2]`: registrar impedimento `BLOCKED` na Sala `713` com `referenceAt: simulatedBefore.toISOString()` (sem `startsAt`/`endsAt`, logo `startsAt = refDate - 60s`), validar `BLOCKED` em `at = simulatedBefore`, liberar com `{ revertAssociatedTransfers: false, referenceAt: simulatedBefore.toISOString() }` (`releasedAt = simulatedBefore`), validar `FREE` em `at = simulatedBefore`, e validar consistência histórica (`BLOCKED`) via HTTP consultando um instante estritamente dentro de `[startsAt, releasedAt)` — ex.: `const beforeReleaseAt = new Date(simulatedBefore.getTime() - 30_000)` (`refDate - 30s`, evitando consultar antes de `startsAt` e receber `FREE`).
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npm test`
- **Mensagem de Commit sugerida:** `fix(backend): remove fallback semanal e sincroniza OperationService/Controller com referenceAt`

---

### [ ] T09 — [BACKEND] Criar Suíte Regressiva Complementar da Spec 006 e Auditar Limite de Linhas e Build
- **Depende de:** T03, T05, T08
- **CAs atendidos:** CA-01, CA-02, CA-03, CA-04, CA-05
- **Arquivos permitidos:**
  - `backend/tests/integration/spec006.regression.spec.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/schema.prisma`, `backend/prisma/seed.ts`
- **O que fazer:**
  1. Criar `backend/tests/integration/spec006.regression.spec.ts` (`<= 200` linhas físicas, com `afterEach(() => vi.restoreAllMocks())` e `TestCleanupTracker` no `afterAll`) usando apenas entidades reais do seed (`Salas 102, 208, 210, 305, 713, 725`, `Bloco 3`, `coord.es@unifio.edu.br`, `aluno.es@unifio.edu.br`) cobrindo casos de borda complementares:
     - `P2025` (`404 RECORD_NOT_FOUND`) em `PATCH /api/v1/blocks/00000000-0000-0000-0000-000000000000/active` e `P2003` (`400 FOREIGN_KEY_VIOLATION`) em `POST /api/v1/environments` com `floorId` inexistente;
     - RBAC `403 FORBIDDEN_ADMIN_ONLY` para `STUDENT` em `PATCH /api/v1/blocks/:id/active`, asserção explícita com `vi.spyOn(socketModule, 'emitOccupancyUpdated')` ao chamar `PATCH /api/v1/blocks/${block3Id}/active` (`{ isActive: false }` -> `trigger: 'CRUD_UPDATE'`, `CA-02`), e bloqueio `409` (`RN06`) ao tentar transferir/alocar para a Sala `305` com `Bloco 3` inativo (restaurando `{ isActive: true }` em `finally` e rastreando `tracker.trackAuditEntity(block3Id)`);
     - Rejeição `409 SCHEDULE_CONFLICT` para impedimento `UNUSABLE` sem prazo (`endsAt: null`) e para choque recorrente `RN10`, mesmo após a liberação de bloqueios pontuais na criação de grade;
     - Virada de dia UTC na Terça-feira noturna (`2026-11-17T21:15:00.000-03:00` / `2026-11-18T00:15:00.000Z`) resolvendo `dayOfWeek = 2` em `OperationService`, e `GET /api/v1/operations/active?at=...` + `PATCH /api/v1/impediments/:id/release` com `revertAssociatedTransfers: true` e `referenceAt` em janela passada.
  2. Executar `cd backend; npx tsc --noEmit; npm run build; npm test` e auditar via PowerShell que todos os arquivos novos e modificados não-legados permanecem `<= 200` linhas físicas.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npm run build; npm test`
- **Mensagem de Commit sugerida:** `test(backend): adiciona suite regressiva complementar da Spec 006`


> **[CIRCUIT BREAKER - T01]:** - Causa raiz: O comando Checker `cd backend; npx tsc --noEmit; npm test` falhou com exit code 1 no `npm test` (`vitest run`). Embora `npx tsc --noEmit` tenha passado com exit code 0 e os arquivos alterados (`backend/src/middlewares/error.middleware.ts` com 94 linhas e `backend/tests/integration/techDebt.bugs.spec.ts` com 185 linhas) atendam ao escopo e ao limite de 200 linhas, o servidor PostgreSQL configurado em `backend/.env` (`localhost:5432`) está inacessível (`PrismaClientInitializationError: Can't reach database server at localhost:5432`; Docker daemon / `docker-desktop` encontra-se parado e não há serviço escutando na porta 5432). Como consequência, todas as 5 suítes de integração falharam (`auth.rbac.spec.ts`, `crud.schedules.audit.spec.ts`, `occupancy.agenda.spec.ts`, `operations.impediments.spec.ts` e `techDebt.bugs.spec.ts` no `beforeAll` na linha 30, deixando o teste `[Bug 4.6]` e os demais 4 testes da suíte ignorados/skipped), impedindo a validação em runtime do CA-01. | - Violações de 200 linhas: [] | - Arquivos proibidos tocados: [] | - Resumo do Checker: npx tsc --noEmit: exit code 0 (zero errors). npm test (vitest run): exit code 1 — Test Files: 5 failed | 6 passed (11); Tests: 10 failed | 29 passed | 7 skipped (46). Unit tests passed (29/29 across 6 files), while all 5 integration suites failed due to PrismaClientInitializationError (Can't reach database server at localhost:5432), including tests/integration/techDebt.bugs.spec.ts failing in beforeAll at line 30 (5 tests skipped). Line counts: backend/src/middlewares/error.middleware.ts = 94 lines, backend/tests/integration/techDebt.bugs.spec.ts = 185 lines.
