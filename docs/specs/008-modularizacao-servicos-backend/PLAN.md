# PLAN 008 — Decomposição de OperationService, CrudService e ScheduleService (<= 200 Linhas) e Camada de Repositórios

- **Spec de Referência:** [SPEC.md](./SPEC.md)
- **Status:** AGUARDANDO REVISÃO
- **Porte da Mudança:** MÉDIO/GRANDE (`[BACKEND]` — 24 arquivos: 6 em `backend/src/repositories/`, 16 em `backend/src/services/`, 2 novas suítes unitárias em `backend/tests/unit/`; zero alterações em `frontend/**`, `controllers/**`, `schema.prisma`, `seed.ts` ou `package.json`)

---

## 1. Diagnóstico da Área Afetada (Verificado no Código)

1. **`backend/src/services/OperationService.ts` (`512` físicas / `457` não-vazias — `#07` / `1.#2`):**
   - **Linhas 14–26:** Exporta `RegisterOperationInput`.
   - **Linhas 35–149 (`registerOperation` — parte de validação e escopo):** Valida `reason`, resolve `refDate = resolveSaoPauloReferenceDate(input.referenceAt)`, janela `[startsAt, endsAt]` (default `-60s` / `+7 dias`), resolve `targetScheduleIds` por `scheduleId` ou `originEnvironmentId` + `dayOfWeek` (`extractSaoPauloParts` em `America/Sao_Paulo`), busca detalhes via `scheduleRepository.findByIdWithDetails`, consulta **diretamente** `prisma.environment.findUnique` (`lines 95-97`), e valida sala destino via `occupancyEngineService.validateEnvironmentAvailabilityForAllocation` (`lines 124-133`).
   - **Linhas 153–294 (`registerOperation` — transação e eventos):** Abre `prisma.$transaction(async (tx) => ...)` chamando diretamente `tx.impediment.create`, `tx.operationalChange.updateMany`, `tx.operationalChange.create`, além de `auditRepository.create(..., tx)` com montagem inline das descrições e metadados (`lines 170-188, 241-272`). Ao final, dispara `emitOccupancyUpdated` (`lines 280-292`).
   - **Linhas 300–382 (`releaseImpediment`):** Consulta `prisma.impediment.findUnique` (`line 307`), valida `404 IMPEDIMENT_NOT_FOUND` / `400 ALREADY_RELEASED`, executa `prisma.$transaction` com `tx.impediment.update`, `tx.schedule.findMany` + `tx.operationalChange.updateMany` (quando `revertAssociatedTransfers = true`), `auditRepository.create(..., tx)`, e dispara `emitOccupancyUpdated` (`lines 372-379`).
   - **Linhas 387–449 (`revokeOperationalChange`):** Consulta `prisma.operationalChange.findUnique` (`line 393`), valida `404 CHANGE_NOT_FOUND`, executa `prisma.$transaction` com `tx.operationalChange.update` + `auditRepository.create(..., tx)`, e dispara `emitOccupancyUpdated` (`lines 442-446`).
   - **Linhas 454–508 (`listActiveOperationsAndImpediments`):** Consulta em paralelo `prisma.impediment.findMany` (com `AND: [{ OR: releasedAt }, { OR: endsAt }]`) e `prisma.operationalChange.findMany` (`lines 458-501`).

2. **`backend/src/services/CrudService.ts` (`362` físicas / `324` não-vazias — `#08` / `1.#5`):**
   - **Linhas 11–209 (Infraestrutura Física):** `listBlocks`, `createBlock`, `toggleBlockActive`, `listFloors`, `createFloor`, `listEnvironments`, `createEnvironment` (validação `D10`/`D11` `/^\d{3}$/` + fallback `{ x: 1, y: 1, width: 1, height: 1 }` na linha `162`), `toggleEnvironmentActive` — todos chamando diretamente `prisma.block.*`, `prisma.floor.*` e `prisma.environment.*`, gravando `auditRepository.create` e emitindo `emitOccupancyUpdated` nos mutadores de ambiente/bloco.
   - **Linhas 214–358 (Catálogo Acadêmico):** `listAcademicCatalog` (5 queries paralelas em `course`, `professor`, `subject`, `classGroup`, `lesson`), `createProfessor`, `createSubject`, `createClassGroup`, `createLesson` — todos acessando `prisma.*` diretamente e gravando `auditRepository.create`.

