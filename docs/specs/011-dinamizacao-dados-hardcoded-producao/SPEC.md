# SPEC 011 — Dinamização de Turmas, Turnos, Variáveis de Ambiente e Coordenadas Espaciais via API/Banco

- **Status:** CONCLUÍDO
- **Autor / Solicitante:** Agente Planejador (Spec Architect) — Onda 4 (`auto-tech-debt-loop` + `spec-driven-workflow`)
- **Débitos Alvo (`TECH_DEBT.md`):** Seção 3.1, Seção 3.2, Seção 3.3, Seção 3.4, Seção 3.5, Fila #16, Fila #17, Fila #18, Fila #19
- **Referências:** [AGENTS.md](../../../AGENTS.md) · [ARCHITECTURE.md](../../ARCHITECTURE.md) · [DOMAIN.md](../../DOMAIN.md) · [TECH_DEBT.md](../../TECH_DEBT.md)

---

## 1. Problema e Objetivo
- **Problema atual:** Após a conclusão das Ondas 1 (`Spec 006`–`007`), 2 (`Spec 008`–`009`) e 3 (`Spec 010`), a base ainda mantém **4 blocos de dados *hardcoded*** mapeados na Seção 3 de `docs/TECH_DEBT.md` que impedem a operação segura e configurável em produção:
  1. **Fila `#16` (`3.2` e `3.3` Frontend):** `loginModalPresets.ts:1-53`, `AuthContext.tsx:11,34`, `LoginModalDialog.tsx:23-24`, `LoginCredentialsFields.tsx:4-6,46,80,90`, `MapFilterBar.tsx:3,38`, `OperationsRestrictedGuard.tsx:29` e `HistoryAndCrudPage.tsx:59` expõem incondicionalmente as credenciais de demonstração (`aluno.es@unifio.edu.br`, `carlos.mendes@unifio.edu.br`, `coord.es@unifio.edu.br` e senha `Unifio@2026`) no bundle de produção e duplicam estaticamente as 9 turmas em `OFFICIAL_CLASS_GROUPS` em vez de consumir `GET /api/v1/academic/catalog`; além disso, `historyCrudConstants.ts:5,58-64` (`UNIFIO_SCHEDULE_SLOT_OPTIONS`) e `constants/map/mapCameraAndUi.ts:51-56` (`SIMULATION_PRESETS`) travam slots e presets apenas no período noturno (`19:15-20:55`, `21:10-22:50`).
  2. **Fila `#17` (`3.3` Backend e `3.4`):** `backend/src/config/env.ts:8-11` aplica fallbacks estáticos inseguros para `DATABASE_URL` e `JWT_SECRET` mesmo com `NODE_ENV=production`; `backend/src/websocket/shiftScheduler.ts:13-30` fixa `SHIFT_TRANSITION_TIMES` no código; `backend/src/services/operations/operationScopeValidator.ts:24` fixa `7` dias corridos como prazo padrão; e `backend/src/services/schedules/scheduleManagementService.ts:19-20` fixa `DEFAULT_VALID_FROM_ISO = '2026-01-01...'` e `DEFAULT_VALID_UNTIL_ISO = '2026-12-31...'`.
  3. **Fila `#18` (`3.1` e `3.5` Backend):** `backend/src/services/crud/infrastructureCrudService.ts:141` e `backend/src/repositories/infrastructure.repository.ts:116` gravam placeholder `{ x: 1, y: 1, width: 1, height: 1 }` quando `mapPosition` é omitido; os **11 pontos físicos do campus** (`b1-sec`, `b3-anfiteatro`, `b3-apoio`, `b4-biblio`, `b4-402`, `b5-lab`, `b5-502`, `giovanelli`, `b6-odonto`, `b6-602`, `lasp`) e seus blocos/andares (`Bloco 4`, `Bloco 5`, `Bloco 6`, `CONVIVENCIA`, `LASP`) não existem no PostgreSQL; e `backend/prisma/seed/infrastructureCatalog.ts:64-119` persiste apenas `{ block, slot }` em vez das coordenadas SVG reais (`originX`, `originY`, `rotationDeg`, `localX`, `localY`, `routeWaypoints`).
  4. **Fila `#19` (`3.1` Frontend):** `frontend/src/constants/spatial/buildSpatialNodes.ts` e `MapBlocksLayer.tsx` ignoram `Environment.mapPosition` retornado pela API e fabricam nós simulados (`isAcademicBackendRoom: false`) a partir de `RAW_SPATIAL_DEFINITIONS` (`centralBlocksRooms.ts`, `campusContextRooms.ts`, `block7Rooms.ts`, `rawSpatialCatalog.ts`) e listas fixas `roomCodes`.
