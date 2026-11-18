# TASKS 009 — Decomposição de Páginas, Contextos e Hooks Acima de 200 Linhas no Frontend e Desacoplamento de Apresentação

- **Spec:** [SPEC.md](./SPEC.md)
- **Plano:** [PLAN.md](./PLAN.md)
- **Status Global:** EM EXECUÇÃO

---

## Fila de Execução (Loop Engineering)

### [x] T01 — [FRONTEND] Fatiar `types/api.ts` em Módulos de Domínio (`<= 200` Linhas) (`#11`)
- **Depende de:** Nenhuma
- **CAs atendidos:** CA-03, CA-06
- **Arquivos permitidos:**
  - `frontend/src/types/auth.ts`
  - `frontend/src/types/occupancy.ts`
  - `frontend/src/types/agenda.ts`
  - `frontend/src/types/operations.ts`
  - `frontend/src/types/catalog.ts`
  - `frontend/src/types/api.ts`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Criar `frontend/src/types/auth.ts` (`<= 200` linhas) com `Role` e `AuthUser`.
  2. Criar `frontend/src/types/occupancy.ts` (`<= 200` linhas) com `EnvironmentType`, `EnvironmentPhysicalStatus`, `VisualColorName`, `ImpedimentSeverity`, `OperationalChangeType`, `OccupationContextDTO`, `ActiveOperationalChangeDTO`, `ActiveImpedimentDTO`, `NextScheduledOccupationDTO`, `EvaluatedEnvironmentDTO` e `OccupancyEvaluationResponse`, mantendo `statusLabel: string`, `visualColor: VisualColorName`, `hexColor: string` (em `EvaluatedEnvironmentDTO`) e `formattedNotice: string` (em `ActiveOperationalChangeDTO`) como **obrigatórios** (com JSDoc `@deprecated`) durante `T01`–`T10`, pois `tsconfig.json` tem `"strict": true` e `SpatialLandmarkInfo` (`buildSpatialNodes.ts:80–81`, `dynamicSpatialPlacement.ts:159–160`) só migra em `T10` (evitando `TS2322` até a remoção definitiva em `T11`).
  3. Criar `frontend/src/types/agenda.ts` (`<= 200` linhas) com `AgendaAlertDTO`, `AgendaItemDTO` e `AgendaResponse`.
  4. Criar `frontend/src/types/operations.ts` (`<= 200` linhas) com `AuditOrigin`, `AuditLogItem` e `ActiveOperationsResponse`.
  5. Criar `frontend/src/types/catalog.ts` (`<= 200` linhas) com `BlockItem` e `AcademicCatalogResponse`.
  6. Converter `frontend/src/types/api.ts` (`<= 200` linhas) em barrel usando exclusivamente `export * from './auth'`, `export * from './occupancy'`, `export * from './agenda'`, `export * from './operations'` e `export * from './catalog'` (de modo que a remoção de `VisualColorName` em `T11` não exija editar `types/api.ts`).
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src/types -Filter *.ts -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(frontend): fatia types/api.ts em modulos de dominio com barrel retrocompativel`

---

### [x] T02 — [FRONTEND] Criar `utils/occupancyPresentation.ts` e Fatiar `services/api.ts` (`<= 200` Linhas) (`#11`, `#12`)
- **Depende de:** T01
- **CAs atendidos:** CA-03, CA-04, CA-06
- **Arquivos permitidos:**
  - `frontend/src/utils/occupancyPresentation.ts`
  - `frontend/src/services/httpClient.ts`
  - `frontend/src/services/authApi.ts`
  - `frontend/src/services/occupancyAgendaApi.ts`
  - `frontend/src/services/operationsApi.ts`
  - `frontend/src/services/catalogCrudApi.ts`
  - `frontend/src/services/api.ts`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Criar `frontend/src/utils/occupancyPresentation.ts` (`<= 200` linhas, importando exclusivamente `../types/occupancy` para manter DAG acíclico e **sem** citar textualmente os identificadores `formattedNotice`, `visualColor` ou `VisualColorName` em código, parâmetros ou comentários/JSDoc — pois o Checker `Select-String -CaseSensitive` de `T11`/`T12` varre todo `src/**/*.{ts,tsx}` excluindo apenas `occupancyPresentation.spec.ts`, e `occupancyPresentation.ts` não está nos arquivos permitidos de `T11`):
     - Definir `StatusPresentationStyle` (`{ statusLabel: string; hexColor: string; dotClass: string }`), `STATUS_PRESENTATION_MAP` (`FREE`, `OCCUPIED`, `BLOCKED`, `UNUSABLE`, `INACTIVE` com rótulos e cores oficiais `#22c55e`, `#3b82f6`, `#eab308`, `#ef4444`, `#6b7280`) e `getEnvironmentStatusPresentation(status: EnvironmentPhysicalStatus): StatusPresentationStyle`;
     - Definir `formatOperationalChangeNotice(change)` derivando a frase de transferência/cancelamento exclusivamente de `{ type, originEnvironmentCode, destinationEnvironmentCode, reason }`;
     - Definir `RoomTextPresentation` (`{ subjectName: string; professorName: string; classGroupName: string; scheduleLabel: string }`), `FallbackRoomPresentationInput` (`{ fallbackStatus: 'FREE' | 'OCCUPIED'; fallbackSubject: string; fallbackTeacher: string; fallbackClassGroup: string; fallbackSchedule: string }`), `resolveLiveRoomPresentation(liveEnv: EvaluatedEnvironmentDTO): RoomTextPresentation` e `resolveFallbackRoomPresentation(fallback: FallbackRoomPresentationInput): StatusPresentationStyle & RoomTextPresentation` (que resolve `statusLabel`, `hexColor` e `dotClass` via `getEnvironmentStatusPresentation(fallback.fallbackStatus)` e projeta os 4 campos de texto `fallback*`, permitindo que `buildFallbackSpatialLandmark` em `T10` passe `def: RawSpatialRoomDef` diretamente por compatibilidade estrutural sem acoplar `occupancyPresentation.ts` a `constants/spatial`).
  2. Fatiar `frontend/src/services/api.ts` (`<= 200` linhas cada) mantendo `apiClient` singleton em `httpClient.ts` (`API_BASE_URL`, interceptor JWT, `getStoredToken`, `setStoredToken`, `extractApiErrorMessage`, `normalizeOptionalString`), `authApi.ts`, `occupancyAgendaApi.ts`, `operationsApi.ts` e `catalogCrudApi.ts`, convertendo `services/api.ts` em barrel reexportando exatamente todos os símbolos originais (garantindo que `vi.spyOn(apiClient, ...)` em `operationsApi.spec.ts` e `operationsSync.spec.ts` intercepte todas as chamadas).
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src/services, src/utils/occupancyPresentation.ts -Filter *.ts -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(frontend): cria apresentacao centralizada e fatia services/api.ts por dominio`

---

### [x] T03 — [FRONTEND] Fatiar `constants/mapConfig.ts` em Submódulos de `constants/map/` (`<= 200` Linhas) (`#11`, `#12`)
- **Depende de:** T02
- **CAs atendidos:** CA-03, CA-04, CA-06
- **Arquivos permitidos:**
  - `frontend/src/constants/map/mapCameraAndUi.ts`
  - `frontend/src/constants/map/mapTerrainGeometry.ts`
  - `frontend/src/constants/map/mapBlockSvgTypes.ts`
  - `frontend/src/constants/map/centralBlocksSvg.ts`
  - `frontend/src/constants/map/peripheralBlocksSvg.ts`
  - `frontend/src/constants/map/index.ts`
  - `frontend/src/constants/mapConfig.ts`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Criar `frontend/src/constants/map/mapCameraAndUi.ts` (`<= 200` linhas) com `CampusMap2DHandle`, `FilterChipConfig`, `FILTER_CHIPS`, `SimulationPresetConfig`, `SIMULATION_PRESETS`, `LegendItemConfig`, `MAP_LEGEND_ITEMS`, `MAP_CAMERA_CONFIG` e `STATUS_RING_COLORS` derivado diretamente de `STATUS_PRESENTATION_MAP` (`../../utils/occupancyPresentation`).
  2. Criar `frontend/src/constants/map/mapTerrainGeometry.ts` (`<= 200` linhas) com `CAMPUS_TREES`, `RING_ROAD_ARROWS`, `PEDESTRIAN_WALKWAYS`, `SECONDARY_ROADS`, `BLOCO_4_ANNEXES` e `NORTHWEST_ANNEXES`.
  3. Criar `frontend/src/constants/map/mapBlockSvgTypes.ts` (`<= 200` linhas) com `SvgBlockRectConfig`, `SvgCorridorLineConfig`, `SvgBlockLabelConfig`, `CampusBlockSvgConfig` e `getBlockAnchorMeta(id)` usando `CAMPUS_BLOCK_ANCHORS`.
  4. Criar `centralBlocksSvg.ts` (Blocos `1` a `5`) e `peripheralBlocksSvg.ts` (`Giovanelli`, `Bloco 6`, `LASP`, `Bloco 7` + export `CAMPUS_BLOCKS_CONFIG` na ordem exata original), `constants/map/index.ts` e converter `frontend/src/constants/mapConfig.ts` (`<= 200` linhas) em barrel reexportando `./map` e `./spatialDefinitions`.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src/constants/map, src/constants/mapConfig.ts -Filter *.ts -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(frontend): fatia mapConfig.ts em submodulos de constants/map mantendo barrel`

---

### [x] T04 — [FRONTEND] Fatiar `useMapPanZoom.ts` em Tipos, Gestos e Câmera (`<= 200` Linhas) (`#11`)
- **Depende de:** T03
- **CAs atendidos:** CA-03, CA-06
- **Arquivos permitidos:**
  - `frontend/src/components/map/mapCameraTypes.ts`
  - `frontend/src/components/map/useMapPointerGestures.ts`
  - `frontend/src/components/map/useMapPanZoom.ts`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Criar `frontend/src/components/map/mapCameraTypes.ts` (`<= 200` linhas, alvo `~100` linhas) exportando `HoveredRoomInfo`, `MapTransformState`, `createInitialMapTransformState()` e as funções puras de cálculo de matriz/câmera: `computeCampusCenterTransform`, `computeNodeFocusTransform`, `computeZoomAtPointTransform` e `computeRouteTransform`.
  2. Criar `frontend/src/components/map/useMapPointerGestures.ts` (`<= 200` linhas) isolando o `useEffect` de listeners DOM (`mousedown`, `mousemove`, `mouseup`, `wheel`, `touchstart`, `touchmove`, `touchend`, cálculo de pinch-zoom e limpeza `pendingFocusRef`).
  3. Enxugar `frontend/src/components/map/useMapPanZoom.ts` (`<= 200` linhas, alvo `~145` linhas) delegando cálculos de matriz/câmera para `mapCameraTypes.ts` e gestos para `useMapPointerGestures.ts`, mantendo idênticos `focusNode`, `recenterCampus`, `zoomByFactor`, `traceRouteToNode`, `useImperativeHandle`, `useEffect` de resize, `useEffect` de `activeFilter` protegido por `if (pendingFocusRef.current) return`, `useEffect` consumidor de `pendingFocusRef` após o filtro, e reexportando `HoveredRoomInfo`. Preservar exatamente o comportamento atual de `handleResize` e `traceRouteToNode` (itens da Spec 010).
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src/components/map/mapCameraTypes.ts, src/components/map/useMapPointerGestures.ts, src/components/map/useMapPanZoom.ts -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(frontend): separa gestos de ponteiro e tipos de camera de useMapPanZoom`

---

### [x] T05 — [FRONTEND] Decompor `context/AuthContext.tsx` Extraindo `LoginModalDialog.tsx` (`<= 200` Linhas) (`#10`)
- **Depende de:** T02
- **CAs atendidos:** CA-02, CA-06
- **Arquivos permitidos:**
  - `frontend/src/components/auth/loginModalPresets.ts`
  - `frontend/src/components/auth/LoginCredentialsFields.tsx`
  - `frontend/src/components/auth/LoginModalDialog.tsx`
  - `frontend/src/context/AuthContext.tsx`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Criar `frontend/src/components/auth/loginModalPresets.ts` (`<= 200` linhas) contendo `OFFICIAL_CLASS_GROUPS` e `DEMO_LOGIN_PROFILES` (os 3 perfis reais do seed `aluno.es@unifio.edu.br`, `carlos.mendes@unifio.edu.br`, `coord.es@unifio.edu.br` com senha `Unifio@2026`, rótulos e classes Tailwind).
  2. Criar `frontend/src/components/auth/LoginCredentialsFields.tsx` (`<= 200` linhas, alvo `~105` linhas) extraindo os botões via `DEMO_LOGIN_PROFILES.map(...)`, inputs `#admin-login-email`, `#student-term-select` (quando `email === 'aluno.es@unifio.edu.br'`) e `#admin-login-password` com toggle `showPassword`, utilizando atributos JSX compactados.
  3. Criar `frontend/src/components/auth/LoginModalDialog.tsx` (`<= 185` linhas, alvo `~105` linhas) extraindo `<dialog ref={dialogRef} closedby="any" onClose={handleClose}>`, cabeçalho, alerta de erro, estados locais do formulário (`email`, `password`, `selectedTermInModal`, `showPassword`, `loginError`, `isSubmitting`), `handleLoginSubmit`, `LoginCredentialsFields`, botões Cancelar/Entrar e invocação de `onLoginSuccess(result, selectedTermInModal)`, garantindo limpeza de `loginError` tanto ao abrir (`useEffect` reagindo a `openResetNonce` incrementado em `openLoginModal`) quanto ao fechar (`handleClose` / `onClose`), preservando o `setLoginError(null)` de `AuthContext.tsx:89`.
  4. Enxugar `frontend/src/context/AuthContext.tsx` (`<= 200` linhas, alvo `~115` linhas) mantendo `AuthProvider`, `useAuth`, restauração via `fetchMeRequest`, `studentClassGroup` no `localStorage` (`unifio_student_class_group`), `openResetNonce` em `openLoginModal` e reexportando `OFFICIAL_CLASS_GROUPS` para compatibilidade total com `MapFilterBar.tsx`.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src/context/AuthContext.tsx, src/components/auth -Filter *.ts* -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(frontend): extrai LoginModalDialog e presets de AuthContext`

---

### [x] T06 — [FRONTEND] Decompor `pages/AgendaPage.tsx` em Subcomponentes de `components/agenda/` (`<= 200` Linhas) (`#10`)
- **Depende de:** T02
- **CAs atendidos:** CA-02, CA-06
- **Arquivos permitidos:**
  - `frontend/src/components/agenda/agendaConstants.ts`
  - `frontend/src/components/agenda/AgendaDayHeader.tsx`
  - `frontend/src/components/agenda/AgendaOperationalAlerts.tsx`
  - `frontend/src/components/agenda/AgendaFilterBar.tsx`
  - `frontend/src/components/agenda/AgendaTimeSlotSection.tsx`
  - `frontend/src/components/agenda/index.ts`
  - `frontend/src/pages/AgendaPage.tsx`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Criar `frontend/src/components/agenda/agendaConstants.ts` (`<= 200` linhas) exportando `AGENDA_WEEKDAYS` (`1`–`5`) e a função pura `groupAgendaItemsBySlot(items: AgendaItemDTO[])`.
  2. Extrair `AgendaDayHeader.tsx`, `AgendaOperationalAlerts.tsx`, `AgendaFilterBar.tsx` (`<search>` com selects `#agenda-classgroup-select`, `#agenda-professor-select` e busca), `AgendaTimeSlotSection.tsx` (badges `Sala Transferida` / `Aula Cancelada` / `Grade Normal`, sala planejada vs efetiva e botão `"Localizar Sala ... no Mapa"`) e barrel `components/agenda/index.ts`, todos `<= 200` linhas físicas preservando classes, IDs e ARIA idênticos.
  3. Enxugar `frontend/src/pages/AgendaPage.tsx` (`<= 200` linhas, alvo `~105` linhas) orquestrando as queries `['academic-catalog']` e `['agenda', ...]` e compondo os subcomponentes.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src/components/agenda, src/pages/AgendaPage.tsx -Filter *.ts* -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(frontend): decompoe AgendaPage em subcomponentes coesos abaixo de 200 linhas`

---

### [x] T07 — [FRONTEND] Extrair Helpers, Hook, Guard e Sidebar de `OperationsAdminPage` (`<= 200` Linhas) (`#09`)
- **Depende de:** T02
- **CAs atendidos:** CA-01, CA-06
- **Arquivos permitidos:**
  - `frontend/src/components/operations/operationsHelpers.ts`
  - `frontend/src/components/operations/useOperationsAdmin.ts`
  - `frontend/src/components/operations/OperationsRestrictedGuard.tsx`
  - `frontend/src/components/operations/ActiveOperationsSidebar.tsx`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Criar `frontend/src/components/operations/operationsHelpers.ts` (`<= 200` linhas, alvo `~100` linhas) com funções puras (`pickDefaultOriginEnvironment` `'208' || '709' || [0]`, `pickDefaultDestinationCandidate` `'210' && FREE || FREE || [0]`, `filterOriginSchedules`, `filterDestinationCandidates`) e arrays estáticos orientados a dados `OPERATION_TYPE_OPTIONS` (`ROOM_TRANSFER`, `CANCELLATION`) e `IMPEDIMENT_MODE_OPTIONS` (`BLOCKED`, `UNUSABLE`, `NONE`) com rótulos, descrições e classes Tailwind idênticas às linhas `367–481` de `OperationsAdminPage.tsx`.
  2. Criar `frontend/src/components/operations/useOperationsAdmin.ts` (`<= 200` linhas, alvo `~160` linhas) encapsulando estados, sincronização de `selectedDayOfWeek` em `America/Sao_Paulo` (`getSaoPauloDayOfWeek(simulatedAt)`), queries `occupancy`, `agenda` e `active-operations`, função única `invalidateOperationalQueries()` e handlers `handleSubmit`, `handleReleaseImpediment` e `handleRevokeChange` propagando `dayOfWeek` e `referenceAt: simulatedAt`.
  3. Criar `OperationsRestrictedGuard.tsx` (card `RN08` com `openLoginModal`) e `ActiveOperationsSidebar.tsx` (cards de `activeImpediments` com botões de liberação e `activeChanges` com botão de revogação), mantendo todos `<= 200` linhas.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src/components/operations -Filter *.ts* -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(frontend): extrai helpers, hook e sidebar de OperationsAdminPage`

---

### [x] T08 — [FRONTEND] Extrair Formulário Wizard de `OperationsAdminPage.tsx` e Enxugar Página (`<= 200` Linhas) (`#09`, `#12`)
- **Depende de:** T07
- **CAs atendidos:** CA-01, CA-04, CA-06
- **Arquivos permitidos:**
  - `frontend/src/components/operations/OperationsScopeStepFields.tsx`
  - `frontend/src/components/operations/OperationsDestinationAndReasonFields.tsx`
  - `frontend/src/components/operations/OperationsRegistrationForm.tsx`
  - `frontend/src/components/operations/index.ts`
  - `frontend/src/pages/OperationsAdminPage.tsx`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Criar `OperationsScopeStepFields.tsx` (`<= 165` linhas, alvo `~145` linhas) para as etapas 1–4 (`#origin-env-select`, `#operation-day-select`, `#schedule-scope-select`, `operationType`, `impedimentMode`), utilizando obrigatoriamente renderização orientada a dados via `OPERATION_TYPE_OPTIONS.map(...)` e `IMPEDIMENT_MODE_OPTIONS.map(...)` (importados de `./operationsHelpers`) para os radio cards e substituindo `env.statusLabel` por `getEnvironmentStatusPresentation(env.status).statusLabel` (`utils/occupancyPresentation.ts`).
  2. Criar `OperationsDestinationAndReasonFields.tsx` (`<= 200` linhas) para etapas 5–6 (`#dest-env-select`, `#operation-reason-input` e botão submit), substituindo `dest.statusLabel` por `getEnvironmentStatusPresentation(dest.status).statusLabel`.
  3. Criar `OperationsRegistrationForm.tsx` (`<= 200` linhas) e `components/operations/index.ts` (`<= 200` linhas).
  4. Refatorar `frontend/src/pages/OperationsAdminPage.tsx` (`<= 200` linhas, alvo `~65` linhas) para orquestrar `useAuth()`, `useOperationsAdmin(...)`, `OperationsRestrictedGuard`, `OperationsRegistrationForm` e `ActiveOperationsSidebar`, eliminando qualquer leitura `@deprecated` de `statusLabel` na página.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src/components/operations, src/pages/OperationsAdminPage.tsx -Filter *.ts* -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(frontend): conclui decomposicao de OperationsAdminPage sem campos deprecated`

---

### [x] T09 — [FRONTEND] Decompor `App.tsx` e Remover `getDefaultInitialTimestamp()` (`<= 200` Linhas) (`#11`, `#12`)
- **Depende de:** T06, T08
- **CAs atendidos:** CA-03, CA-05, CA-06
- **Arquivos permitidos:**
  - `frontend/src/hooks/useOccupancyRealtimeSync.ts`
  - `frontend/src/components/AppOverlayDialog.tsx`
  - `frontend/src/App.tsx`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Criar `frontend/src/hooks/useOccupancyRealtimeSync.ts` (`<= 200` linhas) encapsulando a inscrição Socket.IO (`connect`, `disconnect`, `occupancy:updated`), invalidação das 4 queries (`occupancy`, `agenda`, `active-operations`, `audit-history`) e timer de 6s para `lastRealtimeNotice`.
  2. Criar `frontend/src/components/AppOverlayDialog.tsx` (`<= 200` linhas, alvo `~170` linhas devido às 144 linhas de JSX em `App.tsx:148–291`) extraindo o modal overlay (`AGENDA`, `OPERATIONS`, `HISTORY_CRUD`), cabeçalho com seletor rápido de abas, botão `"Voltar ao Mapa"` e conteúdo rolável preservando classes e atributos ARIA idênticos.
  3. Refatorar `frontend/src/App.tsx` (`<= 200` linhas, alvo `~100` linhas), **removendo completamente `getDefaultInitialTimestamp()`** e inicializando `const [simulatedAt, setSimulatedAt] = useState<string | undefined>(undefined)` para que a aplicação abra em modo tempo real (`"Agora"`, `RN12`) sem mascarar o estado diurno das salas com `19:30`.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Get-ChildItem -Path src -Include *.ts,*.tsx -Recurse -File | Select-String -Pattern "getDefaultInitialTimestamp") { throw "getDefaultInitialTimestamp ainda existe" }; Get-ChildItem -Path src/hooks/useOccupancyRealtimeSync.ts, src/components/AppOverlayDialog.tsx, src/App.tsx -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(frontend): decompoe App.tsx e remove getDefaultInitialTimestamp para modo tempo real`

---

### [ ] T10 — [FRONTEND] Migrar Nós Espaciais e Componentes de Mapa para `occupancyPresentation.ts` (`#12`)
- **Depende de:** T02
- **CAs atendidos:** CA-04, CA-06
- **Arquivos permitidos:**
  - `frontend/src/constants/spatial/buildSpatialNodes.ts`
  - `frontend/src/constants/spatial/dynamicSpatialPlacement.ts`
  - `frontend/src/components/map/MapRoomChangesAccordion.tsx`
  - `frontend/src/components/map/MapHoverTooltip.tsx`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Em `frontend/src/constants/spatial/buildSpatialNodes.ts` (`<= 200` linhas):
     - Remover implementação local de `resolveLiveRoomPresentation` e strings/hexes locais (`'Em Atividade'`, `'Disponível'`, `'#3b82f6'`, `'#22c55e'`);
     - Importar `getEnvironmentStatusPresentation`, `resolveFallbackRoomPresentation` e `resolveLiveRoomPresentation` de `../../utils/occupancyPresentation`, reexportando `resolveLiveRoomPresentation` para retrocompatibilidade com `spatial/index.ts`, `spatialDefinitions.ts` e `spatialNodes.spec.ts`;
     - Em `buildLiveSpatialLandmark`, popular `statusLabel` e `hexColor` exclusivamente via `getEnvironmentStatusPresentation(liveEnv.status)` e os campos de aula via `resolveLiveRoomPresentation(liveEnv)` (sem ler `liveEnv.statusLabel` ou `liveEnv.hexColor`);
     - Em `buildFallbackSpatialLandmark`, chamar `const presentation = resolveFallbackRoomPresentation(def)` (que já retorna `statusLabel` e `hexColor` via `getEnvironmentStatusPresentation(def.fallbackStatus)` + os 4 textos de aula) e preencher `SpatialLandmarkInfo` diretamente com `presentation`.
  2. Em `frontend/src/constants/spatial/dynamicSpatialPlacement.ts` (`<= 200` linhas):
     - Substituir `env.statusLabel` e `env.hexColor` nas linhas `159–160` por `getEnvironmentStatusPresentation(env.status)`.
  3. Em `frontend/src/components/map/MapRoomChangesAccordion.tsx` e `MapHoverTooltip.tsx` (`<= 200` linhas cada):
     - Substituir `selectedEnv.activeChange.formattedNotice` e `hoveredNode.evaluatedEnv.activeChange.formattedNotice` por `formatOperationalChangeNotice(...)` de `../../utils/occupancyPresentation` (garantindo que nenhum comentário/JSDoc nos 4 arquivos alterados em `T10` cite textualmente `formattedNotice`, `visualColor` ou `VisualColorName`).
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src/constants/spatial/buildSpatialNodes.ts, src/constants/spatial/dynamicSpatialPlacement.ts, src/components/map/MapRoomChangesAccordion.tsx, src/components/map/MapHoverTooltip.tsx -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(frontend): remove leituras deprecated em nos espaciais e tooltips via occupancyPresentation`

---

### [ ] T11 — [FRONTEND] Consolidar Busca/Guia do Estudante e Remover Campos `@deprecated` dos Tipos (`#12`)
- **Depende de:** T01, T08, T10
- **CAs atendidos:** CA-04, CA-05, CA-06
- **Arquivos permitidos:**
  - `frontend/src/components/map/mapSearchAndGuideUtils.ts`
  - `frontend/src/components/map/useMapSearchAndGuide.ts`
  - `frontend/src/pages/MapPage.tsx`
  - `frontend/src/types/occupancy.ts`
  - `frontend/src/constants/spatial/__tests__/spatialNodes.spec.ts`
  - `frontend/src/constants/spatial/__tests__/dynamicSpatialNodes.spec.ts`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Criar `frontend/src/components/map/mapSearchAndGuideUtils.ts` (`<= 200` linhas) consolidando:
     - `matchesSpatialNodeSearch(node, normalizedTerm)` (incluindo `evaluatedEnv?.currentOccupation?.subjectCode`, alinhado a `backend/src/services/occupancy/occupancySearchFilter.ts`);
     - `filterSpatialNodesForSearch(spatialNodes, searchTerm)` retornando `{ results, highlightedCodes }`;
     - `resolveStudentSmartGuide(environments, studentClassGroup): StudentSmartGuideInfo | null` e `findStudentTargetRoomCode(environments, studentClassGroup): string | null`.
  2. Refatorar `useMapSearchAndGuide.ts` (`<= 200` linhas) e `MapPage.tsx` (`<= 200` linhas) para delegar exclusivamente para `mapSearchAndGuideUtils.ts`: em `MapPage.tsx`, importar `findStudentTargetRoomCode` diretamente de `'../components/map/mapSearchAndGuideUtils'` (já que `components/map/index.ts` não está nos `Arquivos permitidos` desta tarefa) para eliminar o `.find(...)` duplicado em `handleSelectStudentTerm`, e em `useMapSearchAndGuide.ts`, preservar os reexports `getTodayDateStringSP`, `FloatingOverlayTab` e `StudentSmartGuideInfo` consumidos por `components/map/index.ts`, `MapFloatingHeader.tsx` e `MapStudentGuideCard.tsx`.
  3. Remover definitivamente `VisualColorName`, `statusLabel`, `visualColor` e `hexColor` de `EvaluatedEnvironmentDTO` e `formattedNotice` de `ActiveOperationalChangeDTO` (inclusive eventuais comentários/JSDoc que citem esses nomes) em `frontend/src/types/occupancy.ts`, e limpar essas chaves `@deprecated` das fixtures DTO em `spatialNodes.spec.ts` e `dynamicSpatialNodes.spec.ts` (garantindo via `tsc --noEmit` que nenhum código cliente leia campos `@deprecated`).
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Get-ChildItem -Path src -Include *.ts,*.tsx -Recurse -File | Where-Object { $_.FullName -notmatch 'occupancyPresentation\.spec\.ts$' } | Select-String -CaseSensitive -Pattern "formattedNotice|visualColor|VisualColorName") { throw "Campo deprecated encontrado" }; if (Get-ChildItem -Path src/types -Filter *.ts -File | Select-String -CaseSensitive -Pattern "statusLabel|hexColor|visualColor|VisualColorName|formattedNotice") { throw "Campo deprecated ainda declarado em src/types" }; Get-ChildItem -Path src/components/map/mapSearchAndGuideUtils.ts, src/components/map/useMapSearchAndGuide.ts, src/pages/MapPage.tsx, src/types/occupancy.ts, src/constants/spatial/__tests__/spatialNodes.spec.ts, src/constants/spatial/__tests__/dynamicSpatialNodes.spec.ts -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `refactor(frontend): consolida busca/guia do estudante e remove campos deprecated dos DTOs`