3. **`backend/src/services/ScheduleService.ts` (`350` físicas / `318` não-vazias — `#08` / `1.#6` + `1.1`):**
   - **Linhas 10–206 (`AgendaFilterParams`, `DAY_LABELS` e `getAgenda`):** Extrai `extractSaoPauloParts(params.at)`, aplica fallback de fim de semana (`0` / `6` -> `1`), consulta `scheduleRepository.findSchedulesForAgenda`, e ao longo de **130 linhas** monta o Read Model `AgendaItemDTO` junto com textos de UI (`! Aviso: ...`) e deduplicação em `activeAlertsMap` (`lines 56-192`).
   - **Linhas 211–346 (`createSchedule` e `deactivateSchedule`):** Valida `startTime < endTime`, `validFrom < validUntil` (com defaults `2026-01-01`..`2026-12-31` nas linhas `231-236`), delega conflitos para `occupancyEngineService.validateEnvironmentAvailabilityForAllocation({ ..., allocationMode: 'OFFICIAL_SCHEDULE' })`, mas acessa diretamente `prisma.schedule.create` (`line 268`), `prisma.schedule.findUnique` (`line 313`) e `prisma.schedule.update` (`line 325`).

4. **Consumidores e Repositórios Verificados (`Select-String` global em `backend/src/` e `backend/tests/`):**
   - **Únicos importadores dos 3 serviços:** `OperationController.ts:4`, `CrudController.ts:4` e `ScheduleController.ts:3`. Nenhum outro serviço ou teste importa diretamente esses 3 arquivos.
   - **Repositórios existentes:** `audit.repository.ts` (`74` linhas, já aceita `tx?: Prisma.TransactionClient`), `environment.repository.ts` (`142` linhas, focado nas queries com includes do motor de ocupação), `schedule.repository.ts` (`109` linhas, possui `scheduleDetailedInclude`, `findSchedulesForAgenda` e `findByIdWithDetails`), `user.repository.ts` (`24` linhas).
   - **Ocorrências de `prisma` fora de `config/` e `repositories/`:** Apenas `OperationService.ts`, `CrudService.ts`, `ScheduleService.ts` (chamadas `prisma.*`), `error.middleware.ts:75` (`instanceof Prisma.PrismaClientKnownRequestError`) e tipos `@prisma/client` em `occupancy/*` e `occupancy.types.ts`.

5. **Colisão com `TECH_DEBT.md`:**
   - Todos os bugs em runtime da Seção 4 (`4.1`–`4.6`) já foram resolvidos na **Spec 006** (`57/57` testes verdes nesta sessão).
   - Os valores padrão temporários da Seção `3.1`/`3.4` (`7 dias` em `OperationService.ts:47`, `2026` em `ScheduleService.ts:233-236` e `{ x: 1, y: 1, width: 1, height: 1 }` em `CrudService.ts:162`) pertencem à **Spec 011** (`#17` e `#18`) e devem ser preservados integralmente durante a refatoração estrutural.

---

## 2. Abordagem Escolhida e Alternativas

Aplicaremos o padrão **Repository Pattern + Facade + Cohesive Domain/Application Submodules** (espelhando o padrão já validado da Spec 002 em `backend/src/services/occupancy/`):
1. **Camada de Repositórios Sem Vazamento (`backend/src/repositories/`):**
   - Encapsular `prisma.$transaction` em `transaction.repository.ts` (`runInTransaction`), mantendo a convenção `tx?: Prisma.TransactionClient` de `audit.repository.ts` em `impediment.repository.ts`, `operation.repository.ts` e `schedule.repository.ts`.
   - Separar repositórios de infraestrutura CRUD (`infrastructure.repository.ts`) e catálogo acadêmico (`academic.repository.ts`) para evitar inchar `environment.repository.ts` (`142` linhas atuais) perto do teto de 200 linhas.
   - **Invariante de Erro:** Nenhum repositório captura erros `PrismaClientKnownRequestError` com `try/catch`; exceções como `P2002`, `P2003`, `P2023` e `P2025` continuam propagando diretamente para `errorHandler`.
2. **Submódulos Especializados (`<= 145` linhas físicas cada):**
   - `services/operations/`: separar tipos (`operationTypes.ts`), construção de descrições/metadados de auditoria (`operationAuditBuilder.ts`), resolução de escopo diário + conflitos (`operationScopeValidator.ts`), execução transacional de registro (`operationRegistrationService.ts`) e ciclo de vida/consultas (`operationLifecycleService.ts`).
   - `services/crud/`: separar `infrastructureCrudService.ts` e `academicCrudService.ts`.
   - `services/schedules/`: isolar a formatação de alertas/textos da agenda (`scheduleAgendaPresentation.ts`) da construção do Read Model (`scheduleAgendaService.ts`) e dos comandos de criação/desativação (`scheduleManagementService.ts`).
