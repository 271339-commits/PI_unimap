# PLAN 011 — Dinamização de Turmas, Turnos, Variáveis de Ambiente e Coordenadas Espaciais via API/Banco

- **Spec de Referência:** [SPEC.md](./SPEC.md)
- **Status:** AGUARDANDO REVISÃO
- **Porte da Mudança:** MÉDIO/GRANDE (`[BACKEND]` + `[FRONTEND]` em tarefas fatiadas `T01`–`T07`, sem alterações de `schema.prisma` nem novas dependências)

---

## 1. Diagnóstico da Área Afetada (Verificado no Código)

1. **Segredos de ambiente, turnos, prazos e vigências fixos (`#17` / `3.3` BE, `3.4`):**
   - `backend/src/config/env.ts:7-14`: define fallback literal `'postgresql://unifio:unifio_secret_2026@...'` para `DATABASE_URL` e `'unifio_occupancy_jwt_super_secret_key_2026'` para `JWT_SECRET` independentemente de `NODE_ENV`.
   - `backend/src/websocket/shiftScheduler.ts:13-33,48`: fixa `SHIFT_TRANSITION_TIMES` (`19:15`, `20:55`, `21:10`, `22:50`) e domingo (`dayOfWeek === 0`) sem parametrização.
   - `backend/src/services/operations/operationScopeValidator.ts:24`: fixa `7 * 24 * 60 * 60 * 1000` (7 dias) quando `endsAt` é omitido.
   - `backend/src/services/schedules/scheduleManagementService.ts:19-20,38-43`: fixa `DEFAULT_VALID_FROM_ISO = '2026-01-01T00:00:00.000-03:00'` e `DEFAULT_VALID_UNTIL_ISO = '2026-12-31T23:59:59.999-03:00'`. Note-se que `backend/tests/integration/techDebt.bugs.spec.ts:128-133` exige código de erro `INVALID_SCHEDULE_VALIDITY` (`400`) quando `validFrom` é `'invalid-date'`.

2. **Coordenadas placeholder no CRUD e ausência dos 11 pontos físicos no PostgreSQL (`#18` / `3.1`, `3.5`):**
   - `backend/src/services/crud/infrastructureCrudService.ts:141` e `backend/src/repositories/infrastructure.repository.ts:116`: gravam `{ x: 1, y: 1, width: 1, height: 1 }` quando `mapPosition` não é informada; `backend/src/controllers/CrudController.ts:18-24` (`191` linhas — próximo do teto `200`) não aceita `mapPosition` no Zod. Além disso, `spec006.regression.spec.ts:55-60` exige que `POST /api/v1/environments` com `floorId` inexistente dispare `P2003` (`400 FOREIGN_KEY_VIOLATION`), e o teste unitário isolado `backend/tests/unit/crudAndScheduleModules.spec.ts:63-81` (`192` linhas) chama `infrastructureCrudService.createEnvironment` sem `mapPosition` e sem mockar consulta de andar/irmãos.
   - `backend/src/types/occupancy.types.ts:111` tipa `mapPosition: Record<string, number> | null`, incompatível com `routeWaypoints` e rótulos espaciais.
   - `backend/prisma/seed/infrastructureCatalog.ts:21-120` semeia apenas `4` blocos (`1`, `2`, `3`, `7`), `7` andares e `12` salas com `mapPosition: { block, slot }`. Os 11 pontos físicos (`b1-sec` a `lasp`) e os blocos `4`, `5`, `6`, `CONVIVENCIA`, `LASP` só existem no cliente. Os testes `seedAbstraction.spec.ts:27-29`, `crud.schedules.audit.spec.ts:29,33,37` e `occupancy.agenda.spec.ts:30` verificam as contagens `4`/`7`/`12`.

3. **Turmas estáticas, credenciais expostas e presets/slots fixos no Frontend (`#16` / `3.2`, `3.3` FE):**
   - `frontend/src/components/auth/loginModalPresets.ts:1-53`: exporta `OFFICIAL_CLASS_GROUPS` e credenciais literais (`STUDENT_DEMO_EMAIL`, `DEFAULT_DEMO_PASSWORD = 'Unifio@2026'`, `DEMO_LOGIN_PROFILES`) consumidas incondicionalmente em `LoginModalDialog.tsx:23-24`, `LoginCredentialsFields.tsx:4-6,46,80,90`, `AuthContext.tsx:9,11,34`, `MapFilterBar.tsx:3,38` e mockadas em `mapHudAccessibility.spec.tsx:19-21`. Além disso, `OperationsRestrictedGuard.tsx:29` e `HistoryAndCrudPage.tsx:59` exibem o e-mail literal `coord.es@unifio.edu.br` no botão de guarda administrativa.
   - `frontend/src/components/history-crud/historyCrudConstants.ts:5,58-64` restringe `ScheduleTimeSlot` a `'19:15-20:55' | '21:10-22:50'`, e `MapTimeSimulatorPopover.tsx:81` lê apenas `SIMULATION_PRESETS` fixo de `mapCameraAndUi.ts:51-56`.

