# TASKS 008 — Decomposição de OperationService, CrudService e ScheduleService (<= 200 Linhas) e Camada de Repositórios

- **Spec:** [SPEC.md](./SPEC.md)
- **Plano:** [PLAN.md](./PLAN.md)
- **Status Global:** EM EXECUÇÃO

---

## Fila de Execução (Loop Engineering)

### [x] T01 — [BACKEND] Criar `transaction.repository.ts`, `impediment.repository.ts` e `operation.repository.ts` (`#07`)
- **Depende de:** Nenhuma
- **CAs atendidos:** CA-01, CA-02, CA-06
- **Arquivos permitidos:**
  - `backend/src/repositories/transaction.repository.ts`
  - `backend/src/repositories/impediment.repository.ts`
  - `backend/src/repositories/operation.repository.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/**`, `backend/package.json`
- **O que fazer:**
  1. Criar `backend/src/repositories/transaction.repository.ts` (`<= 200` linhas físicas) expondo `transactionRepository` com `runInTransaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T>` delegando para `prisma.$transaction(fn)`.
  2. Criar `backend/src/repositories/impediment.repository.ts` (`<= 200` linhas físicas) expondo `ImpedimentRepository` e singleton `impedimentRepository` com suporte a `tx?: Prisma.TransactionClient`:
     - `findByIdWithEnvironment(id: string)` (`include: { environment: true }`);
     - `create(data: { environmentId: string; severity: ImpedimentSeverity; reason: string; startsAt: Date; endsAt: Date | null; createdByUserId: string }, tx?: Prisma.TransactionClient)`;
     - `release(id: string, releasedAt: Date, releasedByUserId: string, tx?: Prisma.TransactionClient)` (`include: { environment: true }`);
     - `findActive(referenceAt: Date)` mantendo exatamente o filtro `AND: [{ OR: [{ releasedAt: null }, { releasedAt: { gt: referenceAt } }] }, { OR: [{ endsAt: null }, { endsAt: { gte: referenceAt } }] }]`, `include: { environment: { include: { floor: { include: { block: true } } } }, createdBy: { select: { id: true, name: true, email: true } } }` e `orderBy: { startsAt: 'desc' }`.
  3. Criar `backend/src/repositories/operation.repository.ts` (`<= 200` linhas físicas) expondo `OperationRepository` e singleton `operationRepository` com suporte a `tx?: Prisma.TransactionClient`:
     - `findByIdWithDetails(id: string)` (mesmo `include` de `OperationService.ts:395-408`);
     - `deactivateOverlappingForSchedule(scheduleId: string, startsAt: Date, endsAt: Date, tx?: Prisma.TransactionClient)`;
     - `create(data: { scheduleId: string; type: OperationalChangeType; destinationEnvironmentId: string | null; reason: string; startsAt: Date; endsAt: Date; createdByUserId: string }, tx?: Prisma.TransactionClient)` (mesmo `include` de `OperationService.ts:221-235`);
     - `deactivateByScheduleIdsAfter(scheduleIds: string[], referenceAt: Date, tx?: Prisma.TransactionClient)`;
     - `revokeById(id: string, tx?: Prisma.TransactionClient)`;
     - `findActive(referenceAt: Date)` (mesmo `where`, `include` e `orderBy: { createdAt: 'desc' }` de `OperationService.ts:478-501`).
  4. Não envolver chamadas Prisma em `try/catch`, preservando propagação natural de `PrismaClientKnownRequestError` ao `errorHandler`.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src/repositories/transaction.repository.ts, src/repositories/impediment.repository.ts, src/repositories/operation.repository.ts -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(backend): cria repositorios de transacao, impedimentos e operacoes`

---

### [x] T02 — [BACKEND] Estender `schedule.repository.ts` e criar `infrastructure.repository.ts` e `academic.repository.ts` (`#07`, `#08`)
- **Depende de:** T01
- **CAs atendidos:** CA-01, CA-03, CA-04, CA-06
- **Arquivos permitidos:**
  - `backend/src/repositories/schedule.repository.ts`
  - `backend/src/repositories/infrastructure.repository.ts`
  - `backend/src/repositories/academic.repository.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/**`, `backend/package.json`