3. **Facades 100% Retrocompatíveis:**
   - `OperationService.ts`, `CrudService.ts` e `ScheduleService.ts` tornam-se *Facades* (`~55–90` linhas) preservando classes, singletons (`operationService`, `crudService`, `scheduleService`), assinaturas públicas e tipos exportados (`RegisterOperationInput`, `AgendaFilterParams`), sem exigir qualquer alteração em `controllers/**`, `routes/**` ou `frontend/**`.
   - Eventos `emitOccupancyUpdated` permanecem estritamente **pós-commit** (fora de `runInTransaction`).

---

## 3. Mapa de Arquivos Afetados

| Caminho | Camada | Linhas Atuais -> Estimadas | Ação | O que muda e por quê |
| :--- | :--- | :---: | :---: | :--- |
| `backend/src/repositories/transaction.repository.ts` | Backend (Repo) | `0 -> ~15` | Criar | Exporta `runInTransaction(fn)` encapsulando `prisma.$transaction`. |
| `backend/src/repositories/impediment.repository.ts` | Backend (Repo) | `0 -> ~90` | Criar | Encapsula `findByIdWithEnvironment`, `create(data, tx?)`, `release(id, refDate, userId, tx?)` e `findActive(refDate)`. |
| `backend/src/repositories/operation.repository.ts` | Backend (Repo) | `0 -> ~130` | Criar | Encapsula `findByIdWithDetails`, `deactivateOverlappingForSchedule`, `create(data, tx?)`, `deactivateByScheduleIdsAfter`, `revokeById` e `findActive`. |
| `backend/src/repositories/schedule.repository.ts` | Backend (Repo) | `109 -> ~150` | Modificar | Adiciona `findIdsByEnvironmentId(envId, tx?)`, `create(data)` e `deactivate(id)` preservando métodos existentes. |
| `backend/src/repositories/infrastructure.repository.ts` | Backend (Repo) | `0 -> ~135` | Criar | Encapsula queries/mutações CRUD de `Block`, `Floor` e `Environment` (`findEnvironmentById`, `findAllEnvironments`, `createEnvironment`, `updateEnvironmentActive`, `findAllBlocks`, `createBlock`, `updateBlockActive`, `findAllFloors`, `createFloor`). |
| `backend/src/repositories/academic.repository.ts` | Backend (Repo) | `0 -> ~130` | Criar | Encapsula `findAcademicCatalog()`, `createProfessor`, `createSubject`, `createClassGroup` e `createLesson`. |
| `backend/src/services/operations/operationTypes.ts` | Backend (Service) | `0 -> ~35` | Criar | Define `RegisterOperationInput` e contratos internos de contexto validado (`ValidatedOperationContext`). |
| `backend/src/services/operations/operationAuditBuilder.ts` | Backend (Service) | `0 -> ~95` | Criar | Isola geração de payloads `CreateAuditLogInput` para impedimento criado/liberado e transferência/cancelamento registrado/revogado. |
| `backend/src/services/operations/operationScopeValidator.ts` | Backend (Service) | `0 -> ~135` | Criar | Valida `reason`, janela temporal, escopo por `dayOfWeek` em `America/Sao_Paulo`, busca `originEnvironment` e valida sala destino via `occupancyEngineService`. |
| `backend/src/services/operations/operationRegistrationService.ts` | Backend (Service) | `0 -> ~135` | Criar | Orquestra `registerOperation`: chama `operationScopeValidator`, executa `runInTransaction` com repositórios + `auditRepository` e emite `emitOccupancyUpdated` pós-commit. |
| `backend/src/services/operations/operationLifecycleService.ts` | Backend (Service) | `0 -> ~130` | Criar | Implementa `releaseImpediment`, `revokeOperationalChange` e `listActiveOperationsAndImpediments` via repositórios e `runInTransaction`. |
| `backend/src/services/operations/index.ts` | Backend (Service) | `0 -> ~20` | Criar | Barrel export dos submódulos de `operations/`. |
| `backend/src/services/OperationService.ts` | Backend (Facade) | `512 -> ~65` | Modificar | Converte em Facade enxuta delegando os 4 métodos para `services/operations/` mantendo `RegisterOperationInput` e `operationService`. |
| `backend/src/services/crud/infrastructureCrudService.ts` | Backend (Service) | `0 -> ~145` | Criar | Isola regras de `Block`, `Floor` e `Environment` (regex 3 dígitos `D10`/`D11`, auditoria e `emitOccupancyUpdated`) usando `infrastructureRepository`. |
| `backend/src/services/crud/academicCrudService.ts` | Backend (Service) | `0 -> ~125` | Criar | Isola catálogo acadêmico e cadastros de `Professor`, `Subject`, `ClassGroup` e `Lesson` usando `academicRepository` + `auditRepository`. |
| `backend/src/services/crud/index.ts` | Backend (Service) | `0 -> ~10` | Criar | Barrel export dos submódulos de `crud/`. |
| `backend/src/services/CrudService.ts` | Backend (Facade) | `362 -> ~90` | Modificar | Converte em Facade enxuta mantendo os 13 métodos delegados para `services/crud/` e o singleton `crudService`. |
| `backend/src/services/schedules/scheduleAgendaPresentation.ts` | Backend (Presenter) | `0 -> ~80` | Criar | Isola `DAY_LABELS`, construção de alertas deduplicados (`buildTransferredAgendaAlert`, `buildCancelledAgendaAlert`) e `buildAgendaChangeDetails`. |
| `backend/src/services/schedules/scheduleAgendaService.ts` | Backend (Query) | `0 -> ~115` | Criar | Define `AgendaFilterParams` e `getScheduleAgenda(params)` em `America/Sao_Paulo` via `scheduleRepository.findSchedulesForAgenda`. |
| `backend/src/services/schedules/scheduleManagementService.ts` | Backend (Command) | `0 -> ~125` | Criar | Implementa `createOfficialSchedule` (`OFFICIAL_SCHEDULE`) e `deactivateOfficialSchedule` (`RN09`) via `scheduleRepository` + `auditRepository` + `emitOccupancyUpdated`. |
| `backend/src/services/schedules/index.ts` | Backend (Service) | `0 -> ~15` | Criar | Barrel export dos submódulos de `schedules/`. |
| `backend/src/services/ScheduleService.ts` | Backend (Facade) | `350 -> ~55` | Modificar | Converte em Facade enxuta delegando para `services/schedules/` mantendo `AgendaFilterParams` e `scheduleService`. |
| `backend/tests/unit/operationModules.spec.ts` | Backend (Tests) | `0 -> ~180` | Criar | Testes unitários isolados de `operationScopeValidator`, `operationRegistrationService`, `operationLifecycleService` e `operationAuditBuilder` com mocks de repositórios e fixtures UNIFIO. |
| `backend/tests/unit/crudAndScheduleModules.spec.ts` | Backend (Tests) | `0 -> ~180` | Criar | Testes unitários isolados de `infrastructureCrudService`, `academicCrudService`, `scheduleAgendaService` e `scheduleManagementService` com mocks de repositórios e fixtures UNIFIO. |