4. **Coordenadas e pontos simulados no cliente (`#19` / `3.1` Frontend):**
   - `frontend/src/constants/spatial/` (`centralBlocksRooms.ts`, `campusContextRooms.ts`, `block7Rooms.ts`, `rawSpatialCatalog.ts`) mantém `RAW_SPATIAL_DEFINITIONS` com 23 definições estáticas.
   - `frontend/src/constants/spatial/buildSpatialNodes.ts:86-125` itera sobre `RAW_SPATIAL_DEFINITIONS`, ignora `liveEnv.mapPosition` e fabrica fallback simulado (`isAcademicBackendRoom: false`).
   - `frontend/src/components/map/MapBlocksLayer.tsx:95-150` depende de `block.roomCodes` e `block.annex?.roomCodes` para renderizar nós nos blocos.
   - `spatialNodes.spec.ts`, `dynamicSpatialNodes.spec.ts`, `mapResponsiveAndCamera.spec.ts` e `operationsAndAgendaHelpers.spec.ts` referenciam `RAW_SPATIAL_DEFINITIONS`.

5. **Colisão com `TECH_DEBT.md`:**
   - Todos os bugs da Seção 4 (`4.1`–`4.6`) e arquivos `> 200` linhas da Seção 1 foram resolvidos nas Specs `006`–`010`. Nenhuma colisão aberta.

---

## 2. Abordagem Escolhida e Alternativas

1. **Backend — Parametrização segura e retrocompatível (`T01`):**
   - Extrair `backend/src/config/academicShifts.ts` (parsers Zod e defaults oficiais UNIFIO) e refatorar `env.ts` com `resolveEnvConfig(rawEnv)`: em `NODE_ENV === 'production'`, `DATABASE_URL` e `JWT_SECRET` ausentes/vazias lançam `Error` imediatamente (zero fallback); em `development`/`test` preservam defaults locais. `resolveEnvConfig(rawEnv)` lê `rawEnv.SHIFT_TRANSITIONS_JSON`, `rawEnv.SHIFT_ACTIVE_DAYS`, `rawEnv.ACADEMIC_SLOTS_JSON` e `rawEnv.SIMULATION_PRESETS_JSON`, expondo-as tipadas em `env.SHIFT_TRANSITIONS`, `env.SHIFT_ACTIVE_DAYS`, `env.ACADEMIC_TIME_SLOTS` (`Array<{ value: string; label: string }>`) e `env.SIMULATION_PRESETS` (`Array<{ time: string; label: string; hasPlayIcon: boolean }>`).
   - Parametrizar `shiftScheduler.ts` (`ShiftSchedulerOptions` + `stopShiftTransitionScheduler`), `operationScopeValidator.ts` (`env.DEFAULT_OPERATION_DURATION_DAYS`), `timezone.ts` (`buildSaoPauloYearBounds`) e `scheduleManagementService.ts` (vigência dinâmica no ano de `America/Sao_Paulo` com override opcional por env, preservando `INVALID_SCHEDULE_VALIDITY` para datas explícitas inválidas).
   - Expor endpoint público `GET /api/v1/schedules/config` via `ScheduleController.getScheduleConfig` retornando `{ timezone: 'America/Sao_Paulo', timeSlots: Array<{ value: string; label: string }>, simulationPresets: Array<{ time: string; label: string; hasPlayIcon: boolean }>, shiftTransitions, activeDaysOfWeek }` (sem alterar a assinatura de `academicCrudService.listAcademicCatalog()` testada com `toEqual` em `crudAndScheduleModules.spec.ts:105`).
2. **Backend — `mapPosition` SVG real, CRUD sem placeholder e Seed com 23 ambientes (`T02`–`T03`):**
   - Extrair `crudSchemas.ts` para manter `CrudController.ts` abaixo de `200` linhas e aceitar `mapPosition` opcional.
   - Criar `environmentSpatialResolver.ts` para calcular coordenadas SVG reais + `routeWaypoints` livres de colisão (`>= 38px`) quando `mapPosition` for omitido no CRUD (carregando ambientes irmãos de todos os andares do bloco via `block.floors` -> `flatMap` com fallback `floor.environments ?? []` para prevenir colisões entre andares como Bloco 7 `levels 0..3` e preservar o stub `FLOOR_3_0` em `crudAndScheduleModules.spec.ts:28`; e mantendo fluxo direto até Prisma quando `floorId` inexistir para preservar `P2003` / `400 FOREIGN_KEY_VIOLATION`), removendo `{ x: 1, y: 1, width: 1, height: 1 }` de `infrastructureCrudService.ts` e `infrastructure.repository.ts`.
   - Criar `backend/prisma/seed/spatialPositionsCatalog.ts` e atualizar `infrastructureCatalog.ts`, `types.ts` e `seedRunner.ts` para persistir os **9 blocos**, **12 andares** e **23 ambientes** (12 acadêmicos + 11 pontos físicos `b1-sec` a `lasp`) com coordenadas SVG completas, atualizando as contagens em `seedAbstraction.spec.ts`, `crud.schedules.audit.spec.ts` e `occupancy.agenda.spec.ts`.