- **O que fazer:**
  1. Em `backend/src/repositories/schedule.repository.ts` (`<= 200` linhas físicas, mantendo `scheduleDetailedInclude`, `ScheduleWithDetails`, `findSchedulesForAgenda` e `findByIdWithDetails` intactos), adicionar:
     - `findIdsByEnvironmentId(environmentId: string, tx?: Prisma.TransactionClient): Promise<string[]>`;
     - `create(data: { lessonId: string; environmentId: string; dayOfWeek: number; startTime: string; endTime: string; validFrom: Date; validUntil: Date })` retornando `include: { environment: true, lesson: { include: { subject: true, professor: true, classGroup: true } } }`;
     - `deactivate(id: string)` (`data: { isActive: false }`).
  2. Criar `backend/src/repositories/infrastructure.repository.ts` (`<= 200` linhas físicas) expondo `InfrastructureRepository` e singleton `infrastructureRepository` com métodos de `Block` (`findAllBlocks`, `createBlock`, `updateBlockActive`), `Floor` (`findAllFloors`, `createFloor`) e `Environment` (`findEnvironmentById`, `findAllEnvironments`, `createEnvironment`, `updateEnvironmentActive`) replicando exatamente os `where`, `include` e `orderBy` de `CrudService.ts:11-209` e `OperationService.ts:95-97`.
  3. Criar `backend/src/repositories/academic.repository.ts` (`<= 200` linhas físicas) expondo `AcademicRepository` e singleton `academicRepository` com `findAcademicCatalog()`, `createProfessor`, `createSubject`, `createClassGroup` e `createLesson`, replicando exatamente os `where`, `include` e `orderBy` de `CrudService.ts:214-358`.
  4. Não capturar erros `PrismaClientKnownRequestError` nos repositórios (`P2002`, `P2003`, `P2023`, `P2025` devem subir ao `errorHandler`).
- **Checker (Validação):** `cd backend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src/repositories -Filter *.ts -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(backend): estende scheduleRepository e cria repositorios de infraestrutura e catalogo academico`

---

### [x] T03 — [BACKEND] Extrair tipos, construtor de auditoria e validador de escopo de `OperationService` (`#07`)
- **Depende de:** T01, T02
- **CAs atendidos:** CA-01, CA-02, CA-06
- **Arquivos permitidos:**
  - `backend/src/services/operations/operationTypes.ts`
  - `backend/src/services/operations/operationAuditBuilder.ts`
  - `backend/src/services/operations/operationScopeValidator.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/**`, `backend/package.json`