---

## 4. Impacto em Schema, Contratos, Dependências e Infra
- **Prisma (`schema.prisma` / `seed.ts`):** Zero alterações (nenhum `prisma db push` necessário).
- **API `/api/v1/*` & Socket.IO (`occupancy:updated`):** Zero alteração em rotas, códigos de status HTTP (`200`, `201`, `400`, `404`, `409`), payloads JSON ou payloads do evento `occupancy:updated`. Retrocompatibilidade de 100% com o frontend (`360x800` e `1366x768`).
- **Novas Dependências (`AGENTS.md` Regra 4):** Nenhuma.
- **Deploy (`Dockerfile`, `docker-compose.yml`, `nginx.conf`):** Sem alterações (`tsc` compila automaticamente todos os submódulos em `backend/src/**/*.ts`).

---

## 5. Estratégia de Verificação (Por Critério de Aceitação)

| CA | Tipo de Verificação | Comando / Roteiro Exato | O que será validado |
| :--- | :--- | :--- | :--- |
| CA-01 | Busca Estática + Typecheck | `cd backend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Get-ChildItem -Path src/services -Filter *.ts -Recurse -File \| Select-String -CaseSensitive -Pattern "config/prisma\|\bprisma\.") { throw "Prisma acoplado em services" }` | Zero ocorrências de `config/prisma` ou `prisma.*` (inclusive em comentários/JSDoc) dentro de `backend/src/services/**` (usando `-CaseSensitive` para preservar o tipo `Prisma.InputJsonValue` de `@prisma/client`); compilação TS estrita limpa com exit code `0`. |
| CA-02 | Integração REST + Socket Spy | `cd backend; npx vitest run tests/integration/operations.impediments.spec.ts tests/integration/techDebt.bugs.spec.ts tests/integration/spec006.regression.spec.ts` | Paridade total de `registerOperation`, `releaseImpediment`, `revokeOperationalChange` e `listActiveOperationsAndImpediments` em `America/Sao_Paulo`. |
| CA-03 | Integração REST + Erros Prisma | `cd backend; npx vitest run tests/integration/crud.schedules.audit.spec.ts tests/integration/techDebt.bugs.spec.ts tests/integration/spec006.regression.spec.ts` | Paridade de CRUD estrutural/acadêmico, `D10`/`D11`, `RN06` em blocos/salas e mapeamento `P2002`/`P2003`/`P2025`. |
| CA-04 | Integração REST (Agenda e Grade) | `cd backend; npx vitest run tests/integration/occupancy.agenda.spec.ts tests/integration/crud.schedules.audit.spec.ts tests/integration/spec006.regression.spec.ts` | Agenda `NORMAL`/`TRANSFERRED`/`CANCELLED`, fallback fim de semana, criação sob bloqueio pontual (`OFFICIAL_SCHEDULE`) e desativação lógica. |
| CA-05 | Unitário (Mocks de Repositório) | `cd backend; npx vitest run tests/unit/operationModules.spec.ts tests/unit/crudAndScheduleModules.spec.ts` | Execução isolada sem banco de dados dos submódulos de `operations/`, `crud/` e `schedules/` com fixtures reais UNIFIO. |
| CA-06 | Auditoria de Linhas + Build + Suíte Completa | `cd backend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src/services, src/repositories, tests/unit -Filter *.ts -Recurse -File \| ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }` | Todos os arquivos de `backend/src/services/**`, `backend/src/repositories/**` e `backend/tests/unit/**` com `<= 200` linhas físicas, guardas `$LASTEXITCODE` explícitas após cada comando nativo e 100% da suíte verde. |