3. **Frontend — Turmas dinâmicas, bloqueio de credenciais em produção e presets/slots (`T04`–`T05`):**
   - Remover `OFFICIAL_CLASS_GROUPS` e carregar `classGroups` via React Query (`['academic-catalog']`) no `AuthProvider`, protegendo acessos a `localStorage` com `typeof localStorage !== 'undefined'` (pois `frontend/vitest.config.ts:5` executa com `environment: 'node'`, sem `jsdom`), e propagando `availableClassGroups` ao `MapFilterBar` e `LoginCredentialsFields`.
   - Isolar `DEMO_LOGIN_PROFILES` e `getInitialDemoCredentials()` estritamente sob `import.meta.env.DEV` em `loginModalPresets.ts`, garantindo que o Rollup/Vite elimine 100% das strings de credenciais do bundle `dist/assets/*.js`.
   - Adicionar `fetchScheduleConfig()` (`GET /api/v1/schedules/config`), passar `simulationPresets` e `dynamicBlockFilterKeys?: string[]` opcionais por prop do `MapPage` ao `MapFloatingHeader` -> `MapTimeSimulatorPopover` / `MapFilterBar` (mantendo testes SSR via `renderToStaticMarkup` + `QueryClient.setQueryData` sem depender de `jsdom`/DOM global) e propagar `scheduleSlotOptions` de `useHistoryAndCrud.ts` via `HistoryAndCrudPage.tsx` -> `AcademicCrudTab.tsx` -> `OfficialScheduleAllocationForm.tsx` (suportando slots dinâmicos `{ value, label }`, sincronização de `schedSlot` com `slotOptions[0]?.value` quando `'19:15-20:55'` não constar e opção `'CUSTOM'` com `<input type="time">` validando `customStart < customEnd`).
4. **Frontend — Consumo direto de `mapPosition` da API e remoção de estáticos simulados (`T06`–`T07`):**
   - Atualizar `buildSpatialNodes.ts` para construir nós diretamente de `env.mapPosition` quando `hasSvgMapPosition(env.mapPosition)` for verdadeiro (`originX`, `originY`, `rotationDeg`, `localX`, `localY`, `routeWaypoints`, `shortLabel`, `blockFilterKey`, `walkTime`, `sector`), processando nós sem `mapPosition` SVG por último via `buildDynamicSpatialLandmark` para evitar colisões (`>= 38px`).
   - Atualizar `MapBlocksLayer.tsx` para agrupar e renderizar nós dinamicamente por `blockFilterKey` e alinhamento de `blockOrigin` sem listas fixas `roomCodes`.
   - Remover `centralBlocksRooms.ts`, `campusContextRooms.ts`, `block7Rooms.ts`, `rawSpatialCatalog.ts` e referências a `RAW_SPATIAL_DEFINITIONS`, atualizando as suítes espaciais e adicionando `authAndConfigDynamic.spec.tsx`.

---

## 3. Mapa de Arquivos Afetados