- **Objetivo esperado:** Parametrizar configurações de ambiente, turnos, vigências e slots; persistir no PostgreSQL os 23 ambientes oficiais (12 salas acadêmicas + 11 pontos físicos) com suas coordenadas SVG reais (`mapPosition` + `routeWaypoints`); remover placeholders/fallbacks inseguros em produção; e fazer o frontend consumir turmas, horários/presets e coordenadas espaciais diretamente da API, restringindo credenciais demo exclusivamente a `import.meta.env.DEV` e mantendo 100% dos arquivos `<= 200` linhas físicas.
- **Perfis impactados:** `STUDENT` (seleção dinâmica de turmas da API, consulta dos 23 pontos do campus e login limpo em produção) · `PROFESSOR` (agenda e mapa consistentes com turnos configuráveis) · `ADMIN` (cadastro de salas com coordenadas SVG reais, alocação de grades em qualquer faixa horária e operação segura em produção).

---

## 2. Regras de Domínio e Diretrizes Aplicáveis
- **Regras de Negócio (`DOMAIN.md`):**
  - `RN01`, `RN03`, `RN10`: Cadastro de grade e alterações operacionais preservam validação de conflitos e vigências dinâmicas computadas no fuso `America/Sao_Paulo`;
  - `RN06`: Inativação lógica preservada em todos os 23 ambientes e 9 blocos (`INACTIVE`);
  - `RN08`, `RN09`: Autenticação JWT segura em produção (sem segredo padrão em fallback) e auditoria `AuditHistory` (`MANUAL_ADMIN` e `AUTOMATIC_ENGINE`);
  - `RN12`: Status físico permanece efêmero em memória no fuso oficial **`America/Sao_Paulo` (`UTC-3`)**, evitando virada indevida de dia ou ano em horários noturnos/virada de ano (`31/12` após `21:00 -03:00`);
  - `D10`–`D11`: Convenção de 3 dígitos (`/^\d{3}$/`) preservada no cadastro administrativo de novas salas (`POST /api/v1/environments`).
- **Regras de Arquitetura (`AGENTS.md`, `refatoracao-segura`, `ui-mapa-responsivo`, `worktrees-backend-frontend`):**
  - Separação estrita entre dados/serviços e componentes visuais;
  - Limite máximo absoluto de **`200` linhas físicas** para todo arquivo `.ts`/`.tsx` criado ou refatorado;
  - Preservação integral da responsividade mobile (`360x800`, alvos `>= 44x44px`, sem dependência de `hover`, `100dvh`) e desktop (`1366x768`);
  - Proibição de novas dependências em `backend/package.json` ou `frontend/package.json`;
  - Tarefas estritamente isoladas por camada (`[BACKEND]` vs. `[FRONTEND]`), precedendo backend antes de frontend e preservando retrocompatibilidade dos contratos `/api/v1/*`.

---

## 3. Escopo e Fora de Escopo

### Dentro do escopo
- **`#17` (`[BACKEND]` — `3.3` Backend, `3.4`):**
  - Refatorar `backend/src/config/env.ts` com `resolveEnvConfig(rawEnv)` exigindo `DATABASE_URL` e `JWT_SECRET` em `NODE_ENV=production` sem fallbacks inseguros e parametrizando `DEFAULT_OPERATION_DURATION_DAYS`, `DEFAULT_SCHEDULE_VALID_FROM`/`UNTIL`, `SHIFT_TRANSITIONS_JSON` (`-> env.SHIFT_TRANSITIONS`), `SHIFT_ACTIVE_DAYS` (`-> env.SHIFT_ACTIVE_DAYS`), `ACADEMIC_SLOTS_JSON` (`-> env.ACADEMIC_TIME_SLOTS`) e `SIMULATION_PRESETS_JSON` (`-> env.SIMULATION_PRESETS`);
  - Criar `backend/src/config/academicShifts.ts` com definições tipadas (`ShiftTransitionDefinition`, `AcademicTimeSlotDefinition` `{ value: string; label: string }`, `SimulationPresetDefinition` `{ time: string; label: string; hasPlayIcon: boolean }`), parsers Zod e defaults UNIFIO (`19:15`, `20:55`, `21:10`, `22:50`);
  - Parametrizar `backend/src/websocket/shiftScheduler.ts` (aceitando opções/env configuráveis e expondo `stopShiftTransitionScheduler`);
  - Substituir prazo fixo de `7` dias em `operationScopeValidator.ts` por `env.DEFAULT_OPERATION_DURATION_DAYS` e substituir `2026-01-01`/`2026-12-31` em `scheduleManagementService.ts` por cálculo dinâmico do ano letivo em `America/Sao_Paulo` (`buildSaoPauloYearBounds` em `timezone.ts`, com override opcional por env);
  - Expor endpoint público `GET /api/v1/schedules/config` em `ScheduleController.ts` / `routes/index.ts` retornando `{ timezone: 'America/Sao_Paulo', timeSlots: Array<{ value: string; label: string }>, simulationPresets: Array<{ time: string; label: string; hasPlayIcon: boolean }>, shiftTransitions, activeDaysOfWeek }`.