- **O que fazer:**
  1. Criar `backend/src/services/operations/operationTypes.ts` (`<= 200` linhas físicas) exportando `RegisterOperationInput` e o tipo interno `PreparedOperationContext` (`reason`, `refDate`, `startsAt`, `endsAt`, `originEnvironment`, `destinationEnvironment`, `validSchedules`).
  2. Criar `backend/src/services/operations/operationAuditBuilder.ts` (`<= 200` linhas físicas) isolando funções puras que geram `CreateAuditLogInput` para `IMPEDIMENT_CREATED`, `ROOM_TRANSFER_REGISTERED` / `LESSON_CANCELLATION_REGISTERED`, `IMPEDIMENT_RELEASED` e `OPERATIONAL_CHANGE_REVOKED`, mantendo exatamente os mesmos textos (`spFormatted.timeHHmm`, tags `[Impedido]`, `[Inutilizável]`, `[Transferência]`, `[Cancelamento]`, `[Liberado]`, `[Revogação]`) e `metadata`.
  3. Criar `backend/src/services/operations/operationScopeValidator.ts` (`<= 200` linhas físicas) executando validação de `reason` (`INVALID_REASON`), janela `[startsAt, endsAt]` (`INVALID_TIME_WINDOW`), resolução estrita de `targetDayOfWeek` em `America/Sao_Paulo` (`extractSaoPauloParts`), busca via `scheduleRepository`, busca de `originEnvironment` via `infrastructureRepository.findEnvironmentById`, e validação da sala destino via `occupancyEngineService.validateEnvironmentAvailabilityForAllocation` (`DESTINATION_REQUIRED`, `SAME_ENVIRONMENT`, `DESTINATION_CONFLICT`).
  4. Garantir **zero** importação ou referência textual a `config/prisma` ou `prisma.` nos três arquivos, inclusive em comentários/JSDoc.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Get-ChildItem -Path src/services/operations/operationTypes.ts, src/services/operations/operationAuditBuilder.ts, src/services/operations/operationScopeValidator.ts -File | Select-String -CaseSensitive -Pattern "config/prisma|\bprisma\.") { throw "Prisma acoplado em services/operations" }; Get-ChildItem -Path src/services/operations/operationTypes.ts, src/services/operations/operationAuditBuilder.ts, src/services/operations/operationScopeValidator.ts -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(backend): extrai tipos, builder de auditoria e validador de escopo de OperationService`

---

### [x] T04 — [BACKEND] Extrair `operationRegistrationService.ts`, `operationLifecycleService.ts` e `operations/index.ts` (`#07`)
- **Depende de:** T01, T02, T03
- **CAs atendidos:** CA-01, CA-02, CA-06
- **Arquivos permitidos:**
  - `backend/src/services/operations/operationRegistrationService.ts`
  - `backend/src/services/operations/operationLifecycleService.ts`
  - `backend/src/services/operations/index.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/**`, `backend/package.json`
- **O que fazer:**
  1. Criar `backend/src/services/operations/operationRegistrationService.ts` (`<= 200` linhas físicas) executando `prepareOperationScope(input)` -> `transactionRepository.runInTransaction(async (tx) => ...)` usando `impedimentRepository.create`, `operationRepository.deactivateOverlappingForSchedule`, `operationRepository.create` e `auditRepository.create(..., tx)` -> e emitindo `emitOccupancyUpdated` **após o commit** da transação.
  2. Criar `backend/src/services/operations/operationLifecycleService.ts` (`<= 200` linhas físicas) implementando `releaseImpediment`, `revokeOperationalChange` e `listActiveOperationsAndImpediments` via `impedimentRepository`, `operationRepository`, `scheduleRepository`, `auditRepository`, `transactionRepository.runInTransaction` e `emitOccupancyUpdated` pós-commit.
  3. Criar `backend/src/services/operations/index.ts` (`<= 200` linhas físicas) reexportando os tipos e submódulos de `operations/`.
  4. Garantir **zero** importação ou referência textual a `config/prisma` ou `prisma.` mesmo em comentários/JSDoc (caso adapte o JSDoc de `OperationService.ts:30`, citar `transactionRepository.runInTransaction` em vez de `prisma.$transaction()`).
- **Checker (Validação):** `cd backend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Get-ChildItem -Path src/services/operations -Filter *.ts -Recurse -File | Select-String -CaseSensitive -Pattern "config/prisma|\bprisma\.") { throw "Prisma acoplado em services/operations" }; Get-ChildItem -Path src/services/operations -Filter *.ts -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(backend): extrai registro e ciclo de vida operacional usando repositorios`

---

### [x] T05 — [BACKEND] Converter `OperationService.ts` em Facade enxuta (`<= 200` linhas) e validar operações (`#07`)
- **Depende de:** T04
- **CAs atendidos:** CA-01, CA-02, CA-06
- **Arquivos permitidos:**
  - `backend/src/services/OperationService.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/**`, `backend/package.json`