| Caminho | Camada | Linhas Atuais -> Estimadas | Ação | O que muda e por quê |
| :--- | :--- | :---: | :---: | :--- |
| `backend/src/config/academicShifts.ts` | Backend | `0 -> ~125` | Criar | Tipos, parsers Zod e defaults UNIFIO para transições de turno, slots e presets. |
| `backend/src/config/env.ts` | Backend | `15 -> ~100` | Modificar | Exporta `resolveEnvConfig()`; exige `DATABASE_URL` e `JWT_SECRET` em `production` e lê parâmetros de turno/prazos. |
| `backend/src/websocket/shiftScheduler.ts` | Backend | `85 -> ~105` | Modificar | Parametriza transições/dias ativos via opções/env e exporta `stopShiftTransitionScheduler`. |
| `backend/src/utils/timezone.ts` | Backend | `164 -> ~180` | Modificar | Adiciona `buildSaoPauloYearBounds()` no fuso `America/Sao_Paulo`. |
| `backend/src/services/operations/operationScopeValidator.ts` | Backend | `187 -> ~190` | Modificar | Substitui prazo fixo `7` por `env.DEFAULT_OPERATION_DURATION_DAYS`. |
| `backend/src/services/schedules/scheduleManagementService.ts` | Backend | `131 -> ~150` | Modificar | Substitui `2026-01-01`/`2026-12-31` por cálculo dinâmico em `America/Sao_Paulo` e expõe `getScheduleConfig()`. |
| `backend/src/services/schedules/index.ts` | Backend | `26 -> ~29` | Modificar | Exporta `getScheduleConfig` junto às demais funções de agenda/grade. |
| `backend/src/services/ScheduleService.ts` | Backend | `37 -> ~45` | Modificar | Expõe `getScheduleConfig()` na facade `ScheduleService`. |
| `backend/src/controllers/ScheduleController.ts` | Backend | `94 -> ~110` | Modificar | Adiciona `getScheduleConfig()` delegando a `scheduleService.getScheduleConfig()`. |
| `backend/src/routes/index.ts` | Backend | `99 -> ~105` | Modificar | Registra rota pública `GET /api/v1/schedules/config`. |
| `backend/src/types/occupancy.types.ts` | Backend | `172 -> ~185` | Modificar | Adiciona `EnvironmentMapPositionDTO` e amplia tipo de `mapPosition`. |
| `backend/src/services/occupancy/occupancyPrecedenceEvaluator.ts` | Backend | `147 -> 147` | Modificar | Ajusta cast de `env.mapPosition` ao novo DTO. |
| `backend/src/services/crud/environmentSpatialResolver.ts` | Backend | `0 -> ~165` | Criar | Resolve `mapPosition` SVG real sem colisão (`>= 38px`) para salas criadas no CRUD. |
| `backend/src/repositories/infrastructure.repository.ts` | Backend | `132 -> ~155` | Modificar | Remove `{ x: 1, y: 1, width: 1, height: 1 }` e adiciona `findFloorWithBlockAndSiblingPositions` incluindo `block.floors` -> `environments` e fallback `environments` do andar. |
| `backend/src/services/crud/infrastructureCrudService.ts` | Backend | `185 -> ~192` | Modificar | Remove placeholder `{ x: 1, y: 1, width: 1, height: 1 }` e resolve `mapPosition` real quando omitida. |
| `backend/src/controllers/crudSchemas.ts` | Backend | `0 -> ~70` | Criar | Extrai schemas Zod de `CrudController.ts` + schema opcional `mapPosition`. |
| `backend/src/controllers/CrudController.ts` | Backend | `191 -> ~145` | Modificar | Importa `crudSchemas.ts` mantendo `<= 150` linhas com suporte a `mapPosition`. |
| `backend/prisma/seed/types.ts` | Backend | `132 -> ~145` | Modificar | Atualiza `SeedEnvironmentMapPosition` para coordenadas SVG + waypoints + metadados. |
| `backend/prisma/seed/spatialPositionsCatalog.ts` | Backend | `0 -> ~155` | Criar | Define origens SVG, waypoints e posições locais dos 23 ambientes oficiais. |
| `backend/prisma/seed/infrastructureCatalog.ts` | Backend | `121 -> ~165` | Modificar | Adiciona 5 blocos (`4`, `5`, `6`, `CONVIVENCIA`, `LASP`), 5 andares e 11 pontos físicos (`b1-sec`..`lasp`). |
| `backend/prisma/seed/seedRunner.ts` | Backend | `198 -> ~198` | Modificar | Persiste `mapPosition` completa tipada como `Prisma.InputJsonValue` (`<= 200` linhas). |
| `backend/prisma/seed/index.ts` | Backend | `5 -> ~7` | Modificar | Reexporta `SPATIAL_POSITION_BY_CODE` de `spatialPositionsCatalog.ts`. |
| `backend/tests/unit/spec011EnvAndScheduler.spec.ts` | Backend Test | `0 -> ~170` | Criar | Testa `resolveEnvConfig` em `production`, `shiftScheduler` parametrizado, vigências `RN12` e `/schedules/config`. |
| `backend/tests/unit/spec011SpatialCrud.spec.ts` | Backend Test | `0 -> ~150` | Criar | Testa `environmentSpatialResolver`, remoção do placeholder `{ x: 1, y: 1 }` e `createEnvironment`. |
| `backend/tests/unit/seedAbstraction.spec.ts` | Backend Test | `146 -> ~165` | Modificar | Atualiza contagens (`9` blocos, `12` andares, `23` ambientes) e valida `mapPosition` SVG completa. |
| `backend/tests/unit/crudAndScheduleModules.spec.ts` | Backend Test | `192 -> ~194` | Modificar | Adiciona spy/mock para `infrastructureRepository.findFloorWithBlockAndSiblingPositions` no teste isolado de `createEnvironment`. |
| `backend/tests/integration/crud.schedules.audit.spec.ts` | Backend Test | `157 -> ~175` | Modificar | Atualiza contagens (`9`/`12`/`23`) e verifica persistência de `mapPosition` SVG real ao criar sala `801`. |
| `backend/tests/integration/occupancy.agenda.spec.ts` | Backend Test | `130 -> ~145` | Modificar | Atualiza `summary.total` para `23` e valida retorno de `mapPosition` SVG em `208` e `b1-sec`/`lasp`. |
| `frontend/src/types/catalog.ts` | Frontend | `63 -> ~85` | Modificar | Adiciona `ScheduleConfigResponse`, `AcademicTimeSlotConfig` (`{ value, label }`) e `SimulationPresetConfig` (`{ time, label, hasPlayIcon }`). |
| `frontend/src/types/occupancy.ts` | Frontend | `120 -> ~135` | Modificar | Adiciona `EnvironmentMapPosition` em `EvaluatedEnvironmentDTO`. |
| `frontend/src/services/occupancyAgendaApi.ts` | Frontend | `34 -> ~45` | Modificar | Adiciona `fetchScheduleConfig()`. |
| `frontend/src/services/api.ts` | Frontend | `30 -> ~32` | Modificar | Reexporta `fetchScheduleConfig`. |
| `frontend/src/components/auth/loginModalPresets.ts` | Frontend | `53 -> ~60` | Modificar | Remove `OFFICIAL_CLASS_GROUPS` e isola credenciais demo exclusivamente sob `import.meta.env.DEV`. |
| `frontend/src/context/AuthContext.tsx` | Frontend | `125 -> ~145` | Modificar | Remove `OFFICIAL_CLASS_GROUPS`; consome `GET /api/v1/academic/catalog`, protege `localStorage` com `typeof localStorage !== 'undefined'` (Vitest Node) e expõe `availableClassGroups`. |
| `frontend/src/components/auth/LoginModalDialog.tsx` | Frontend | `163 -> ~172` | Modificar | Inicializa estado com `getInitialDemoCredentials()` e repassa `availableClassGroups`. |
| `frontend/src/components/auth/LoginCredentialsFields.tsx` | Frontend | `120 -> ~135` | Modificar | Exibe atalhos demo só em `DEV` e popula turmas com `availableClassGroups`. |
| `frontend/src/components/operations/OperationsRestrictedGuard.tsx` | Frontend | `33 -> 33` | Modificar | Remove e-mail literal `coord.es@unifio.edu.br` do botão em produção (`import.meta.env.DEV` ou rótulo neutro). |
| `frontend/src/pages/HistoryAndCrudPage.tsx` | Frontend | `167 -> ~169` | Modificar | `(T04)` Remove e-mail literal `coord.es@unifio.edu.br` do botão em produção; `(T05)` desestrutura `scheduleSlotOptions` de `useHistoryAndCrud(isAdmin)` (linhas 23–39) e repassa para `<AcademicCrudTab />` (linhas 155–164), mantendo `<= 175` linhas. |
| `frontend/src/components/map/MapFilterBar.tsx` | Frontend | `77 -> ~95` | Modificar | Consome `availableClassGroups` de `useAuth()` e aceita `dynamicBlockFilterKeys?: string[]` (filtrando apenas blocos ausentes de `FILTER_CHIPS`). |
| `frontend/src/constants/map/mapCameraAndUi.ts` | Frontend | `105 -> ~130` | Modificar | Parametriza `SIMULATION_PRESETS` com parser para `VITE_SIMULATION_PRESETS_JSON`. |
| `frontend/src/constants/map/index.ts` | Frontend | `33 -> ~38` | Modificar | Exporta `parseSimulationPresets` e `DEFAULT_SIMULATION_PRESETS`. |
| `frontend/src/components/map/useMapSearchAndGuide.ts` | Frontend | `86 -> ~104` | Modificar | Consulta `['schedule-config']` (`fetchScheduleConfig`) para presets dinâmicos e deriva `dynamicBlockFilterKeys` dos `spatialNodes`. |
| `frontend/src/pages/MapPage.tsx` | Frontend | `186 -> ~190` | Modificar | Propaga `simulationPresets` e `dynamicBlockFilterKeys` ao `MapFloatingHeader`. |
| `frontend/src/components/map/MapFloatingHeader.tsx` | Frontend | `189 -> ~194` | Modificar | Repassa `simulationPresets` e `dynamicBlockFilterKeys` opcionais ao popover/`MapFilterBar`. |
| `frontend/src/components/map/MapTimeSimulatorPopover.tsx` | Frontend | `124 -> ~135` | Modificar | Consome `simulationPresets` recebidos por prop com fallback seguro. |
| `frontend/src/components/history-crud/historyCrudConstants.ts` | Frontend | `77 -> ~115` | Modificar | Amplia `ScheduleTimeSlot` para `string`, parametriza parser/merge de slots `{ value, label }` e `VITE_SCHEDULE_SLOTS_JSON`. |
| `frontend/src/components/history-crud/useHistoryAndCrud.ts` | Frontend | `190 -> ~196` | Modificar | Consulta `['schedule-config']` e expõe `scheduleSlotOptions`. |
| `frontend/src/components/history-crud/AcademicCrudTab.tsx` | Frontend | `46 -> ~52` | Modificar | `(T05)` Recebe `scheduleSlotOptions` de `HistoryAndCrudPage` e repassa como `slotOptions` para `OfficialScheduleAllocationForm`. |
| `frontend/src/components/history-crud/OfficialScheduleAllocationForm.tsx` | Frontend | `148 -> ~187` | Modificar | `(T05)` Usa `slotOptions` dinâmicos (sincronizando `schedSlot` com `slotOptions[0]?.value`) e suporta opção `'CUSTOM'` (`input type="time"` com validação `customStart < customEnd`). |
| `frontend/src/constants/spatial/buildSpatialNodes.ts` | Frontend | `126 -> ~145` | Modificar | Consome `env.mapPosition` SVG da API diretamente, sem nós estáticos simulados. |
| `frontend/src/constants/spatial/spatialTypes.ts` | Frontend | `67 -> ~45` | Modificar | Remove `RawSpatialRoomDef` preservando `SpatialLandmarkInfo` e `toWorldCoords`. |
| `frontend/src/constants/spatial/centralBlocksRooms.ts` | Frontend | `172 -> 0` | Excluir | Remove coordenadas e salas estáticas simuladas dos Blocos 1–3. |
| `frontend/src/constants/spatial/campusContextRooms.ts` | Frontend | `167 -> 0` | Excluir | Remove coordenadas e os 11 pontos estáticos simulados do cliente. |
| `frontend/src/constants/spatial/block7Rooms.ts` | Frontend | `148 -> 0` | Excluir | Remove coordenadas estáticas simuladas do Bloco 7. |
| `frontend/src/constants/spatial/rawSpatialCatalog.ts` | Frontend | `11 -> 0` | Excluir | Remove agregador `RAW_SPATIAL_DEFINITIONS`. |
| `frontend/src/constants/spatial/index.ts` | Frontend | `14 -> ~8` | Modificar | Remove exports dos arquivos excluídos. |
| `frontend/src/constants/spatialDefinitions.ts` | Frontend | `10 -> ~7` | Modificar | Remove exports de `RAW_SPATIAL_DEFINITIONS` e `RawSpatialRoomDef`. |
| `frontend/src/constants/mapConfig.ts` | Frontend | `10 -> ~8` | Modificar | Remove reexportação de `RAW_SPATIAL_DEFINITIONS` e `RawSpatialRoomDef`. |
| `frontend/src/constants/map/mapBlockSvgTypes.ts` | Frontend | `64 -> ~60` | Modificar | Remove `roomCodes` obrigatórios das configurações visuais de blocos. |
| `frontend/src/constants/map/centralBlocksSvg.ts` | Frontend | `143 -> ~135` | Modificar | Remove listas fixas `roomCodes` mantendo apenas geometria SVG dos edifícios. |
| `frontend/src/constants/map/peripheralBlocksSvg.ts` | Frontend | `108 -> ~102` | Modificar | Remove listas fixas `roomCodes` mantendo apenas geometria SVG dos edifícios. |
| `frontend/src/components/map/MapBlocksLayer.tsx` | Frontend | `171 -> ~175` | Modificar | Renderiza nós dinamicamente por `blockFilterKey` e alinhamento de `blockOrigin`. |
| `frontend/src/components/CampusMap2D.tsx` | Frontend | `188 -> ~185` | Modificar | Remove import/export obsoleto de `RAW_SPATIAL_DEFINITIONS`. |
| `frontend/src/components/auth/__tests__/authAndConfigDynamic.spec.tsx` | Frontend Test | `0 -> ~170` | Criar | Valida em Node (`renderToStaticMarkup` + `QueryClient.setQueryData`) bloqueio de credenciais fora de `DEV`, turmas via `/academic/catalog`, `dynamicBlockFilterKeys` e presets/slots dinâmicos. |
| `frontend/src/components/map/__tests__/mapHudAccessibility.spec.tsx` | Frontend Test | `183 -> ~192` | Modificar | Atualiza mock `AuthContext` (`availableClassGroups`) e usa `mapPosition` SVG da API. |
| `frontend/src/constants/spatial/__tests__/spatialNodes.spec.ts` | Frontend Test | `188 -> ~195` | Modificar | Valida consumo direto de `mapPosition` + pontos físicos da API e rotas `360x800`/`1366x768`. |
| `frontend/src/constants/spatial/__tests__/dynamicSpatialNodes.spec.ts` | Frontend Test | `143 -> ~150` | Modificar | Substitui `RAW_SPATIAL_DEFINITIONS` por DTOs posicionados da API + nós sem `mapPosition`. |
| `frontend/src/components/map/__tests__/mapResponsiveAndCamera.spec.ts` | Frontend Test | `176 -> ~185` | Modificar | Substitui `RAW_SPATIAL_DEFINITIONS` por DTOs API com `mapPosition` (`210`, `b6-odonto`, `lasp`, `714`). |
| `frontend/src/components/operations/__tests__/operationsAndAgendaHelpers.spec.ts` | Frontend Test | `170 -> ~168` | Modificar | Remove asserção de `RAW_SPATIAL_DEFINITIONS` mantendo todas as demais checagens de barrels. |