- **`#18` (`[BACKEND]` — `3.1`, `3.5`):**
  - Tipar `EnvironmentMapPositionDTO` (`originX`, `originY`, `rotationDeg`, `localX`, `localY`, `routeWaypoints`, `shortLabel`, `blockFilterKey`, `walkTime`, `sector`) em `occupancy.types.ts` e propagar em `occupancyPrecedenceEvaluator.ts`;
  - Remover `{ x: 1, y: 1, width: 1, height: 1 }` de `infrastructureCrudService.ts` e `infrastructure.repository.ts`, criando `environmentSpatialResolver.ts` para resolver automaticamente `mapPosition` SVG real sem colisão (`>= 38px`) em `POST /api/v1/environments` (mantendo schema Zod opcional em `crudSchemas.ts`/`CrudController.ts` e erro Prisma `P2003` quando `floorId` inexistente);
  - Persistir os **9 blocos**, **12 andares** e **23 ambientes** (12 salas + 11 pontos físicos `b1-sec` a `lasp`) com coordenadas SVG reais e `routeWaypoints` em `backend/prisma/seed/` (`spatialPositionsCatalog.ts`, `infrastructureCatalog.ts`, `types.ts`, `seedRunner.ts`), atualizando `seedAbstraction.spec.ts`, `crud.schedules.audit.spec.ts` e `occupancy.agenda.spec.ts`.
- **`#16` (`[FRONTEND]` — `3.2`, `3.3` Frontend):**
  - Remover `OFFICIAL_CLASS_GROUPS` de `loginModalPresets.ts`, `AuthContext.tsx`, `LoginCredentialsFields.tsx` e `MapFilterBar.tsx`, passando a consumir `classGroups` dinamicamente via `GET /api/v1/academic/catalog` no `AuthContext`;
  - Restringir `DEMO_LOGIN_PROFILES` e credenciais iniciais (`aluno.es@unifio.edu.br`, `carlos.mendes@unifio.edu.br`, `coord.es@unifio.edu.br`, `Unifio@2026`) exclusivamente a `import.meta.env.DEV` com eliminação total no bundle `vite build`;
  - Parametrizar `SIMULATION_PRESETS` e `UNIFIO_SCHEDULE_SLOT_OPTIONS` consumindo `GET /api/v1/schedules/config` (com override opcional via `VITE_SIMULATION_PRESETS_JSON`/`VITE_SCHEDULE_SLOTS_JSON`) e suportar alocação de horário personalizado (`HH:mm-HH:mm`) em `OfficialScheduleAllocationForm.tsx`.
- **`#19` (`[FRONTEND]` — `3.1` Frontend):**
  - Tipar `EnvironmentMapPosition` em `frontend/src/types/occupancy.ts`;
  - Atualizar `buildSpatialNodes.ts` e `MapBlocksLayer.tsx` para consumir `mapPosition` (`originX`, `originY`, `rotationDeg`, `localX`, `localY`, `routeWaypoints`, `shortLabel`, `blockFilterKey`, `walkTime`, `sector`) diretamente dos DTOs da API, sem fabricar nós simulados estáticos (`isAcademicBackendRoom: false`) e sem listas fixas `roomCodes`;
  - Remover os catálogos estáticos obsoletos (`centralBlocksRooms.ts`, `campusContextRooms.ts`, `block7Rooms.ts`, `rawSpatialCatalog.ts`) e atualizar todas as suítes espaciais e de acessibilidade/HUD (`spatialNodes.spec.ts`, `dynamicSpatialNodes.spec.ts`, `mapResponsiveAndCamera.spec.ts`, `mapHudAccessibility.spec.tsx`, `operationsAndAgendaHelpers.spec.ts`) validando enquadramentos em `360x800` e `1366x768`.