- **O que fazer:**
  1. Refatorar `backend/src/services/OperationService.ts` para uma *Facade* enxuta (`<= 200` linhas físicas, alvo `~65` linhas), removendo **qualquer** import, chamada ou referência textual a `config/prisma` ou `prisma.` **inclusive em comentários/JSDoc** (reescrever obrigatoriamente o JSDoc da linha `30` `* Executa em prisma.$transaction() atômico...` para citar `transactionRepository.runInTransaction`).
  2. Reexportar `RegisterOperationInput` e preservar a classe `OperationService`, o singleton `operationService` e exatamente as assinaturas de `registerOperation`, `releaseImpediment`, `revokeOperationalChange` e `listActiveOperationsAndImpediments` delegando para `./operations`.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npx vitest run tests/integration/operations.impediments.spec.ts tests/integration/techDebt.bugs.spec.ts tests/integration/spec006.regression.spec.ts; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Get-ChildItem -Path src/services/OperationService.ts, src/services/operations -Filter *.ts -Recurse -File | Select-String -CaseSensitive -Pattern "config/prisma|\bprisma\.") { throw "Prisma acoplado em OperationService/operations" }; Get-ChildItem -Path src/services/OperationService.ts, src/services/operations -Filter *.ts -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(backend): converte OperationService em facade enxuta delegando para repositorios`

---

### [ ] T06 — [BACKEND] Extrair `infrastructureCrudService.ts`, `academicCrudService.ts` e `crud/index.ts` (`#08`)
- **Depende de:** T02
- **CAs atendidos:** CA-01, CA-03, CA-06
- **Arquivos permitidos:**
  - `backend/src/services/crud/infrastructureCrudService.ts`
  - `backend/src/services/crud/academicCrudService.ts`
  - `backend/src/services/crud/index.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/**`, `backend/package.json`
- **O que fazer:**
  1. Criar `backend/src/services/crud/infrastructureCrudService.ts` (`<= 200` linhas físicas) delegando persistência de `Block`, `Floor` e `Environment` para `infrastructureRepository`, validando código de 3 dígitos (`D10`/`D11`, `400 INVALID_ENVIRONMENT_CODE`), gravando `auditRepository.create` e emitindo `emitOccupancyUpdated` em `toggleBlockActive`, `createEnvironment` e `toggleEnvironmentActive` (preservando fallback `{ x: 1, y: 1, width: 1, height: 1 }` para Spec 011).
  2. Criar `backend/src/services/crud/academicCrudService.ts` (`<= 200` linhas físicas) delegando `listAcademicCatalog`, `createProfessor`, `createSubject`, `createClassGroup` e `createLesson` para `academicRepository` + `auditRepository.create` com normalização idêntica (`trim`, `toUpperCase`).
  3. Criar `backend/src/services/crud/index.ts` (`<= 200` linhas físicas) reexportando ambos os submódulos.
  4. Garantir **zero** importação ou referência textual a `config/prisma` ou `prisma.` em código, comentários ou JSDoc (o tipo `Prisma.InputJsonValue` de `@prisma/client` pode ser mantido normalmente no contrato de `createEnvironment`, pois a auditoria estática usa `-CaseSensitive`).
- **Checker (Validação):** `cd backend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Get-ChildItem -Path src/services/crud -Filter *.ts -Recurse -File | Select-String -CaseSensitive -Pattern "config/prisma|\bprisma\.") { throw "Prisma acoplado em services/crud" }; Get-ChildItem -Path src/services/crud -Filter *.ts -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(backend): extrai submodulos de infraestrutura e catalogo academico de CrudService`

---

### [ ] T07 — [BACKEND] Converter `CrudService.ts` em Facade enxuta (`<= 200` linhas) e validar CRUDs (`#08`)
- **Depende de:** T06
- **CAs atendidos:** CA-01, CA-03, CA-06
- **Arquivos permitidos:**
  - `backend/src/services/CrudService.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/**`, `backend/package.json`