---

## 6. Riscos e Plano de Rollback

| Risco | Probabilidade | Impacto | Mitigação |
| :--- | :---: | :---: | :--- |
| Quebra de atomicidade ou emissão de `occupancy:updated` antes do commit da transação | Baixa | Alto | Manter `emitOccupancyUpdated` estritamente fora e após `await runInTransaction(...)` em `operationRegistrationService.ts` e `operationLifecycleService.ts`, validando via spy e falha simulada em `operationModules.spec.ts`. |
| Captura acidental de `PrismaClientKnownRequestError` no repositório impedindo `errorHandler` | Baixa | Alto | Repositórios não devem envolver chamadas Prisma em `try/catch`; manter `crud.schedules.audit.spec.ts`, `techDebt.bugs.spec.ts` e `spec006.regression.spec.ts` no checker de `T07`. |
| Algum arquivo novo ultrapassar o teto de 200 linhas físicas ou reter referência a `prisma.` em JSDoc | Baixa | Médio | Estimativa máxima projetada é `~150` linhas para repositórios e `~145` para submódulos; auditar `(Get-Content ...).Count <= 200` e `Select-String -CaseSensitive -Pattern "config/prisma\|\bprisma\."` em cada etapa (`T01`–`T09`) enquanto `backend/src/**` ainda é editável, além de reescrever o JSDoc de `OperationService.ts:30` para citar `transactionRepository.runInTransaction`. |
| Alteração involuntária de campos no payload de `registerOperation` ou `getAgenda` | Baixa | Alto | Preservar exatamente os mesmos `include` / `select` nos repositórios (`operation.repository.ts`, `impediment.repository.ts`) e conferir nas suítes de integração reais. |

- **Rollback:** Como não existem alterações de schema Prisma nem dependências externas, o rollback é imediato via `git revert <commits_da_spec_008>` (ou `git checkout -- backend/src backend/tests` removendo os novos subdiretórios `services/operations`, `services/crud`, `services/schedules`, os novos repositórios e as novas suítes unitárias), seguido de `cd backend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test`.

---

## 7. Revisão Crítica Adversarial (Auditoria Pré-Execução)
- [x] Todos os arquivos, símbolos e rotas citados foram verificados no código real (`OperationService.ts`, `CrudService.ts`, `ScheduleService.ts`, `audit.repository.ts`, `environment.repository.ts`, `schedule.repository.ts`, `OperationController.ts`, `CrudController.ts`, `ScheduleController.ts`, `error.middleware.ts`)?
- [x] Todos os arquivos consumidores/importadores foram mapeados (busca global confirmou que apenas os 3 controllers importam os 3 serviços e nenhum outro módulo fora de `repositories/` usa `prisma.*`)?
- [x] Respeita `AGENTS.md` (todos os módulos/repositórios/testes `<= 200` linhas físicas, zero dependências novas, zero alterações no frontend)?
- [x] Respeita `DOMAIN.md` (`RN01–RN12`, fuso `America/Sao_Paulo`, status físico efêmero, zero dados fakes fora do seed oficial)?
- [x] Nível de Confiança: `ALTA`
