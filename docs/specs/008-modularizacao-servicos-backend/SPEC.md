# SPEC 008 — Decomposição de OperationService, CrudService e ScheduleService (<= 200 Linhas) e Camada de Repositórios

- **Status:** CONCLUÍDO
- **Autor / Solicitante:** Agente Planejador (Spec Architect) — Onda 2 (`auto-tech-debt-loop` + `spec-driven-workflow`)
- **Débitos Alvo (`TECH_DEBT.md`):** Seção 1.#2, Seção 1.#5, Seção 1.#9, Seção 1.1, Fila #07, Fila #08
- **Referências:** [AGENTS.md](../../../AGENTS.md) · [ARCHITECTURE.md](../../ARCHITECTURE.md) · [DOMAIN.md](../../DOMAIN.md) · [TECH_DEBT.md](../../TECH_DEBT.md)

---

## 1. Problema e Objetivo
- **Problema atual:** Após a conclusão dos bugs de runtime da Onda 1 (`Spec 006` e `Spec 007`), três serviços centrais do backend permanecem acima do limite de `200 linhas` estabelecido em `AGENTS.md` e acoplam regras de negócio, acesso direto ao cliente `prisma.*`, transações, formatação de logs/avisos e disparo de eventos WebSocket:
  1. `backend/src/services/OperationService.ts` (**512 linhas físicas / 457 não-vazias**, `TECH_DEBT.md` Seção 1 `#2` e Fila `#07`): concentra em um único arquivo a validação de janela temporal e escopo diário em `America/Sao_Paulo`, chamadas diretas a `prisma.environment`, `prisma.impediment`, `prisma.operationalChange`, `prisma.schedule` e `prisma.$transaction(...)`, formatação de descrições do `AuditHistory` e emissão de `occupancy:updated`.
  2. `backend/src/services/CrudService.ts` (**362 linhas físicas / 324 não-vazias**, `TECH_DEBT.md` Seção 1 `#5` e Fila `#08`): mistura gestão de infraestrutura física (`Block`, `Floor`, `Environment` com validação `D10`/`D11`) e catálogo acadêmico (`Course`, `Professor`, `Subject`, `ClassGroup`, `Lesson`) acessando `prisma.*` diretamente em 13 métodos sem passar por `backend/src/repositories/`.
  3. `backend/src/services/ScheduleService.ts` (**350 linhas físicas / 318 não-vazias**, `TECH_DEBT.md` Seção 1 `#6` e Fila `#08`; Nota de rastreabilidade: na tabela pós-Spec 007 de `TECH_DEBT.md` Seção 1, `ScheduleService.ts` ocupa a linha `#6`, enquanto `#9` corresponde a `frontend/src/types/api.ts`): acopla a montagem do Read Model de `AgendaItemDTO` e formatação de mensagens de alerta de UI (`! Aviso: ...`) com a criação/desativação de grades oficiais e chamadas diretas a `prisma.schedule.*`.
  4. **Furo de Camadas (`TECH_DEBT.md` Seção 1.1.2):** O acesso direto a `prisma.*` nos três serviços impede testes unitários isolados com mocks da camada de persistência.
- **Objetivo esperado:** Aplicar refatoração estrutural segura (*Strangler Fig* + *Facade*, conforme adotado com sucesso na Spec 002 em `OccupancyEngineService.ts`) para:
  - Isolar **100%** das queries, mutações e controle transacional `prisma.$transaction` na camada `backend/src/repositories/`, eliminando qualquer `import { prisma }` ou chamada `prisma.*` de `backend/src/services/**`;
  - Decompor `OperationService.ts`, `CrudService.ts` e `ScheduleService.ts` em submódulos coesos em `backend/src/services/operations/`, `backend/src/services/crud/` e `backend/src/services/schedules/` com **todos os arquivos resultantes `<= 200` linhas físicas**;
  - Preservar **100%** do comportamento em runtime, assinaturas públicas das *Facades*, códigos de erro HTTP (`errorHandler`), payloads REST em `/api/v1/*` e eventos Socket.IO (`occupancy:updated`);
  - Provar a testabilidade isolada dos novos submódulos com novas suítes unitárias via mocks de repositórios, mantendo todas as suítes unitárias e de integração existentes verdes.
- **Perfis impactados:** Arquitetura de Backend (refatoração interna transparente para `STUDENT`, `PROFESSOR` e `ADMIN`, preservando integralmente os contratos consumidos pelas telas mobile e desktop do frontend).

---

