# TASKS 011 — Dinamização de Turmas, Turnos, Variáveis de Ambiente e Coordenadas Espaciais via API/Banco

- **Spec:** [SPEC.md](./SPEC.md)
- **Plano:** [PLAN.md](./PLAN.md)
- **Status Global:** EM EXECUÇÃO

---

## Fila de Execução (Loop Engineering)

### [x] T01 — [BACKEND] Parametrizar `env.ts`, `shiftScheduler.ts`, Prazos/Vigências em `America/Sao_Paulo` e Expor `GET /schedules/config` (`#17` / `3.3`, `3.4`)
- **Depende de:** Nenhuma
- **CAs atendidos:** CA-01, CA-02, CA-07
- **Arquivos permitidos:**
  - `backend/src/config/academicShifts.ts`
  - `backend/src/config/env.ts`
  - `backend/src/websocket/shiftScheduler.ts`
  - `backend/src/utils/timezone.ts`
  - `backend/src/services/operations/operationScopeValidator.ts`
  - `backend/src/services/schedules/scheduleManagementService.ts`
  - `backend/src/services/schedules/index.ts`
  - `backend/src/services/ScheduleService.ts`
  - `backend/src/controllers/ScheduleController.ts`
  - `backend/src/routes/index.ts`
  - `backend/tests/unit/spec011EnvAndScheduler.spec.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/package.json`, `backend/prisma/schema.prisma`