---

### [ ] T12 — [FRONTEND] Adicionar Suítes Unitárias de Apresentação, Busca/Guia e Helpers e Auditar Teto Global `<= 200` Linhas (`#09`–`#12`)
- **Depende de:** T03, T04, T05, T06, T08, T09, T11
- **CAs atendidos:** CA-01, CA-02, CA-03, CA-04, CA-05, CA-06
- **Arquivos permitidos:**
  - `frontend/src/utils/__tests__/occupancyPresentation.spec.ts`
  - `frontend/src/components/map/__tests__/mapSearchAndGuideUtils.spec.ts`
  - `frontend/src/components/operations/__tests__/operationsAndAgendaHelpers.spec.ts`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Criar `frontend/src/utils/__tests__/occupancyPresentation.spec.ts` (`<= 200` linhas) testando `getEnvironmentStatusPresentation` nos 5 estados (`FREE`, `OCCUPIED`, `BLOCKED`, `UNUSABLE`, `INACTIVE`), `formatOperationalChangeNotice` (`ROOM_TRANSFER` `208 -> 210` e `CANCELLATION`), `resolveLiveRoomPresentation`, `resolveFallbackRoomPresentation` (`FREE` e `OCCUPIED`), consistência de `STATUS_RING_COLORS` e prova de que `buildSpatialNodes` ignora qualquer propriedade `@deprecated` eventualmente presente em runtime no JSON do servidor.
  2. Criar `frontend/src/components/map/__tests__/mapSearchAndGuideUtils.spec.ts` (`<= 200` linhas) testando `filterSpatialNodesForSearch` (código `208`, `714`, `subjectCode: 'ES-VVS'`, docente `'Rafael Abrantes Silveira'`, `nextScheduledOccupation`, `activeChange`, `highlightedCodes`), `resolveStudentSmartGuide` (`HAPPENING_NOW` com transferência `208 -> 210` para `6º Termo A`, `UPCOMING_TODAY`, `null`) e `findStudentTargetRoomCode`.
  3. Criar `frontend/src/components/operations/__tests__/operationsAndAgendaHelpers.spec.ts` (`<= 200` linhas) testando `operationsHelpers.ts` (`pickDefaultOriginEnvironment`, `pickDefaultDestinationCandidate`, `filterOriginSchedules`, `filterDestinationCandidates`), `agendaConstants.ts` (`AGENDA_WEEKDAYS`, `groupAgendaItemsBySlot`) e reexportações dos barrels `types/api.ts`, `services/api.ts` e `constants/mapConfig.ts`.
  4. Executar auditoria completa em `frontend/src/**`: `npx tsc --noEmit`, `npm test`, `npm run build`, verificação de **zero** arquivo `.ts`/`.tsx` acima de `200` linhas físicas em todo `frontend/src`, **zero** `getDefaultInitialTimestamp` e **zero** leitura de campos `@deprecated` sobre DTOs em código de produção e em `spatialNodes.spec.ts`/`dynamicSpatialNodes.spec.ts` (excluindo apenas a fixture de regressão runtime em `occupancyPresentation.spec.ts`). *(Registrar execução manual de smoke/browser em `360x800` e `1366x768` se servidor local estiver ativo ou no resumo final.)*
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Get-ChildItem -Path src -Include *.ts,*.tsx -Recurse -File | Select-String -Pattern "getDefaultInitialTimestamp") { throw "getDefaultInitialTimestamp detectado" }; if (Get-ChildItem -Path src -Include *.ts,*.tsx -Recurse -File | Where-Object { $_.FullName -notmatch 'occupancyPresentation\.spec\.ts$' } | Select-String -CaseSensitive -Pattern "formattedNotice|visualColor|VisualColorName|(env|dest|liveEnv|selectedEnv|activeChange|evaluatedEnv)\??\.(statusLabel|hexColor)") { throw "Residuo deprecated detectado" }; if (Get-ChildItem -Path src/types -Filter *.ts -File | Select-String -CaseSensitive -Pattern "statusLabel|hexColor|visualColor|VisualColorName|formattedNotice") { throw "Campo deprecated em src/types" }; Get-ChildItem -Path src -Include *.ts,*.tsx -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `test(frontend): adiciona suites unitarias para apresentacao, busca/guia e helpers e valida teto de 200 linhas`