---

## 4. Impacto em Schema, Contratos, Dependências e Infra
- **Prisma (`schema.prisma` / `seed.ts`):** Nenhuma alteração estrutural em `backend/prisma/schema.prisma` (a coluna `Environment.mapPosition Json?` já existe). `backend/prisma/seed/` passa a semear `9` blocos, `12` andares e `23` ambientes com coordenadas SVG reais (`npm run prisma:seed` idempotente com `cleanupSeedDatabase`).
- **API `/api/v1/*` & Socket.IO (`occupancy:updated`):**
  - Mantém 100% de retrocompatibilidade nos endpoints existentes (`/environments/occupancy`, `/academic/catalog`, `/blocks`, `/environments`, `/schedules`, `/operations/*`);
  - `EvaluatedEnvironmentDTO.mapPosition` passa a transportar coordenadas SVG reais (`originX`, `originY`, `rotationDeg`, `localX`, `localY`, `routeWaypoints`, `shortLabel`, `blockFilterKey`, `walkTime`, `sector`);
  - Adiciona rota pública somente leitura `GET /api/v1/schedules/config` retornando `{ timezone: 'America/Sao_Paulo', timeSlots: Array<{ value: string; label: string }>, simulationPresets: Array<{ time: string; label: string; hasPlayIcon: boolean }>, shiftTransitions, activeDaysOfWeek }`, consumida sob chave `['schedule-config']` no React Query.