- **O que fazer:**
  1. Criar `backend/src/config/academicShifts.ts` (`<= 140` linhas): definir interfaces `ShiftTransitionDefinition` (`{ actionType: string; description: string }`), `AcademicTimeSlotDefinition` (`{ value: string; label: string }` — ex.: `{ value: '19:15-20:55', label: '1º Horário (19:15 às 20:55)' }`, validando `value` no padrão `HH:mm-HH:mm` com início < término) e `SimulationPresetDefinition` (`{ time: string; label: string; hasPlayIcon: boolean }`), defaults oficiais UNIFIO (`19:15`, `20:55`, `21:10`, `22:50`, dias `[1..6]`, slots `19:15-20:55` / `21:10-22:50`, presets `19:30` / `21:00` / `21:30` / `23:00`) e parsers validados com Zod (`parseShiftTransitionsEnv`, `parseActiveDaysEnv`, `parseAcademicSlotsEnv`, `parseSimulationPresetsEnv`).
  2. Refatorar `backend/src/config/env.ts` (`<= 120` linhas): exportar `resolveEnvConfig(rawEnv = process.env)` e `env = resolveEnvConfig()`. Em `NODE_ENV === 'production'`, exigir `DATABASE_URL` e `JWT_SECRET` preenchidos (lançando `Error` explícito quando ausentes/vazios, sem fallback inseguro); fora de `production`, preservar defaults locais para DX/testes. `resolveEnvConfig(rawEnv)` deve ler explicitamente `rawEnv.DEFAULT_OPERATION_DURATION_DAYS` (inteiro `1..365`, default `7`), `rawEnv.DEFAULT_SCHEDULE_VALID_FROM` / `rawEnv.DEFAULT_SCHEDULE_VALID_UNTIL` (opcionais), `rawEnv.SHIFT_TRANSITIONS_JSON`, `rawEnv.SHIFT_ACTIVE_DAYS`, `rawEnv.ACADEMIC_SLOTS_JSON` e `rawEnv.SIMULATION_PRESETS_JSON`, expondo-as tipadas em `env.DEFAULT_OPERATION_DURATION_DAYS`, `env.DEFAULT_SCHEDULE_VALID_FROM`, `env.DEFAULT_SCHEDULE_VALID_UNTIL`, `env.SHIFT_TRANSITIONS`, `env.SHIFT_ACTIVE_DAYS`, `env.ACADEMIC_TIME_SLOTS` e `env.SIMULATION_PRESETS`.
  3. Em `backend/src/utils/timezone.ts` (`<= 190` linhas): exportar `buildSaoPauloYearBounds(referenceAt?: Date | string)` extraindo `year` via `extractSaoPauloParts` e retornando `{ year, validFrom, validUntil }` para `01/01 00:00:00.000-03:00` até `31/12 23:59:59.999-03:00`.
  4. Em `backend/src/websocket/shiftScheduler.ts` (`<= 120` linhas): remover `SHIFT_TRANSITION_TIMES` fixo; aceitar `ShiftSchedulerOptions` (`transitions`, `activeDaysOfWeek`, `intervalMs`) usando `env.SHIFT_TRANSITIONS` / `env.SHIFT_ACTIVE_DAYS` como padrão, resetar `lastTriggeredKey` ao iniciar e exportar `stopShiftTransitionScheduler()`.
  5. Em `backend/src/services/operations/operationScopeValidator.ts` (`<= 195` linhas): substituir o literal `7` na linha `24` por `env.DEFAULT_OPERATION_DURATION_DAYS`.
  6. Em `backend/src/services/schedules/scheduleManagementService.ts` (`<= 155` linhas), `schedules/index.ts` e `ScheduleService.ts` (`<= 45` linhas): remover `DEFAULT_VALID_FROM_ISO` e `DEFAULT_VALID_UNTIL_ISO` fixos em `2026`; resolver vigência padrão usando `env.DEFAULT_SCHEDULE_VALID_FROM` / `env.DEFAULT_SCHEDULE_VALID_UNTIL` quando configurados ou `buildSaoPauloYearBounds(referenceAt)` dinamicamente em `America/Sao_Paulo`, preservando `INVALID_SCHEDULE_VALIDITY` (`400`) quando datas explícitas inválidas forem enviadas, e expor `getScheduleConfig()` retornando `{ timezone: 'America/Sao_Paulo', timeSlots: env.ACADEMIC_TIME_SLOTS, simulationPresets: env.SIMULATION_PRESETS, shiftTransitions: env.SHIFT_TRANSITIONS, activeDaysOfWeek: env.SHIFT_ACTIVE_DAYS }`, onde cada item de `timeSlots` tem o formato `{ value: string; label: string }` (ex.: `{ value: '19:15-20:55', label: '1º Horário (19:15 às 20:55)' }`) e cada item de `simulationPresets` tem `{ time: string; label: string; hasPlayIcon: boolean }`.
  7. Em `backend/src/controllers/ScheduleController.ts` e `backend/src/routes/index.ts` (`<= 130` linhas cada): adicionar `getScheduleConfig` delegando a `scheduleService.getScheduleConfig()` e registrar rota pública `GET /api/v1/schedules/config`.
  8. Criar `backend/tests/unit/spec011EnvAndScheduler.spec.ts` (`<= 185` linhas) testando `resolveEnvConfig` em `NODE_ENV=production` sem `JWT_SECRET`/`DATABASE_URL`, leitura das chaves `SHIFT_TRANSITIONS_JSON`, `SHIFT_ACTIVE_DAYS`, `ACADEMIC_SLOTS_JSON` e `SIMULATION_PRESETS_JSON` em `resolveEnvConfig`, `shiftScheduler` com horários customizados e `stopShiftTransitionScheduler`, `DEFAULT_OPERATION_DURATION_DAYS`, `buildSaoPauloYearBounds` em `2026-12-31T22:30:00-03:00` (`2027-01-01T01:30:00Z` -> `2026`) e `2027-02-01` (`2027`), além de `GET /api/v1/schedules/config` com `timeSlots: [{ value, label }]` e `simulationPresets: [{ time, label, hasPlayIcon }]`.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npx vitest run tests/unit/spec011EnvAndScheduler.spec.ts tests/unit/shiftScheduler.spec.ts tests/unit/timezone.spec.ts tests/unit/crudAndScheduleModules.spec.ts tests/unit/operationModules.spec.ts; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src,prisma -Include *.ts -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `feat(backend): parametriza env seguro em producao, turnos, prazos e vigencias dinamicas em America/Sao_Paulo`

---

### [x] T02 — [BACKEND] Remover Placeholder de `CrudService`, Resolver `mapPosition` SVG Real no CRUD e Tipar DTO Espacial (`#18` / `3.1`)
- **Depende de:** T01
- **CAs atendidos:** CA-03, CA-07
- **Arquivos permitidos:**
  - `backend/src/types/occupancy.types.ts`
  - `backend/src/services/occupancy/occupancyPrecedenceEvaluator.ts`
  - `backend/src/services/crud/environmentSpatialResolver.ts`
  - `backend/src/repositories/infrastructure.repository.ts`
  - `backend/src/services/crud/infrastructureCrudService.ts`
  - `backend/src/controllers/crudSchemas.ts`
  - `backend/src/controllers/CrudController.ts`
  - `backend/tests/unit/crudAndScheduleModules.spec.ts`
  - `backend/tests/unit/spec011SpatialCrud.spec.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/package.json`, `backend/prisma/schema.prisma`