### Fora do escopo (NÃO alterar)
- Alterações estruturais em `backend/prisma/schema.prisma` (a coluna `Environment.mapPosition Json?` já existe);
- Conectores externos com ERP institucional (`3.5` permanece parcialmente concluído apenas para integração futura com ERP externo);
- Adição de novas bibliotecas em `package.json` do backend ou do frontend;
- Alteração de layout visual mobile/desktop já consolidado na Spec 010 (`100dvh`, Bottom Sheet, `>= 44px`, supressão de tooltip touch).

---

## 4. Política de Dados Reais (Zero Fake Data)
- Utilizar exclusivamente entidades oficiais do domínio UNIFIO (`backend/prisma/seed/`):
  - **Blocos e Salas Acadêmicas (12):** `102`, `104` (Bloco 1), `208`, `210` (Bloco 2), `305` (Bloco 3), `705`, `709`, `711`, `712`, `713`, `725`, `730` (Bloco 7);
  - **Pontos Físicos Oficiais do Campus (11):** `b1-sec` (Bloco 1), `b3-anfiteatro`, `b3-apoio` (Bloco 3), `b4-biblio`, `b4-402` (Bloco 4), `b5-lab`, `b5-502` (Bloco 5), `giovanelli` (Convivência), `b6-odonto`, `b6-602` (Bloco 6), `lasp` (LASP);
  - **Turmas, Disciplinas, Docentes e Usuários:** `2º Termo A`–`8º Termo`, `ES-VVS`, `ES-CCS`, `ES-PI6`, `ES-TG`, `Rafael Abrantes Silveira`, `Carlos Alberto Mendes`, `coord.es@unifio.edu.br`, `carlos.mendes@unifio.edu.br`, `aluno.es@unifio.edu.br`.

---

## 5. Critérios de Aceitação (Verificáveis)

- **CA-01 — Exigência de Variáveis Obrigatórias em Produção sem Fallbacks Inseguros (`#17` / `3.4`):**
  - **Dado** `resolveEnvConfig(rawEnv)` executado com `NODE_ENV=production` no backend
  - **Quando** `JWT_SECRET` ou `DATABASE_URL` estiver ausente, vazia ou composta apenas por espaços em branco
  - **Então** a inicialização deve falhar de forma controlada lançando `Error` explícito indicando a variável ausente, sem recorrer a segredos ou strings de conexão *hardcoded* (preservando os defaults locais apenas quando `NODE_ENV !== 'production'`).

- **CA-02 — Parametrização de Turnos, Prazos Padrão e Vigências Dinâmicas em `America/Sao_Paulo` (`#17` / `3.3`, `3.4`):**
  - **Dado** o backend avaliando viradas de turno, registro de operação sem `endsAt` e criação de grade oficial sem `validFrom`/`validUntil` no fuso `America/Sao_Paulo` (`RN12`)
  - **Quando** `startShiftTransitionScheduler` receber transições customizadas (ex.: turno matutino `08:00`) ou usar `SHIFT_TRANSITIONS_JSON`, `operationScopeValidator` aplicar `DEFAULT_OPERATION_DURATION_DAYS`, e `scheduleManagementService.createOfficialSchedule` rodar em `2026-12-31T22:30:00-03:00` (`2027-01-01T01:30:00Z`) ou em `2027-02-01T10:00:00-03:00`
  - **Então** o scheduler deve disparar auditoria `AUTOMATIC_ENGINE` e `occupancy:updated` exatamente nos horários parametrizados, `endsAt` padrão deve respeitar `DEFAULT_OPERATION_DURATION_DAYS`, a vigência padrão da grade deve resolver o ano correto de `America/Sao_Paulo` (`2026` na virada UTC de `31/12/2026 22:30 -03:00` e `2027` em `2027-02-01`) sem hardcode `'2026'`, e `GET /api/v1/schedules/config` deve retornar os itens de `timeSlots` (`{ value: string; label: string }`) e `simulationPresets` (`{ time: string; label: string; hasPlayIcon: boolean }`) parametrizados (via `ACADEMIC_SLOTS_JSON` / `SIMULATION_PRESETS_JSON` ou defaults oficiais).