## 2. Regras de Domínio e Diretrizes Aplicáveis
- **Regras de Negócio (`DOMAIN.md`):**
  - `RN01` e `RN10`: Alocação de grade oficial preserva validação de conflitos recorrentes e `allocationMode: 'OFFICIAL_SCHEDULE'` sob bloqueios pontuais finitos (`Spec 006`);
  - `RN02`, `RN03`, `RN04`: Alterações operacionais (`ROOM_TRANSFER` / `CANCELLATION`) mantêm a grade original intacta, respeitam `startsAt < endsAt` e escopo diário estrito em `America/Sao_Paulo`;
  - `RN05`, `RN06`, `RN07`, `RN11`: Precedência de impedimentos (`BLOCKED` / `UNUSABLE`), inativação lógica de `Block` e `Environment` (`isActive = false`, sem exclusão física) e liberação via `releasedAt`;
  - `RN08` e `RN09`: Ações administrativas auditadas em `AuditHistory` (`append-only`), mantendo atomicidade transacional e exclusão lógica de horários (`deactivateSchedule`);
  - `RN12`: Conversão explícita para `America/Sao_Paulo` (`UTC-3`) preservada na resolução de `dayOfWeek`, `referenceAt`, janelas de `releasedAt` e avaliação de `isHappeningNow` na agenda;
  - `D10` / `D11`: Validação estrita de código de 3 dígitos (`/^\d{3}$/`) no cadastro de `Environment`.
- **Regras de Arquitetura (`AGENTS.md`, `refatoracao-segura`, `worktrees-backend-frontend`):**
  - Escopo estrito `[BACKEND]` (`backend/**`); proibida alteração em `frontend/**`;
  - Limite máximo de **`200 linhas físicas`** para todos os arquivos novos e modificados (`OperationService.ts`, `CrudService.ts`, `ScheduleService.ts`, submódulos, repositórios e novas suítes unitárias);
  - Separação estrita entre lógica de domínio, formatação textual de apresentação/auditoria e camada de persistência (`repositories/`);
  - Zero novas dependências em `backend/package.json` (`AGENTS.md` Regra 4);
  - Compatibilidade de contratos UI/Viewport: embora não altere código visual, esta Spec garante 100% de retrocompatibilidade nos contratos JSON de `/api/v1/*` e Socket.IO (`occupancy:updated`) consumidos nos viewports `360x800` e `1366x768`.

---

## 3. Escopo e Fora de Escopo

### Dentro do escopo
- **Camada de Repositórios (`backend/src/repositories/`):**
  - Criar `backend/src/repositories/transaction.repository.ts` (`runInTransaction`) para encapsular `prisma.$transaction`;
  - Criar `backend/src/repositories/impediment.repository.ts` e `backend/src/repositories/operation.repository.ts` (`#07`), suportando transações (`tx?: Prisma.TransactionClient`) e consultas ativas com janela `referenceAt`;
  - Estender `backend/src/repositories/schedule.repository.ts` com `findIdsByEnvironmentId`, `create` e `deactivate` (`#07`, `#08`);
  - Criar `backend/src/repositories/infrastructure.repository.ts` (`Block`, `Floor` e CRUD de `Environment`) e `backend/src/repositories/academic.repository.ts` (`Course`, `Professor`, `Subject`, `ClassGroup`, `Lesson`) (`#08`).
- **Modularização de `OperationService` (`#07` / `1.#2`):**
  - Extrair submódulos em `backend/src/services/operations/`: `operationTypes.ts`, `operationAuditBuilder.ts`, `operationScopeValidator.ts`, `operationRegistrationService.ts`, `operationLifecycleService.ts` e `index.ts`;
  - Converter `backend/src/services/OperationService.ts` em *Facade* enxuta (`<= 200` linhas físicas) preservando `RegisterOperationInput`, `OperationService` e `operationService`.
- **Modularização de `CrudService` (`#08` / `1.#5`):**
  - Extrair submódulos em `backend/src/services/crud/`: `infrastructureCrudService.ts`, `academicCrudService.ts` e `index.ts`;
  - Converter `backend/src/services/CrudService.ts` em *Facade* enxuta (`<= 200` linhas físicas) preservando `CrudService` e `crudService`.
- **Modularização de `ScheduleService` (`#08` / `1.#6` + `1.1`):**
  - Extrair submódulos em `backend/src/services/schedules/`: `scheduleAgendaPresentation.ts`, `scheduleAgendaService.ts`, `scheduleManagementService.ts` e `index.ts`;
  - Converter `backend/src/services/ScheduleService.ts` em *Facade* enxuta (`<= 200` linhas físicas) preservando `AgendaFilterParams`, `ScheduleService` e `scheduleService`.