- **O que fazer:**
  1. Em `backend/src/types/occupancy.types.ts` (`<= 190` linhas) e `occupancyPrecedenceEvaluator.ts` (`<= 155` linhas): declarar `EnvironmentMapPositionDTO` (`originX`, `originY`, `rotationDeg`, `localX`, `localY`, `routeWaypoints?`, `shortLabel?`, `blockFilterKey?`, `walkTime?`, `sector?`) e tipar `EvaluatedEnvironmentDTO.mapPosition` como `EnvironmentMapPositionDTO | Record<string, unknown> | null`.
  2. Criar `backend/src/services/crud/environmentSpatialResolver.ts` (`<= 175` linhas): módulo puro contendo âncoras SVG oficiais (`1`–`7`, `CONVIVENCIA`, `LASP`, blocos inéditos `8+`), `isValidSvgMapPosition()` e `resolveEnvironmentMapPosition()` calculando posição local livre de colisão (`>= 38px`) e `routeWaypoints` válidas quando `mapPosition` for omitido no CRUD.
  3. Em `backend/src/repositories/infrastructure.repository.ts` (`<= 165` linhas): remover `?? { x: 1, y: 1, width: 1, height: 1 }` da linha `116` (omitindo/usando `undefined` quando não informada) e adicionar `findFloorWithBlockAndSiblingPositions(floorId: string)` consultando `prisma.floor.findUnique` com `environments: { select: { code: true, mapPosition: true } }` e `block: { include: { floors: { include: { environments: { select: { code: true, mapPosition: true } } } } } }`, carregando os ambientes irmãos de todos os andares do mesmo bloco (ex.: Bloco 7 `levels 0..3`).
  4. Em `backend/src/services/crud/infrastructureCrudService.ts` (`<= 195` linhas): remover `?? { x: 1, y: 1, width: 1, height: 1 }` da linha `141`; ao criar ambiente sem `data.mapPosition`, consultar `findFloorWithBlockAndSiblingPositions(data.floorId)` — se encontrado, coletar todos os ambientes irmãos do bloco via `floor.block?.floors ? floor.block.floors.flatMap((f) => f.environments ?? []) : floor.environments ?? []` (mantendo o fallback `floor.environments ?? []` para preservar o stub `FLOOR_3_0` em `crudAndScheduleModules.spec.ts:28` e evitar colisões `< 38px` entre salas cadastradas em andares diferentes do Bloco 7 `levels 0..3`) e resolver `mapPosition` SVG real via `resolveEnvironmentMapPosition`; se `null`, repassar `mapPosition: undefined` ao repositório para preservar erro Prisma `P2003` (`400 FOREIGN_KEY_VIOLATION`).
  5. Criar `backend/src/controllers/crudSchemas.ts` (`<= 80` linhas) extraindo os schemas Zod de `CrudController.ts` e adicionando `mapPosition` opcional em `createEnvironmentSchema`; atualizar `backend/src/controllers/CrudController.ts` (`<= 160` linhas) para importar `crudSchemas.ts`.
  6. Atualizar `backend/tests/unit/crudAndScheduleModules.spec.ts` (`192 -> ~194` linhas, `<= 200`) adicionando `vi.spyOn(infrastructureRepository, 'findFloorWithBlockAndSiblingPositions').mockResolvedValue({ ...FLOOR_3_0, environments: [] } as never)` no teste de `infrastructureCrudService` (linhas `63–81`), evitando atingir o Prisma real e exercitando o fallback `floor.environments ?? []` quando `block.floors` está ausente.
  7. Criar `backend/tests/unit/spec011SpatialCrud.spec.ts` (`<= 175` linhas) validando `environmentSpatialResolver`, ausência total de `{ x: 1, y: 1, width: 1, height: 1 }`, preservação de `mapPosition` explícito, resolução sem colisão (`>= 38px`) considerando irmãos em outros andares do Bloco 7 (`levels 0..3` via `block.floors` -> `flatMap`) e em blocos inéditos (`8`), além de fallback `undefined` quando `floorId` não existir.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npx vitest run tests/unit/spec011SpatialCrud.spec.ts tests/unit/crudAndScheduleModules.spec.ts; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Select-String -Path src/services/crud/infrastructureCrudService.ts,src/repositories/infrastructure.repository.ts -Pattern "width:\s*1,\s*height:\s*1") { throw "Placeholder { x: 1, y: 1, width: 1, height: 1 } residual" }; Get-ChildItem -Path src,prisma -Include *.ts -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(backend): remove placeholder de mapPosition no CRUD e resolve coordenadas SVG reais`

---

### [x] T03 — [BACKEND] Persistir Coordenadas SVG Reais (`mapPosition` + Waypoints) e os 11 Pontos Físicos no Seed PostgreSQL (`#18` / `3.1`, `3.5`)
- **Depende de:** T02
- **CAs atendidos:** CA-03, CA-07
- **Arquivos permitidos:**
  - `backend/prisma/seed/types.ts`
  - `backend/prisma/seed/spatialPositionsCatalog.ts`
  - `backend/prisma/seed/infrastructureCatalog.ts`
  - `backend/prisma/seed/seedRunner.ts`
  - `backend/prisma/seed/index.ts`
  - `backend/tests/unit/seedAbstraction.spec.ts`
  - `backend/tests/integration/crud.schedules.audit.spec.ts`
  - `backend/tests/integration/occupancy.agenda.spec.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/package.json`, `backend/prisma/schema.prisma`