- **O que fazer:**
  1. Refatorar `backend/src/services/CrudService.ts` para uma *Facade* enxuta (`<= 200` linhas físicas, alvo `~90` linhas), removendo qualquer import, chamada ou referência textual a `config/prisma` ou `prisma.` **inclusive em comentários/JSDoc** (mantendo apenas o tipo `Prisma.InputJsonValue` de `@prisma/client` em `createEnvironment` para preservação de assinatura).
  2. Preservar a classe `CrudService`, o singleton `crudService` e todos os 13 métodos públicos (`listBlocks`, `createBlock`, `toggleBlockActive`, `listFloors`, `createFloor`, `listEnvironments`, `createEnvironment`, `toggleEnvironmentActive`, `listAcademicCatalog`, `createProfessor`, `createSubject`, `createClassGroup`, `createLesson`) delegando para `./crud`.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npx vitest run tests/integration/crud.schedules.audit.spec.ts tests/integration/techDebt.bugs.spec.ts tests/integration/spec006.regression.spec.ts; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Get-ChildItem -Path src/services/CrudService.ts, src/services/crud -Filter *.ts -Recurse -File | Select-String -CaseSensitive -Pattern "config/prisma|\bprisma\.") { throw "Prisma acoplado em CrudService/crud" }; Get-ChildItem -Path src/services/CrudService.ts, src/services/crud -Filter *.ts -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(backend): converte CrudService em facade enxuta usando repositorios`

---

### [ ] T08 — [BACKEND] Extrair `scheduleAgendaPresentation.ts`, `scheduleAgendaService.ts` e `scheduleManagementService.ts` (`#08`)
- **Depende de:** T02
- **CAs atendidos:** CA-01, CA-04, CA-06
- **Arquivos permitidos:**
  - `backend/src/services/schedules/scheduleAgendaPresentation.ts`
  - `backend/src/services/schedules/scheduleAgendaService.ts`
  - `backend/src/services/schedules/scheduleManagementService.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/**`, `backend/package.json`
- **O que fazer:**
  1. Criar `backend/src/services/schedules/scheduleAgendaPresentation.ts` (`<= 200` linhas físicas) isolando `DAY_LABELS`, o tipo `AgendaAlertDTO` e as funções puras de formatação de avisos da agenda (`buildTransferredAgendaAlert`, `buildCancelledAgendaAlert`, `buildAgendaChangeDetails`) preservando textos idênticos.
  2. Criar `backend/src/services/schedules/scheduleAgendaService.ts` (`<= 200` linhas físicas) exportando `AgendaFilterParams` e `getScheduleAgenda(params)`, usando `extractSaoPauloParts` (`America/Sao_Paulo`), fallback de fim de semana (`0`/`6` -> `1`), `scheduleRepository.findSchedulesForAgenda` e `scheduleAgendaPresentation.ts`.
  3. Criar `backend/src/services/schedules/scheduleManagementService.ts` (`<= 200` linhas físicas) implementando `createOfficialSchedule` (`INVALID_SCHEDULE_TIME`, `INVALID_SCHEDULE_VALIDITY`, `allocationMode: 'OFFICIAL_SCHEDULE'`, `SCHEDULE_CONFLICT`, defaults `2026-01-01`/`2026-12-31` preservados para Spec 011, `scheduleRepository.create`) e `deactivateOfficialSchedule` (`scheduleRepository.findByIdWithDetails`, `404 SCHEDULE_NOT_FOUND`, `scheduleRepository.deactivate`), gravando `auditRepository.create` e emitindo `emitOccupancyUpdated`.
  4. Garantir **zero** importação ou referência textual a `config/prisma` ou `prisma.` em código, comentários ou JSDoc nos três submódulos.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Get-ChildItem -Path src/services/schedules -Filter *.ts -Recurse -File | Select-String -CaseSensitive -Pattern "config/prisma|\bprisma\.") { throw "Prisma acoplado em services/schedules" }; Get-ChildItem -Path src/services/schedules -Filter *.ts -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(backend): extrai presenter de agenda e submodulos de consulta/gestao de ScheduleService`

---

### [ ] T09 — [BACKEND] Criar `schedules/index.ts` e converter `ScheduleService.ts` em Facade enxuta (`<= 200` linhas) (`#08`)
- **Depende de:** T05, T07, T08
- **CAs atendidos:** CA-01, CA-04, CA-06
- **Arquivos permitidos:**
  - `backend/src/services/schedules/index.ts`
  - `backend/src/services/ScheduleService.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/**`, `backend/package.json`