- **CA-03 — Persistência dos 11 Pontos Físicos, Coordenadas SVG Reais no PostgreSQL e Remoção de Placeholder (`#18` / `3.1`, `3.5`):**
  - **Dado** o banco PostgreSQL populado via `npm run prisma:seed` e a rota autenticada `POST /api/v1/environments` (`ADMIN` `coord.es@unifio.edu.br`)
  - **Quando** forem consultados `GET /api/v1/blocks`, `GET /api/v1/environments` e `GET /api/v1/environments/occupancy?at=2026-11-16T19:30:00.000-03:00`, ou cadastrada uma nova sala de 3 dígitos (ex.: `Sala 714` ou `Sala 801`) sem informar `mapPosition`
  - **Então** o catálogo persistido deve conter os **9 blocos**, **12 andares** e **23 ambientes** (12 salas + 11 pontos físicos `b1-sec` a `lasp`) com `mapPosition` SVG completa (`originX`, `originY`, `rotationDeg`, `localX`, `localY`, `routeWaypoints`), e qualquer sala criada pelo CRUD sem `mapPosition` explícita deve persistir coordenadas SVG reais calculadas sem colisão (`>= 38px`) — jamais `{ x: 1, y: 1, width: 1, height: 1 }` — mantendo `P2003` (`400 FOREIGN_KEY_VIOLATION`) para `floorId` inexistente e todos os arquivos do seed `<= 200` linhas físicas.

- **CA-04 — Turmas Dinâmicas da API e Bloqueio Total de Credenciais Demo em Produção (`#16` / `3.2`):**
  - **Dado** o frontend compilado em modo produção (`npm run build` / `import.meta.env.DEV === false`) e em execução conectada a `GET /api/v1/academic/catalog`
  - **Quando** o usuário abrir o `MapFilterBar` (viewports `360x800` e `1366x768`) ou o modal de autenticação (`LoginModalDialog`)
  - **Então** as opções de turma devem refletir dinamicamente `classGroups` retornados por `GET /api/v1/academic/catalog` (sem constante estática `OFFICIAL_CLASS_GROUPS`), e em produção o modal deve iniciar com `email` e `password` vazios, omitir os botões rápidos de perfil demo e o bundle `frontend/dist/assets/*.js` não deve conter `Unifio@2026`, `coord.es@unifio.edu.br`, `carlos.mendes@unifio.edu.br` ou `aluno.es@unifio.edu.br`.

- **CA-05 — Presets de Simulação e Slots de Grade Parametrizados no Frontend (`#16` / `3.3`):**
  - **Dado** o `MapTimeSimulatorPopover` e o `OfficialScheduleAllocationForm` com dados de `GET /api/v1/schedules/config`
  - **Quando** a API (ou `VITE_SIMULATION_PRESETS_JSON` / `VITE_SCHEDULE_SLOTS_JSON`) fornecer presets/slots customizados ou o administrador selecionar horário personalizado (`HH:mm-HH:mm`) no formulário de grade
  - **Então** os botões do simulador e o seletor de horários da grade devem renderizar as opções parametrizadas mantendo alvos `>= 44x44px` no mapa (`360x800` e `1366x768`) e permitindo alocação em turnos distintos do noturno.

- **CA-06 — Consumo Direto de `mapPosition` e Pontos Físicos da API no Mapa Vetorial (`#19` / `3.1`):**
  - **Dado** `buildSpatialNodes(environments)` e `MapBlocksLayer` alimentados por DTOs de `GET /api/v1/environments/occupancy` contendo `mapPosition` SVG e os 11 pontos físicos (`b1-sec` a `lasp`)
  - **Quando** os nós forem construídos (inclusive com alteração simulada em `mapPosition` de uma sala da API como `208` ou `b6-odonto` ou `lasp`) e o traçado de rotas (`computeRouteTransform`) for avaliado nos viewports `360x800` e `1366x768`
  - **Então** o mapa deve renderizar exclusivamente os ambientes vindos da API nas coordenadas e `routeWaypoints` fornecidas em `env.mapPosition` (sem arquivos estáticos simulados `centralBlocksRooms.ts`, `campusContextRooms.ts`, `block7Rooms.ts`, `rawSpatialCatalog.ts` nem `isAcademicBackendRoom: false`), enquadrando rotas de `210`, `b6-odonto`, `lasp` e `714` dentro da área útil segura de `360x800` e `1366x768`.

- **CA-07 — Conformidade Estrutural (`<= 200` Linhas), Typecheck, Suítes Automatizadas e Build:**
  - **Dado** todas as alterações backend e frontend concluídas (`T01`–`T07`)
  - **Quando** forem executados `tsc --noEmit`, `npm test`, `npm run build` (frontend e backend) e auditoria PowerShell de contagem de linhas
  - **Então** zero arquivos `.ts`/`.tsx` em `backend/src`, `backend/prisma` e `frontend/src` devem exceder `200` linhas físicas, zero novas dependências devem constar nos `package.json`, e todos os checks devem encerrar com exit code `0`.