- **Novas Dependências (`AGENTS.md` Regra 4):** Nenhuma (`backend/package.json` e `frontend/package.json` intocados).
- **Deploy (`Dockerfile`, `docker-compose.yml`, `nginx.conf`):** Sem alterações nos arquivos de container; em produção (`NODE_ENV=production`), `unifio-mapa-api` exige explicitamente `DATABASE_URL` e `JWT_SECRET` definidos no ambiente.

---

## 5. Estratégia de Verificação (Por Critério de Aceitação)

| CA | Tipo de Verificação | Comando / Roteiro Exato | O que será validado |
| :--- | :--- | :--- | :--- |
| CA-01 | Unitário Vitest (Backend) | `cd backend; npx vitest run tests/unit/spec011EnvAndScheduler.spec.ts` | `resolveEnvConfig` lança `Error` explícito quando `NODE_ENV=production` sem `JWT_SECRET` ou `DATABASE_URL` e aceita defaults fora de `production`. |
| CA-02 | Unitário Vitest + Integração API | `cd backend; npx vitest run tests/unit/spec011EnvAndScheduler.spec.ts tests/unit/shiftScheduler.spec.ts tests/unit/crudAndScheduleModules.spec.ts` | Turnos parametrizados, prazo padrão via `env.DEFAULT_OPERATION_DURATION_DAYS`, vigência dinâmica em `America/Sao_Paulo` (`31/12/2026 22:30 -03:00` -> `2026`, `2027` -> `2027`) e resposta `200` de `GET /api/v1/schedules/config`. |
| CA-03 | Seed + Integração PostgreSQL + Unitário | `cd backend; npm run prisma:seed; npx vitest run tests/unit/seedAbstraction.spec.ts tests/unit/spec011SpatialCrud.spec.ts tests/integration/crud.schedules.audit.spec.ts tests/integration/occupancy.agenda.spec.ts` | `9` blocos, `12` andares, `23` ambientes com `mapPosition` SVG completa, remoção de `{ x: 1, y: 1, width: 1, height: 1 }` no CRUD, preservação de `P2003` e arquivos do seed `<= 200` linhas. |
| CA-04 | Unitário Vitest + Build Vite + Varredura `dist/` | `cd frontend; npx vitest run src/components/auth/__tests__/authAndConfigDynamic.spec.tsx src/components/map/__tests__/mapHudAccessibility.spec.tsx; npm run build` + `Select-String` em `dist/assets/*.js` | Turmas dinâmicas de `/academic/catalog` (sem `OFFICIAL_CLASS_GROUPS`), modal sem preenchimento demo fora de `DEV` e zero credenciais (`Unifio@2026`, `coord.es@`, `carlos.mendes@`, `aluno.es@`) no bundle de produção. |
| CA-05 | Unitário/SSR Vitest + Build | `cd frontend; npx vitest run src/components/auth/__tests__/authAndConfigDynamic.spec.tsx` | Presets de simulação dinâmicos em `MapTimeSimulatorPopover` e alocação customizada `HH:mm-HH:mm` em `OfficialScheduleAllocationForm`. |
| CA-06 | Unitário Espacial Vitest (`360x800` / `1366x768`) | `cd frontend; npx vitest run src/constants/spatial/__tests__/spatialNodes.spec.ts src/constants/spatial/__tests__/dynamicSpatialNodes.spec.ts src/components/map/__tests__/mapResponsiveAndCamera.spec.ts` | Consumo direto de `mapPosition` e dos 11 pontos físicos da API, atualização dinâmica ao alterar coordenadas no DTO, zero arquivos estáticos simulados e bounding box seguro em `360x800` e `1366x768`. |
| CA-07 | Typecheck + Suítes Completas + Auditoria `<= 200` Linhas | `cd backend; npx tsc --noEmit; npm test; cd ../frontend; npx tsc --noEmit; npm test; npm run build` + auditoria PowerShell `> 200` linhas | Zero erros TS/build, 100% dos testes passando no backend e frontend e 100% dos arquivos `.ts`/`.tsx` `<= 200` linhas físicas. |