- **O que fazer:**
  1. Em `backend/prisma/seed/types.ts` (`<= 150` linhas): atualizar `SeedEnvironmentMapPosition` para o contrato completo `{ originX, originY, rotationDeg, localX, localY, routeWaypoints: Array<[number, number]>, shortLabel, blockFilterKey, walkTime, sector }`.
  2. Criar `backend/prisma/seed/spatialPositionsCatalog.ts` (`<= 175` linhas): definir origens SVG e waypoints compartilhados dos setores (`Bloco 1`..`Bloco 7`, `Convivência`, `LASP`) e exportar `SPATIAL_POSITION_BY_CODE` cobrindo todas as **12 salas acadêmicas** e os **11 pontos físicos** (`b1-sec`, `b3-anfiteatro`, `b3-apoio`, `b4-biblio`, `b4-402`, `b5-lab`, `b5-502`, `giovanelli`, `b6-odonto`, `b6-602`, `lasp`) com as coordenadas SVG exatas do campus.
  3. Em `backend/prisma/seed/infrastructureCatalog.ts` (`<= 175` linhas): ampliar `SEED_BLOCKS` para **9 blocos** (`1`, `2`, `3`, `4`, `5`, `6`, `7`, `CONVIVENCIA`, `LASP`), `SEED_FLOORS` para **12 andares** (adicionando térreo de `4`, `5`, `6`, `CONVIVENCIA`, `LASP`) e `SEED_ENVIRONMENTS` para **23 ambientes** (12 salas + 11 pontos físicos com tipos reais `CLASSROOM`/`LABORATORY`/`AUDITORIUM`/`OTHER` e `mapPosition: SPATIAL_POSITION_BY_CODE[code]`).
  4. Em `backend/prisma/seed/seedRunner.ts` (`<= 200` linhas — manter `<= 198`) e `backend/prisma/seed/index.ts`: usar `Prisma.InputJsonValue` ao gravar `env.mapPosition` e reexportar `SPATIAL_POSITION_BY_CODE`.
  5. Atualizar `backend/tests/unit/seedAbstraction.spec.ts` (`<= 175` linhas), `backend/tests/integration/crud.schedules.audit.spec.ts` (`<= 180` linhas) e `backend/tests/integration/occupancy.agenda.spec.ts` (`<= 150` linhas) para as novas contagens oficiais (`9` blocos, `12` andares, `23` ambientes), validando que todos os 23 ambientes possuem `originX`, `originY`, `rotationDeg`, `localX`, `localY` e `routeWaypoints` persistidos e que novas salas criadas via CRUD (`801`) gravam `mapPosition` SVG válida.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run prisma:seed; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src,prisma -Include *.ts -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `feat(backend): persiste 11 pontos fisicos e coordenadas SVG reais com waypoints no seed PostgreSQL`

---