- **Testes Unitários Isolados:**
  - Criar `backend/tests/unit/operationModules.spec.ts` e `backend/tests/unit/crudAndScheduleModules.spec.ts` (`<= 200` linhas físicas cada) testando os novos submódulos com mocks de repositórios e fixtures reais UNIFIO.

### Fora do escopo (NÃO alterar)
- Qualquer arquivo em `frontend/**` (`OperationsAdminPage.tsx`, `AgendaPage.tsx`, `AuthContext.tsx`, `App.tsx`, `api.ts`, `mapConfig.ts`, `useMapPanZoom.ts` pertencem à **Spec 009** — Onda 2 `[FRONTEND]`);
- Parametrização de prazo padrão de 7 dias em operações, vigência anual fixa de `2026` em grades e remoção do placeholder `{ x: 1, y: 1, width: 1, height: 1 }` no cadastro de ambientes (explicitamente agendados para a **Spec 011**, `#17` e `#18`);
- Alterações em `backend/src/controllers/**`, `backend/src/routes/**`, `backend/src/middlewares/**`, `backend/src/services/OccupancyEngineService.ts`, `backend/src/services/occupancy/**` ou `backend/src/services/AuthService.ts`;
- Alterações em `backend/prisma/schema.prisma`, `backend/prisma/seed.ts`, `backend/prisma/seed/**`, `Dockerfile`, `docker-compose.yml`, `nginx.conf` ou `backend/package.json`.

---

## 4. Política de Dados Reais (Zero Fake Data)
- Todos os testes unitários e de integração utilizam **exclusivamente** entidades reais do seed oficial em `backend/prisma/seed/`:
  - **Usuários:** `coord.es@unifio.edu.br` (`ADMIN`), `carlos.mendes@unifio.edu.br` (`PROFESSOR`), `aluno.es@unifio.edu.br` (`STUDENT`);
  - **Blocos e Salas:** `Bloco 1` (`102`, `104`), `Bloco 2` (`208`, `210`), `Bloco 3` (`305`), `Bloco 7` (`705`, `709`, `711`, `712`, `713`, `725`, `730`);
  - **Turmas, Disciplinas e Docentes:** `6º Termo A`, `6º Termo B`, `8º Termo`, `ES-VVS` (`Prof. Rafael Abrantes Silveira`), `ES-CCS` (`Prof. Matheus Farias Coutinho`), `ES-PI6` (`Prof. Carlos Alberto Mendes`), `ES-PI8`, `ES-TG` (`Profa. Fernanda Lacerda Campos`), turnos `19:15-20:55` e `21:10-22:50`.

---

## 5. Critérios de Aceitação (Verificáveis)

- **CA-01 — Isolamento Total de `prisma.*` na Camada de Repositórios (`#07`, `#08`, `1.1`):**
  - **Dado** todos os arquivos TypeScript de serviços em `backend/src/services/**/*.ts` e a camada `backend/src/repositories/*.ts`
  - **Quando** a refatoração de `OperationService`, `CrudService` e `ScheduleService` for concluída e auditada via busca global em `backend/src/services/`
  - **Então** deve existir **zero** importação de `config/prisma` e **zero** invocação direta a `prisma.*` em `backend/src/services/**/*.ts`; toda persistência e controle transacional (`runInTransaction`) deve residir exclusivamente em `backend/src/repositories/*.ts`, mantendo propagação natural de erros Prisma (`P2002`, `P2003`, `P2023`, `P2025`) até o `errorHandler`.

- **CA-02 — Decomposição Modular de `OperationService` com Paridade Funcional (`#07` / `1.#2`):**
  - **Dado** operações administrativas (`ROOM_TRANSFER`, `CANCELLATION`, impedimentos `BLOCKED`/`UNUSABLE`, liberação com `revertAssociatedTransfers` e revogação) sobre salas reais do seed (`208 -> 210`, `725 -> 305`, `102`, `713`) no fuso `America/Sao_Paulo` (`RN12`, incluindo virada UTC `21:15 -03:00` e simulações com `referenceAt` / `?at=`)
  - **Quando** as chamadas passarem por `OperationController` -> Facade `OperationService.ts` -> submódulos em `backend/src/services/operations/` + `impedimentRepository` / `operationRepository` / `scheduleRepository` / `transactionRepository`
  - **Então** o escopo estrito por `dayOfWeek` (`400 SCHEDULE_REQUIRED`), validação de conflito (`409 DESTINATION_CONFLICT`), atomicidade transacional (`Impediment` + `OperationalChange` + `AuditHistory` `RN08`/`RN09`) e emissão pós-commit de `occupancy:updated` devem produzir respostas 100% idênticas para os clientes em `360x800` e `1366x768`, mantendo `operations.impediments.spec.ts`, `techDebt.bugs.spec.ts` e `spec006.regression.spec.ts` 100% verdes.