---

## 6. Riscos e Plano de Rollback

| Risco | Probabilidade | Impacto | Mitigação |
| :--- | :---: | :---: | :--- |
| Quebra de testes existentes (`crudAndScheduleModules`, `seedAbstraction`, `crud.schedules.audit`, `occupancy.agenda`, `mapHudAccessibility`, `spatialNodes`) por mudança de contagens/contratos | Alta (se não previstos) | Médio | Contagens e fixtures mapeadas explicitamente neste Plano e incluídas nos arquivos permitidos das respectivas tarefas `T02`, `T03`, `T04`, `T06` e `T07`. |
| Vazamento de credenciais demo no bundle `dist/` caso Vite não elimine referência de módulo | Média | Alto | Isolar todas as strings literais dentro de condicionais diretas `import.meta.env.DEV` em `loginModalPresets.ts` e validar `dist/assets/*.js` via `Select-String` no Checker de `T04` e `T07`. |
| Quebra de `P2003` (`spec006.regression.spec.ts`) ou falha em mocks unitários ao consultar `floor` em `createEnvironment` | Média | Médio | Quando `findFloorWithBlockAndSiblingPositions` retornar `null`, repassar `mapPosition: undefined` ao Prisma para disparar `P2003` naturalmente; spy/mock explícito nos testes unitários. |
| `CrudController.ts` (`191`), `infrastructureCrudService.ts` (`185`), `seedRunner.ts` (`198`), `MapPage.tsx` (`186`) ou `MapFloatingHeader.tsx` (`189`) excederem `200` linhas | Alta (se editados sem extração) | Alto | Extrair `crudSchemas.ts`, `environmentSpatialResolver.ts` e `spatialPositionsCatalog.ts`, usar cast conciso em `seedRunner.ts` e validar teto `<= 200` no Checker de cada tarefa. |
| Quebra de `tsc --noEmit` intermediária no frontend ao remover `OFFICIAL_CLASS_GROUPS` ou `RAW_SPATIAL_DEFINITIONS` antes de atualizar testes | Alta (se mal ordenado) | Médio | `T04` atualiza `mapHudAccessibility.spec.tsx` junto com `AuthContext.tsx`; `T06` mantém `RAW_SPATIAL_DEFINITIONS` fora de `buildSpatialNodes` enquanto atualiza os specs espaciais, e `T07` remove os arquivos legados e atualiza `operationsAndAgendaHelpers.spec.ts`. |