- **O que fazer:**
  1. Criar `backend/src/services/schedules/index.ts` (`<= 200` linhas físicas) reexportando `AgendaFilterParams`, `getScheduleAgenda`, `createOfficialSchedule`, `deactivateOfficialSchedule` e `scheduleAgendaPresentation`.
  2. Refatorar `backend/src/services/ScheduleService.ts` para uma *Facade* enxuta (`<= 200` linhas físicas, alvo `~55` linhas) sem qualquer import, chamada ou referência textual a `config/prisma` ou `prisma.` **inclusive em comentários/JSDoc**, mantendo `AgendaFilterParams`, `ScheduleService`, `scheduleService` e os 3 métodos (`getAgenda`, `createSchedule`, `deactivateSchedule`).
- **Checker (Validação):** `cd backend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npx vitest run tests/integration/occupancy.agenda.spec.ts tests/integration/crud.schedules.audit.spec.ts tests/integration/spec006.regression.spec.ts; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Get-ChildItem -Path src/services -Filter *.ts -Recurse -File | Select-String -CaseSensitive -Pattern "config/prisma|\bprisma\.") { throw "Prisma acoplado em services" }; Get-ChildItem -Path src/services -Filter *.ts -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(backend): converte ScheduleService em facade enxuta delegando para repositorios`

---

### [ ] T10 — [BACKEND] Criar suítes unitárias isoladas com mocks de repositórios e auditar linhas/build/testes (`#07`, `#08`)
- **Depende de:** T05, T07, T09
- **CAs atendidos:** CA-01, CA-02, CA-03, CA-04, CA-05, CA-06
- **Arquivos permitidos:**
  - `backend/tests/unit/operationModules.spec.ts`
  - `backend/tests/unit/crudAndScheduleModules.spec.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/src/**`, `backend/prisma/**`, `backend/package.json`
- **O que fazer:**
  1. Criar `backend/tests/unit/operationModules.spec.ts` (`<= 200` linhas físicas) testando isoladamente `operationScopeValidator`, `operationRegistrationService`, `operationLifecycleService` e `operationAuditBuilder` usando apenas `vi.spyOn` em `transactionRepository`, `impedimentRepository`, `operationRepository`, `scheduleRepository`, `infrastructureRepository`, `auditRepository`, `occupancyEngineService` e `socketModule.emitOccupancyUpdated`, com fixtures reais UNIFIO (Salas `208`, `210`, `725`, `305`, `102`, `6º Termo A`, `6º Termo B`, fuso `America/Sao_Paulo` incluindo `2026-11-17T21:15:00.000-03:00` e não emissão de socket quando a transação falha).
  2. Criar `backend/tests/unit/crudAndScheduleModules.spec.ts` (`<= 200` linhas físicas) testando isoladamente `infrastructureCrudService`, `academicCrudService`, `scheduleAgendaService` e `scheduleManagementService` via mocks de `infrastructureRepository`, `academicRepository`, `scheduleRepository`, `auditRepository`, `occupancyEngineService` e `socketModule.emitOccupancyUpdated` (D10/D11 3 dígitos, normalização acadêmica, agenda `TRANSFERRED`/`CANCELLED` com deduplicação de alertas, fallback de Domingo para Segunda-feira `1`, `INVALID_SCHEDULE_TIME`, `INVALID_SCHEDULE_VALIDITY`, `OFFICIAL_SCHEDULE` e `SCHEDULE_NOT_FOUND`).
  3. Executar auditoria PowerShell confirmando **zero** ocorrências de `config/prisma` ou `prisma.` em `backend/src/services/**/*.ts`, contagem `(Get-Content ...).Count -le 200` em todos os arquivos criados/modificados, `npx tsc --noEmit`, `npm run build` e `npm test` com guardas `$LASTEXITCODE`.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Get-ChildItem -Path src/services -Filter *.ts -Recurse -File | Select-String -CaseSensitive -Pattern "config/prisma|\bprisma\.") { throw "Prisma acoplado em services" }; Get-ChildItem -Path src/services, src/repositories, tests/unit -Filter *.ts -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `test(backend): adiciona testes unitarios isolados com mocks de repositorios e valida Spec 008`