- **CA-03 — Decomposição Modular de `CrudService` com Paridade Funcional (`#08` / `1.#5`):**
  - **Dado** requisições administrativas autenticadas com `coord.es@unifio.edu.br` e consultas públicas de catálogo (`/api/v1/blocks`, `/api/v1/floors`, `/api/v1/environments`, `/api/v1/academic/catalog`)
  - **Quando** executadas via `CrudController` -> Facade `CrudService.ts` -> `infrastructureCrudService.ts` e `academicCrudService.ts` + `infrastructureRepository` / `academicRepository`
  - **Então** a regra de código de 3 dígitos (`D10`/`D11`, `400 INVALID_ENVIRONMENT_CODE`), criação/listagem de infraestrutura e catálogo acadêmico, toggles `PATCH /blocks/:id/active` e `PATCH /environments/:id/active` (`RN06`), logs `AuditHistory`, emissão de `occupancy:updated` e erros Prisma (`P2002` `409`, `P2003` `400`, `P2025` `404`) devem permanecer idênticos aos contratos consumidos em `360x800` e `1366x768`, passando em `crud.schedules.audit.spec.ts`, `techDebt.bugs.spec.ts` e `spec006.regression.spec.ts`.

- **CA-04 — Decomposição Modular de `ScheduleService` e Separação de Formatação de Agenda (`#08` / `1.#6`, `1.1`):**
  - **Dado** consultas em `GET /api/v1/schedules/agenda` (ex.: `6º Termo A` na Sala `208 -> 210` e `6º Termo B` na Sala `725` em `2026-11-16T19:30:00.000-03:00`, ou Domingo `2026-11-15T14:00:00.000-03:00`) e mutações em `POST /api/v1/schedules` e `PATCH /api/v1/schedules/:id/deactivate` no fuso `America/Sao_Paulo` (`RN12`)
  - **Quando** executadas via `ScheduleController` -> Facade `ScheduleService.ts` -> `scheduleAgendaService.ts` + `scheduleAgendaPresentation.ts` + `scheduleManagementService.ts` + `scheduleRepository`
  - **Então** o cálculo de `isHappeningNow`, status operacionais (`NORMAL`, `TRANSFERRED`, `CANCELLED`), `activeAlerts` deduplicados, fallback de fim de semana (`selectedDayOfWeek = 1`), modo `allocationMode: 'OFFICIAL_SCHEDULE'`, exclusão lógica (`isActive = false`, `RN09`) e `occupancy:updated` devem manter 100% de retrocompatibilidade para os viewports `360x800` e `1366x768`, passando em `occupancy.agenda.spec.ts`, `crud.schedules.audit.spec.ts` e `spec006.regression.spec.ts`.

- **CA-05 — Testabilidade Unitária Isolada com Mocks de Repositórios (`1.1`):**
  - **Dado** os submódulos de domínio e aplicação extraídos em `backend/src/services/operations/`, `backend/src/services/crud/` e `backend/src/services/schedules/`
  - **Quando** forem executadas as suítes unitárias `backend/tests/unit/operationModules.spec.ts` e `backend/tests/unit/crudAndScheduleModules.spec.ts` utilizando exclusivamente `vi.spyOn` nos repositórios/dependências e fixtures reais UNIFIO (sem conexão ao banco de dados)
  - **Então** todos os cenários unitários (resolução de `dayOfWeek` na virada UTC `21:15 -03:00`, rollback em erro transacional, emissão pós-commit de `occupancy:updated`, validação `D10`/`D11`, montagem de agenda e validação de vigência de grade) devem passar determinísticamente.

- **CA-06 — Limite de `<= 200` Linhas Físicas, Typecheck, Build e Suíte Completa:**
  - **Dado** todos os arquivos criados ou modificados em `backend/src/repositories/**`, `backend/src/services/**` e `backend/tests/unit/**`
  - **Quando** for executada a auditoria de linhas `(Get-Content ...).Count`, `cd backend; npx tsc --noEmit`, `cd backend; npm run build` e `cd backend; npm test`
  - **Então** **todos** os arquivos criados ou modificados nesta Spec devem possuir **no máximo `200` linhas físicas**, a compilação TypeScript e o build de produção devem encerrar com exit code `0` e 100% dos testes unitários e de integração do backend devem passar sem regressões.