- **Rollback:** Como o `schema.prisma` não sofre alterações estruturais e nenhuma dependência é adicionada, o rollback é imediato via `git revert <commits_da_spec_011>` seguido de `cd backend; npm run prisma:seed; npx tsc --noEmit; npm test` e `cd frontend; npx tsc --noEmit; npm test; npm run build`.

---

## 7. Revisão Crítica Adversarial (Auditoria Pré-Execução)
- [x] Todos os arquivos, símbolos e rotas citados foram verificados no código real (`env.ts`, `shiftScheduler.ts`, `operationScopeValidator.ts`, `scheduleManagementService.ts`, `infrastructureCrudService.ts`, `CrudController.ts`, `seed/*.ts`, `loginModalPresets.ts`, `AuthContext.tsx`, `MapFilterBar.tsx`, `OfficialScheduleAllocationForm.tsx`, `buildSpatialNodes.ts`, `MapBlocksLayer.tsx`, e suítes `.spec.ts(x)`)?
- [x] Todos os arquivos consumidores/importadores (`mapHudAccessibility.spec.tsx`, `operationsAndAgendaHelpers.spec.ts`, `operationsSync.spec.ts`, `crudAndScheduleModules.spec.ts`, `techDebt.bugs.spec.ts`, `spec006.regression.spec.ts`) foram mapeados e protegidos?
- [x] Respeita `AGENTS.md` (`<= 200` linhas físicas em todos os arquivos novos/refatorados, sem dados fixos na UI, touch `>= 44x44px`, `100dvh`, zero novas dependências)?
- [x] Respeita `DOMAIN.md` (`RN01`–`RN12`, fuso `America/Sao_Paulo`, status efêmero, zero dados fakes)?
- [x] Nível de Confiança: `ALTA`