### [x] T04 — [FRONTEND] Consumir Turmas de `GET /academic/catalog` e Restringir Credenciais Demo a `import.meta.env.DEV` (`#16` / `3.2`)
- **Depende de:** T01
- **CAs atendidos:** CA-04, CA-07
- **Arquivos permitidos:**
  - `frontend/src/components/auth/loginModalPresets.ts`
  - `frontend/src/context/AuthContext.tsx`
  - `frontend/src/components/auth/LoginModalDialog.tsx`
  - `frontend/src/components/auth/LoginCredentialsFields.tsx`
  - `frontend/src/components/operations/OperationsRestrictedGuard.tsx`
  - `frontend/src/pages/HistoryAndCrudPage.tsx`
  - `frontend/src/components/map/MapFilterBar.tsx`
  - `frontend/src/components/map/__tests__/mapHudAccessibility.spec.tsx`
  - `frontend/src/components/auth/__tests__/authAndConfigDynamic.spec.tsx`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Em `frontend/src/components/auth/loginModalPresets.ts` (`<= 70` linhas): **remover** `OFFICIAL_CLASS_GROUPS`; restringir `DEMO_LOGIN_PROFILES` e `getInitialDemoCredentials()` estritamente a `import.meta.env.DEV` (retornando `[]` e `{ email: '', password: '' }` quando `import.meta.env.DEV` for `false`, sem exportar nenhuma constante literal de e-mail/senha demo no topo do módulo); exportar `isDemoModeEnabled()`.
  2. Em `frontend/src/context/AuthContext.tsx` (`<= 155` linhas): remover `export { OFFICIAL_CLASS_GROUPS }`; proteger todos os acessos a `localStorage` (`AuthContext.tsx:34,42`) com `typeof localStorage !== 'undefined'` (compatibilidade obrigatória com `environment: 'node'` em `frontend/vitest.config.ts:5`); consultar `useQuery({ queryKey: ['academic-catalog'], queryFn: fetchAcademicCatalog, staleTime: 60_000 })` para derivar `availableClassGroups` (nomes únicos ordenados de `catalog.classGroups`), sincronizar `studentClassGroup` com o catálogo quando não houver escolha salva no `localStorage`, e passar `availableClassGroups` ao `LoginModalDialog`.
  3. Em `LoginModalDialog.tsx` (`<= 175` linhas) e `LoginCredentialsFields.tsx` (`<= 140` linhas): iniciar `email` e `password` com `getInitialDemoCredentials()`; exibir bloco `"Preenchimento Rápido"` apenas quando `isDemoModeEnabled() && DEMO_LOGIN_PROFILES.length > 0`; popular o `<select id="student-term-select">` com `availableClassGroups` (exibido quando não estiver preenchido com perfil docente/admin em DEV). Em `OperationsRestrictedGuard.tsx` (`33` linhas) e `HistoryAndCrudPage.tsx` (`167` linhas): substituir o texto `"Autenticar como Admin (`coord.es@unifio.edu.br`)"` por `"Autenticar como Administrador (Coordenação)"` para evitar vazamento do e-mail administrativo no bundle de produção.
  4. Em `frontend/src/components/map/MapFilterBar.tsx` (`<= 100` linhas): remover import de `OFFICIAL_CLASS_GROUPS`, consumir `availableClassGroups` via `useAuth()` (preservando `studentClassGroup` no `<select>` durante carregamento) e adicionar a prop opcional `dynamicBlockFilterKeys?: string[]` em `MapFilterBarProps`, renderizando chips extras (com `aria-pressed` e `min-h-[44px]`) apenas para blocos presentes em `dynamicBlockFilterKeys` que estejam ausentes de `FILTER_CHIPS`.
  5. Atualizar mock de `AuthContext` em `frontend/src/components/map/__tests__/mapHudAccessibility.spec.tsx` (`<= 195` linhas) para expor `availableClassGroups` (removendo import de `OFFICIAL_CLASS_GROUPS`) e criar `frontend/src/components/auth/__tests__/authAndConfigDynamic.spec.tsx` (`<= 165` linhas) utilizando estritamente `renderToStaticMarkup` (`react-dom/server`) e `QueryClient.setQueryData(['academic-catalog'], ...)` — sem depender de `jsdom`, DOM ou `localStorage` globais (`environment: 'node'` em `frontend/vitest.config.ts:5`) — validando ausência de credenciais fora de `DEV`, renderização SSR segura de `AuthProvider`, preenchimento dinâmico das turmas vindas do catálogo e exibição de chips `dynamicBlockFilterKeys` em `MapFilterBar`.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Select-String -Path dist/assets/*.js -Pattern "Unifio@2026|coord\.es@unifio\.edu\.br|carlos\.mendes@unifio\.edu\.br|aluno\.es@unifio\.edu\.br") { throw "Credencial demo vazou no bundle de producao dist/" }; if (Select-String -Path src/context/AuthContext.tsx,src/components/auth/loginModalPresets.ts,src/components/map/MapFilterBar.tsx -Pattern "OFFICIAL_CLASS_GROUPS") { throw "OFFICIAL_CLASS_GROUPS residual" }; Get-ChildItem -Path src -Include *.ts,*.tsx -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `feat(frontend): carrega turmas da API no AuthContext/MapFilterBar e restringe credenciais demo a DEV`

---

### [ ] T05 — [FRONTEND] Parametrizar Presets de Simulação e Slots de Grade via `/schedules/config` e Horário Personalizado (`#16` / `3.3`)
- **Depende de:** T01, T04
- **CAs atendidos:** CA-05, CA-07
- **Arquivos permitidos:**
  - `frontend/src/types/catalog.ts`
  - `frontend/src/services/occupancyAgendaApi.ts`
  - `frontend/src/services/api.ts`
  - `frontend/src/constants/map/mapCameraAndUi.ts`
  - `frontend/src/constants/map/index.ts`
  - `frontend/src/components/map/useMapSearchAndGuide.ts`
  - `frontend/src/pages/MapPage.tsx`
  - `frontend/src/components/map/MapFloatingHeader.tsx`
  - `frontend/src/components/map/MapTimeSimulatorPopover.tsx`
  - `frontend/src/components/history-crud/historyCrudConstants.ts`
  - `frontend/src/components/history-crud/useHistoryAndCrud.ts`
  - `frontend/src/pages/HistoryAndCrudPage.tsx`
  - `frontend/src/components/history-crud/AcademicCrudTab.tsx`
  - `frontend/src/components/history-crud/OfficialScheduleAllocationForm.tsx`
  - `frontend/src/components/auth/__tests__/authAndConfigDynamic.spec.tsx`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Em `frontend/src/types/catalog.ts` (`<= 95` linhas), `occupancyAgendaApi.ts` (`<= 50` linhas) e `api.ts` (`<= 35` linhas): alinhar os contratos idênticos a `GET /api/v1/schedules/config` (`T01`), definindo `AcademicTimeSlotConfig` (`{ value: string; label: string }` — ex.: `{ value: '19:15-20:55', label: '1º Horário (19:15 às 20:55)' }`), `SimulationPresetConfig` (`{ time: string; label: string; hasPlayIcon: boolean }`) e `ScheduleConfigResponse` (`{ timezone: string; timeSlots: AcademicTimeSlotConfig[]; simulationPresets: SimulationPresetConfig[]; shiftTransitions: Record<string, { actionType: string; description: string }>; activeDaysOfWeek: number[] }`), e implementar `fetchScheduleConfig()`.
  2. Em `frontend/src/constants/map/mapCameraAndUi.ts` (`<= 135` linhas) e `constants/map/index.ts` (`<= 40` linhas): exportar `DEFAULT_SIMULATION_PRESETS` e `parseSimulationPresets(rawJson?)` lendo `import.meta.env.VITE_SIMULATION_PRESETS_JSON` (mantendo `SIMULATION_PRESETS` como fallback compatível para `operationsAndAgendaHelpers.spec.ts`).
  3. Em `useMapSearchAndGuide.ts` (`<= 105` linhas), `MapPage.tsx` (`<= 192` linhas), `MapFloatingHeader.tsx` (`<= 196` linhas) e `MapTimeSimulatorPopover.tsx` (`<= 140` linhas): consultar `useQuery({ queryKey: ['schedule-config'], queryFn: fetchScheduleConfig, staleTime: 300_000 })` dentro de `useMapSearchAndGuide`, derivar `simulationPresets` e `dynamicBlockFilterKeys` (chaves `node.blockFilterKey` distintas de `spatialNodes` ausentes de `FILTER_CHIPS`), e propagar ambos opcionalmente por prop via `MapPage.tsx` -> `MapFloatingHeader.tsx` -> `MapTimeSimulatorPopover` (`simulationPresets`) e `MapFilterBar` (`dynamicBlockFilterKeys`, prop já preparada na `T04`), mantendo fallbacks seguros em testes SSR sem `QueryClientProvider` e preservando `min-h-[44px]`.
  4. Em `frontend/src/components/history-crud/historyCrudConstants.ts` (`<= 120` linhas): ampliar `ScheduleTimeSlot` para `string`, criar `parseScheduleSlotOptions(rawJson?)` (`VITE_SCHEDULE_SLOTS_JSON`) e `mergeScheduleSlotOptions(apiSlots?: AcademicTimeSlotConfig[])` consumindo o formato `{ value: string; label: string }` idêntico ao retornado por `GET /api/v1/schedules/config` (`T01`), mantendo `UNIFIO_SCHEDULE_SLOT_OPTIONS` como default parametrizável.
  5. Em `useHistoryAndCrud.ts` (`<= 198` linhas), `HistoryAndCrudPage.tsx` (`167 -> ~169` linhas, `<= 175`), `AcademicCrudTab.tsx` (`<= 55` linhas) e `OfficialScheduleAllocationForm.tsx` (`<= 195` linhas):
     - `useHistoryAndCrud.ts`: consultar `useQuery({ queryKey: ['schedule-config'], queryFn: fetchScheduleConfig, staleTime: 300_000 })`, derivar e retornar `scheduleSlotOptions = mergeScheduleSlotOptions(scheduleConfig?.timeSlots)` (mantendo `useQuery` concisos para permanecer `<= 198` linhas);
     - `HistoryAndCrudPage.tsx`: desestruturar `scheduleSlotOptions` do retorno de `useHistoryAndCrud(isAdmin)` (linhas `23–39`) e repassar `scheduleSlotOptions={scheduleSlotOptions}` para `<AcademicCrudTab />` (linhas `155–164`);
     - `AcademicCrudTab.tsx`: receber `scheduleSlotOptions?: AcademicTimeSlotConfig[]` em `AcademicCrudTabProps` e repassar `slotOptions={scheduleSlotOptions}` para `<OfficialScheduleAllocationForm />`;
     - `OfficialScheduleAllocationForm.tsx`: aceitar `slotOptions?: AcademicTimeSlotConfig[]` (fallback `UNIFIO_SCHEDULE_SLOT_OPTIONS`), inicializar `schedSlot` com `slotOptions[0]?.value ?? '19:15-20:55'` e sincronizar via `useEffect` para `slotOptions[0]?.value ?? 'CUSTOM'` sempre que `schedSlot !== 'CUSTOM'` e os slots dinâmicos de `/schedules/config` não incluírem o valor atual (ex.: turnos matutinos sem `'19:15-20:55'`); incluir opção `'CUSTOM'` ("Horário Personalizado (HH:mm - HH:mm)") com dois inputs `<input type="time">` (`customStart`, `customEnd`), validando explicitamente `customStart < customEnd` antes de chamar `onCreateSchedule` (exibindo alerta `role="alert"` se `customStart >= customEnd` ou ausentes, e enviando `slot: \`\${customStart}-\${customEnd}\`` quando válido).
  6. Estender `frontend/src/components/auth/__tests__/authAndConfigDynamic.spec.tsx` (`<= 195` linhas) em ambiente Node (`renderToStaticMarkup` + `QueryClient.setQueryData`, sem DOM/`jsdom`) validando `parseSimulationPresets`, `mergeScheduleSlotOptions` (`{ value, label }`), propagação de `dynamicBlockFilterKeys` em `MapFloatingHeader`/`MapFilterBar`, sincronização de `schedSlot` com `slotOptions[0]?.value` quando `'19:15-20:55'` estiver ausente e renderização de presets/slots customizados e `'CUSTOM'` em `MapTimeSimulatorPopover` e `OfficialScheduleAllocationForm`.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src -Include *.ts,*.tsx -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `feat(frontend): parametriza presets de simulacao e slots da grade via schedules/config`

---

### [ ] T06 — [FRONTEND] Consumir `mapPosition` SVG e Pontos Físicos da API em `buildSpatialNodes.ts` e `MapBlocksLayer.tsx` (`#19` / `3.1`)
- **Depende de:** T02, T03, T04
- **CAs atendidos:** CA-06, CA-07
- **Arquivos permitidos:**
  - `frontend/src/types/occupancy.ts`
  - `frontend/src/constants/spatial/buildSpatialNodes.ts`
  - `frontend/src/constants/map/mapBlockSvgTypes.ts`
  - `frontend/src/constants/map/centralBlocksSvg.ts`
  - `frontend/src/constants/map/peripheralBlocksSvg.ts`
  - `frontend/src/components/map/MapBlocksLayer.tsx`
  - `frontend/src/constants/spatial/__tests__/spatialNodes.spec.ts`
  - `frontend/src/constants/spatial/__tests__/dynamicSpatialNodes.spec.ts`
  - `frontend/src/components/map/__tests__/mapResponsiveAndCamera.spec.ts`
  - `frontend/src/components/map/__tests__/mapHudAccessibility.spec.tsx`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Em `frontend/src/types/occupancy.ts` (`<= 140` linhas): exportar `EnvironmentMapPosition` (`originX`, `originY`, `rotationDeg`, `localX`, `localY`, `routeWaypoints?`, `shortLabel?`, `blockFilterKey?`, `walkTime?`, `sector?`) e tipar `EvaluatedEnvironmentDTO.mapPosition` como `EnvironmentMapPosition | Record<string, unknown> | null`.
  2. Refatorar `frontend/src/constants/spatial/buildSpatialNodes.ts` (`<= 150` linhas): remover dependência de `RAW_SPATIAL_DEFINITIONS` e qualquer fabricação de nós estáticos simulados (`buildFallbackSpatialLandmark`); implementar `hasSvgMapPosition()` e `buildApiPositionedLandmark()` construindo cada nó diretamente a partir de `env.mapPosition` da API (`originX`, `originY`, `rotationDeg`, `localX`, `localY`, `routeWaypoints`, `shortLabel`, `blockFilterKey`, `walkTime`, `sector`), registrando `localCenter` em `occupiedByBlock` antes de posicionar nós sem `mapPosition` SVG via `buildDynamicSpatialLandmark`.
  3. Em `mapBlockSvgTypes.ts` (adicionando `origin: [number, number, number]` ao `CampusBlockSvgConfig` via `getBlockAnchorMeta`), `centralBlocksSvg.ts`, `peripheralBlocksSvg.ts` e `MapBlocksLayer.tsx` (`<= 180` linhas cada): remover dependência de listas fixas `roomCodes` para renderização de salas; em `MapBlocksLayer.tsx`, filtrar e renderizar nós dinamicamente por `node.blockFilterKey === block.blockFilterKey` quando `node.blockOrigin` coincidir com `block.origin`, enviando nós de blocos inéditos ou com `blockOrigin` customizado para `<g id="group-dynamic-blocks">`.
  4. Atualizar `spatialNodes.spec.ts`, `dynamicSpatialNodes.spec.ts`, `mapResponsiveAndCamera.spec.ts` e `mapHudAccessibility.spec.tsx` (`<= 195` linhas cada) para fornecer `EvaluatedEnvironmentDTO` com `mapPosition` SVG da API (incluindo pontos físicos `b1-sec`, `b6-odonto`, `lasp`, alteração dinâmica de coordenadas provando ausência de hardcode e enquadramento de rotas em `360x800` e `1366x768`).
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src -Include *.ts,*.tsx -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `feat(frontend): consome mapPosition SVG e pontos fisicos diretamente da API no mapa vetorial`

---

### [ ] T07 — [FRONTEND] Remover Catálogos Espaciais Estáticos Obsoletos, Validar Build Sem Credenciais e Auditar Teto `<= 200` Linhas (`#16`, `#19`)
- **Depende de:** T05, T06
- **CAs atendidos:** CA-04, CA-05, CA-06, CA-07
- **Arquivos permitidos:**
  - `frontend/src/constants/spatial/centralBlocksRooms.ts`
  - `frontend/src/constants/spatial/campusContextRooms.ts`
  - `frontend/src/constants/spatial/block7Rooms.ts`
  - `frontend/src/constants/spatial/rawSpatialCatalog.ts`
  - `frontend/src/constants/spatial/spatialTypes.ts`
  - `frontend/src/constants/spatial/index.ts`
  - `frontend/src/constants/spatialDefinitions.ts`
  - `frontend/src/constants/mapConfig.ts`
  - `frontend/src/components/CampusMap2D.tsx`
  - `frontend/src/components/operations/__tests__/operationsAndAgendaHelpers.spec.ts`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Excluir os 4 catálogos estáticos obsoletos: `centralBlocksRooms.ts`, `campusContextRooms.ts`, `block7Rooms.ts` e `rawSpatialCatalog.ts`.
  2. Limpar `spatialTypes.ts`, `spatial/index.ts`, `spatialDefinitions.ts`, `mapConfig.ts` e `CampusMap2D.tsx` removendo `RawSpatialRoomDef`, `RAW_SPATIAL_DEFINITIONS` e reexportações órfãs (mantendo `buildSpatialNodes`, `toWorldCoords`, `SpatialLandmarkInfo`, `CampusMap2DHandle` e barrels de compatibilidade intactos, todos `<= 185` linhas).
  3. Atualizar `operationsAndAgendaHelpers.spec.ts` (`<= 170` linhas) removendo a linha que validava `RAW_SPATIAL_DEFINITIONS`.
  4. Executar validação final completa: `npx tsc --noEmit`, `npm test`, `npm run build`, verificação de ausência de credenciais demo no bundle `dist/assets/*.js` e auditoria global de contagem de linhas `<= 200` em todo `frontend/src`.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Select-String -Path dist/assets/*.js -Pattern "Unifio@2026|coord\.es@unifio\.edu\.br|carlos\.mendes@unifio\.edu\.br|aluno\.es@unifio\.edu\.br") { throw "Credencial demo encontrada no bundle de producao" }; if (Get-ChildItem -Path src -Include *.ts,*.tsx -Recurse -File | Select-String -Pattern "RAW_SPATIAL_DEFINITIONS") { throw "RAW_SPATIAL_DEFINITIONS residual encontrado" }; Get-ChildItem -Path src -Include *.ts,*.tsx -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(frontend): remove catalogos espaciais estaticos obsoletos e conclui auditoria de producao`
