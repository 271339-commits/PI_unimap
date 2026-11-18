# PLAN 009 — Decomposição de Páginas, Contextos e Hooks Acima de 200 Linhas no Frontend e Desacoplamento de Apresentação

- **Spec de Referência:** [SPEC.md](./SPEC.md)
- **Status:** AGUARDANDO REVISÃO
- **Porte da Mudança:** MÉDIO/GRANDE (`[FRONTEND]` — decomposição dos 8 arquivos `> 200` linhas em `frontend/src` + desacoplamento `#12`; zero alterações em `backend/**`, `schema.prisma`, `seed` ou `frontend/package.json`)

---

## 1. Diagnóstico da Área Afetada (Verificado no Código)

1. **`frontend/src/pages/OperationsAdminPage.tsx` (`677` físicas / `637` não-vazias — `#09` / `1.#1`):**
   - **Linhas 36–129:** Mistura 3 `useQuery` (`occupancy`, `agenda`, `active-operations`), 10 `useState` (7 de formulário + 3 de feedback/submissão), 4 `useEffect` de sincronização/defaults (`selectedDayOfWeek`, `preselectedEnvironmentId`/`preselectedScheduleId`, `'208' || '709' || [0]` e `'210' && FREE || FREE || [0]`) e filtragem (`schedulesForOrigin`, `destinationCandidates`).
   - **Linhas 131–154:** Guard de acesso restrito (`!isAdmin`, `RN08`).
   - **Linhas 156–228:** Handlers `handleSubmit`, `handleReleaseImpediment` e `handleRevokeChange` repetindo o bloco de invalidação das 4 queries (`occupancy`, `agenda`, `active-operations`, `audit-history`).
   - **Linhas 230–563:** Wizard de 6 etapas em JSX monolítico; lê diretamente campos `@deprecated` `env.statusLabel` (`line 299`) e `dest.statusLabel` (`line 511`).
   - **Linhas 566–673:** Coluna lateral `<aside>` com cards de `activeImpediments` e `activeChanges`.

2. **`frontend/src/pages/AgendaPage.tsx` (`382` físicas / `359` não-vazias — `#10`):**
   - **Linhas 22–76:** Define `WEEKDAYS` (`1`–`5`), queries (`academic-catalog`, `agenda`) e agrupamento `groupedBySlot` (`useMemo`).
   - **Linhas 81–235:** Renderiza cabeçalho + seletor de dias (`lines 81–113`), seção `activeAlerts` (`lines 116–157`) e `<search>` com 3 filtros (`lines 160–235`).
   - **Linhas 238–379:** Renderiza seções por faixa horária (`19:15 - 20:55`, `21:10 - 22:50`) e cards de aulas (`NORMAL`, `TRANSFERRED`, `CANCELLED`).

3. **`frontend/src/context/AuthContext.tsx` (`349` físicas / `324` não-vazias — `#10`):**
   - **Linhas 21–31:** Exporta `OFFICIAL_CLASS_GROUPS` (consumido também em `MapFilterBar.tsx:3,38`; substituição por `/academic/catalog` pertence à Spec 011 `#16`).
   - **Linhas 50–124:** Gerencia estado global (`user`, `isLoading`, `studentClassGroup`, `dialogRef`, `openLoginModal`, `closeLoginModal`, `logout`) misturado com estados locais do formulário de login (`email`, `password`, `selectedTermInModal`, `showPassword`, `loginError`, `isSubmitting`).
   - **Linhas 144–338:** Embute `195` linhas de JSX do `<dialog closedby="any">`, incluindo `3` botões duplicados de perfis do seed (`lines 189–236`).

4. **Arquivos da Fila `#11`:**
   - **`frontend/src/types/api.ts` (`338` físicas / `317` não-vazias):** Concentra tipos de `auth` (`lines 1–26`), `occupancy` (`lines 3–19, 28–138`), `agenda` (`lines 140–217`), `operations`/`audit` (`lines 18, 219–235, 299–337`) e `catalog` (`lines 237–297`). Expõe os campos `@deprecated` `formattedNotice` (`line 67`), `statusLabel` (`line 109`), `visualColor` (`line 110`) e `hexColor` (`line 111`).
   - **`frontend/src/services/api.ts` (`300` físicas / `270` não-vazias):** Concentra cliente `apiClient` + interceptor JWT + `extractApiErrorMessage` (`lines 17–61`) e 19 funções REST de todos os domínios (`lines 66–299`). Consumido por `operationsApi.spec.ts` e `operationsSync.spec.ts` via `vi.spyOn(apiClient, ...)`.
   - **`frontend/src/constants/mapConfig.ts` (`445` físicas / `422` não-vazias):** Mistura tipos/constantes de UI e câmera (`lines 13–92`), arrays de terreno/vias (`lines 94–138`, `434–445`) e `CAMPUS_BLOCKS_CONFIG` (`lines 140–432`, já consumindo `CAMPUS_BLOCK_ANCHORS` de `./spatial/blockAnchors`).
   - **`frontend/src/components/map/useMapPanZoom.ts` (`370` físicas / `338` não-vazias):** Mistura `transformRef`/câmera/foco/rotas/efeitos (`lines 29–211`) com `148` linhas de listeners DOM (`mousedown`, `mousemove`, `mouseup`, `wheel`, `touchstart`, `touchmove`, `touchend` nas `lines 213–361`).
   - **`frontend/src/App.tsx` (`304` físicas / `279` não-vazias):** Concentra `getDefaultInitialTimestamp()` (`lines 19–42`), lifecycle do Socket.IO + timer do toast (`lines 63–101`) e `<div role="dialog">` dos painéis overlay (`lines 148–291`).

5. **Acoplamentos residuais da Fila `#12` (`TECH_DEBT.md` Seção 1.1 e 4.2):**
   - **Leituras `@deprecated`:** `buildSpatialNodes.ts:80–81` (`liveEnv.statusLabel`, `liveEnv.hexColor`), `buildSpatialNodes.ts:114–115` (apresentação local `'Em Atividade'`/`'Disponível'`/`#3b82f6`/`#22c55e`), `dynamicSpatialPlacement.ts:159–160` (`env.statusLabel`, `env.hexColor`), `MapRoomChangesAccordion.tsx:50` (`selectedEnv.activeChange.formattedNotice`), `MapHoverTooltip.tsx:87` (`hoveredNode.evaluatedEnv.activeChange.formattedNotice`), `OperationsAdminPage.tsx:299,511` (`env.statusLabel`, `dest.statusLabel`).
   - **Busca e Guia duplicados:** `useMapSearchAndGuide.ts:59–150` executa filtro textual inline (sem `subjectCode`, divergindo de `backend/src/services/occupancy/occupancySearchFilter.ts:29`) e cálculo `studentSmartGuide`, que é duplicado manualmente em `MapPage.tsx:70–72` (`handleSelectStudentTerm`).
   - **Forçamento temporal:** `App.tsx:19–42,49` força `simulatedAt` para `19:30` fora do horário `19:15–22:50` (`TECH_DEBT.md` §1.1 e §4.2).

6. **Colisão com `TECH_DEBT.md`:**
   - Todos os bugs da Seção 4 (`4.1`–`4.6`) já foram resolvidos nas Specs 006/007, restando apenas o item `4.2` pendente em `App.tsx:19–42` (`#12`), resolvido nesta Spec.
   - Fragilidades mobile da Seção 2 (`h-screen`, `handleResize`, touch tooltip, route bbox, Bottom Sheet — `#13`–`#15`) e dados hardcoded da Seção 3 (`OFFICIAL_CLASS_GROUPS`, presets, `mapPosition` — `#16`, `#19`) pertencem às **Specs 010 e 011** e **não** devem ser alterados funcionalmente aqui (`refatoracao-segura`).

---

## 2. Abordagem Escolhida e Alternativas

1. **Refatoração Incremental via Strangler Fig + Barrels Retrocompatíveis (DAG Estritamente Acíclico):**
   - Manter `frontend/src/types/api.ts`, `frontend/src/services/api.ts`, `frontend/src/constants/mapConfig.ts` e `frontend/src/context/AuthContext.tsx` como **barrels/fachadas enxutas** (`<= 120` linhas), preservando 100% dos caminhos de importação atuais e os spies `vi.spyOn(apiClient, ...)` das suítes `operationsApi.spec.ts` e `operationsSync.spec.ts`.
   - Garantir grafo acíclico de dependências para apresentação e mapa:
     `types/occupancy.ts` -> `utils/occupancyPresentation.ts` -> (`constants/map/mapCameraAndUi.ts`, `constants/spatial/dynamicSpatialPlacement.ts`, `constants/spatial/buildSpatialNodes.ts`, `components/map/*`, `components/operations/*`).
2. **Estratégia Segura de Remoção dos Campos `@deprecated` (`#12`):**
   - **Passo 1 (`T02`):** Criar `frontend/src/utils/occupancyPresentation.ts` derivando `statusLabel`, `hexColor`, `dotClass` exclusivamente de `EnvironmentPhysicalStatus` (`STATUS_PRESENTATION_MAP`, sem citar identificadores legados em código ou comentários/JSDoc para preservar o `Select-String` global de `T11`/`T12`), formatando `formatOperationalChangeNotice` a partir de `{ type, originEnvironmentCode, destinationEnvironmentCode, reason }` (idêntico a `backend/src/services/occupancy/occupancyPresentation.ts`) e abrigando `resolveLiveRoomPresentation(liveEnv)` e `resolveFallbackRoomPresentation(fallback): StatusPresentationStyle & RoomTextPresentation`.
   - **Passo 2 (`T08` e `T10`):** Migrar todos os componentes e construtores espaciais para `occupancyPresentation.ts` enquanto `types/occupancy.ts` mantém temporariamente os campos `@deprecated` como **obrigatórios** (`statusLabel: string`, `visualColor: VisualColorName`, `hexColor: string` e `formattedNotice: string`, com JSDoc `@deprecated`) durante `T01`–`T10`, preservando `tsconfig.json` (`"strict": true`) para `SpatialLandmarkInfo` em `buildSpatialNodes.ts:80–81` e `dynamicSpatialPlacement.ts:159–160`.
   - **Passo 3 (`T11`):** Remover definitivamente `VisualColorName`, `statusLabel`, `visualColor`, `hexColor` e `formattedNotice` de `types/occupancy.ts` (`EvaluatedEnvironmentDTO` e `ActiveOperationalChangeDTO`) e das fixtures legadas em `spatialNodes.spec.ts` / `dynamicSpatialNodes.spec.ts`, mantendo `export * from ...` em `types/api.ts` e permitindo que `npx tsc --noEmit` garanta em tempo de compilação **zero** leitura de campos `@deprecated` no cliente. *(Nota: propriedades extras recebidas no JSON do backend em runtime continuam ignoradas com segurança em JS, comprovado em `occupancyPresentation.spec.ts`.)*
3. **Consolidação de Busca/Guia e Remoção de `getDefaultInitialTimestamp()` (`#12`):**
   - Extrair funções puras `matchesSpatialNodeSearch`, `filterSpatialNodesForSearch`, `resolveStudentSmartGuide` e `findStudentTargetRoomCode` para `components/map/mapSearchAndGuideUtils.ts` (incluindo `subjectCode` alinhado a `occupancySearchFilter.ts` e reutilizado por `useMapSearchAndGuide.ts` e `MapPage.tsx`).
   - Remover `getDefaultInitialTimestamp()` em `App.tsx`, inicializando `simulatedAt` com `undefined` (modo tempo real `"Agora"` em `America/Sao_Paulo`).
4. **Alternativa descartada:** Reescrever rotas URL (`react-router-dom`) ou criar novos endpoints de backend para guia/busca violaria `AGENTS.md` Regra 4 (novas dependências) e o isolamento `[FRONTEND]` da Spec 009.

---

## 3. Mapa de Arquivos Afetados

| Caminho | Camada | Linhas Atuais -> Estimadas | Ação | O que muda e por quê |
| :--- | :--- | :---: | :---: | :--- |
| `frontend/src/types/auth.ts` | Frontend (Types) | `0 -> ~15` | Criar | Extrai `Role` e `AuthUser` de `types/api.ts`. |
| `frontend/src/types/occupancy.ts` | Frontend (Types) | `0 -> ~125` | Criar | Extrai DTOs de ocupação (remove `@deprecated` e `VisualColorName` na `T11`). |
| `frontend/src/types/agenda.ts` | Frontend (Types) | `0 -> ~75` | Criar | Extrai `AgendaAlertDTO`, `AgendaItemDTO`, `AgendaResponse`. |
| `frontend/src/types/operations.ts` | Frontend (Types) | `0 -> ~55` | Criar | Extrai `AuditOrigin`, `AuditLogItem`, `ActiveOperationsResponse`. |
| `frontend/src/types/catalog.ts` | Frontend (Types) | `0 -> ~65` | Criar | Extrai `BlockItem` e `AcademicCatalogResponse`. |
| `frontend/src/types/api.ts` | Frontend (Barrel) | `338 -> ~10` | Modificar | Reexporta os 5 domínios via `export * from ...` preservando imports existentes. |
| `frontend/src/utils/occupancyPresentation.ts` | Frontend (Util) | `0 -> ~130` | Criar | Fonte única de `STATUS_PRESENTATION_MAP`, `getEnvironmentStatusPresentation`, `formatOperationalChangeNotice`, `resolveLiveRoomPresentation` e `resolveFallbackRoomPresentation`. |
| `frontend/src/services/httpClient.ts` | Frontend (Service) | `0 -> ~65` | Criar | Isola `apiClient` Axios, token JWT e `extractApiErrorMessage`. |
| `frontend/src/services/authApi.ts` | Frontend (Service) | `0 -> ~25` | Criar | Isola `loginRequest` e `fetchMeRequest`. |
| `frontend/src/services/occupancyAgendaApi.ts` | Frontend (Service) | `0 -> ~40` | Criar | Isola `fetchEnvironmentsOccupancy` e `fetchSchedulesAgenda`. |
| `frontend/src/services/operationsApi.ts` | Frontend (Service) | `0 -> ~85` | Criar | Isola mutações e consulta ativa de operações/impedimentos. |
| `frontend/src/services/catalogCrudApi.ts` | Frontend (Service) | `0 -> ~115` | Criar | Isola auditoria, blocos, catálogo acadêmico e CRUDs. |
| `frontend/src/services/api.ts` | Frontend (Barrel) | `300 -> ~45` | Modificar | Reexporta `apiClient` e todas as APIs de domínio. |
| `frontend/src/constants/map/mapCameraAndUi.ts` | Frontend (Const) | `0 -> ~80` | Criar | Isola `CampusMap2DHandle`, `FILTER_CHIPS`, `SIMULATION_PRESETS`, `MAP_LEGEND_ITEMS`, `MAP_CAMERA_CONFIG` e `STATUS_RING_COLORS` derivado de `occupancyPresentation.ts`. |
| `frontend/src/constants/map/mapTerrainGeometry.ts` | Frontend (Const) | `0 -> ~65` | Criar | Isola `CAMPUS_TREES`, `RING_ROAD_ARROWS`, `PEDESTRIAN_WALKWAYS`, `SECONDARY_ROADS`, `BLOCO_4_ANNEXES`, `NORTHWEST_ANNEXES`. |
| `frontend/src/constants/map/mapBlockSvgTypes.ts` | Frontend (Const) | `0 -> ~60` | Criar | Isola interfaces SVG de bloco e `getBlockAnchorMeta()`. |
| `frontend/src/constants/map/centralBlocksSvg.ts` | Frontend (Const) | `0 -> ~135` | Criar | Isola geometria SVG dos Blocos 1 a 5. |
| `frontend/src/constants/map/peripheralBlocksSvg.ts` | Frontend (Const) | `0 -> ~115` | Criar | Isola Giovanelli, Bloco 6, LASP, Bloco 7 e compõe `CAMPUS_BLOCKS_CONFIG`. |
| `frontend/src/constants/map/index.ts` | Frontend (Barrel) | `0 -> ~25` | Criar | Barrel dos submódulos de `constants/map/`. |
| `frontend/src/constants/mapConfig.ts` | Frontend (Barrel) | `445 -> ~20` | Modificar | Reexporta `./map` e `./spatialDefinitions`. |
| `frontend/src/components/map/mapCameraTypes.ts` | Frontend (Hook) | `0 -> ~100` | Criar | Isola `HoveredRoomInfo`, `MapTransformState`, `createInitialMapTransformState` e cálculos puros de câmera (`computeCampusCenterTransform`, `computeNodeFocusTransform`, `computeZoomAtPointTransform`, `computeRouteTransform`). |
| `frontend/src/components/map/useMapPointerGestures.ts` | Frontend (Hook) | `0 -> ~155` | Criar | Isola listeners de mouse drag, wheel e pinch-touch do SVG. |
| `frontend/src/components/map/useMapPanZoom.ts` | Frontend (Hook) | `370 -> ~145` | Modificar | Mantém refs, `useImperativeHandle`, `applyTransform` e efeitos, delegando matemática para `mapCameraTypes.ts` e gestos para `useMapPointerGestures`. |
| `frontend/src/components/auth/loginModalPresets.ts` | Frontend (UI/Const) | `0 -> ~45` | Criar | Isola `OFFICIAL_CLASS_GROUPS` e `DEMO_LOGIN_PROFILES`. |
| `frontend/src/components/auth/LoginCredentialsFields.tsx` | Frontend (UI) | `0 -> ~105` | Criar | Extrai atalhos `DEMO_LOGIN_PROFILES.map(...)`, `#admin-login-email`, `#student-term-select` e `#admin-login-password` com atributos JSX compactados. |
| `frontend/src/components/auth/LoginModalDialog.tsx` | Frontend (UI) | `0 -> ~105` | Criar | Extrai `<dialog closedby="any">`, cabeçalho, erro (limpo ao abrir via `openResetNonce` e ao fechar via `onClose`), `LoginCredentialsFields` e botões (`<= 185` linhas). |
| `frontend/src/context/AuthContext.tsx` | Frontend (Context) | `349 -> ~115` | Modificar | Mantém estado de sessão, `openResetNonce` em `openLoginModal`, `AuthProvider`, `useAuth` e re-export `OFFICIAL_CLASS_GROUPS`. |
| `frontend/src/components/agenda/agendaConstants.ts` | Frontend (Helper) | `0 -> ~30` | Criar | Isola `AGENDA_WEEKDAYS` e `groupAgendaItemsBySlot`. |
| `frontend/src/components/agenda/AgendaDayHeader.tsx` | Frontend (UI) | `0 -> ~55` | Criar | Cabeçalho e seletor de dias úteis da Agenda. |
| `frontend/src/components/agenda/AgendaOperationalAlerts.tsx` | Frontend (UI) | `0 -> ~60` | Criar | Banners de avisos operacionais ativos no topo da Agenda. |
| `frontend/src/components/agenda/AgendaFilterBar.tsx` | Frontend (UI) | `0 -> ~95` | Criar | Filtros por turma, docente e busca textual (`<search>`). |
| `frontend/src/components/agenda/AgendaTimeSlotSection.tsx` | Frontend (UI) | `0 -> ~140` | Criar | Cards por faixa horária (`NORMAL`/`TRANSFERRED`/`CANCELLED`). |
| `frontend/src/components/agenda/index.ts` | Frontend (Barrel) | `0 -> ~10` | Criar | Barrel dos subcomponentes de Agenda. |
| `frontend/src/pages/AgendaPage.tsx` | Frontend (View) | `382 -> ~105` | Modificar | Orquestra queries e subcomponentes de `components/agenda/`. |
| `frontend/src/components/operations/operationsHelpers.ts` | Frontend (Helper) | `0 -> ~100` | Criar | Helpers puros (`pickDefaultOriginEnvironment`, `pickDefaultDestinationCandidate`, `filterOriginSchedules`, `filterDestinationCandidates`) e arrays estáticos `OPERATION_TYPE_OPTIONS` / `IMPEDIMENT_MODE_OPTIONS`. |
| `frontend/src/components/operations/useOperationsAdmin.ts` | Frontend (Hook) | `0 -> ~160` | Criar | Centraliza queries, estados, handlers e invalidação de cache. |
| `frontend/src/components/operations/OperationsRestrictedGuard.tsx` | Frontend (UI) | `0 -> ~35` | Criar | Card de acesso restrito `ADMIN` (`RN08`). |
| `frontend/src/components/operations/OperationsScopeStepFields.tsx` | Frontend (UI) | `0 -> ~145` | Criar | Etapas 1–4 do wizard (`<= 165` linhas) usando `.map(...)` sobre `OPERATION_TYPE_OPTIONS` e `IMPEDIMENT_MODE_OPTIONS`, sem ler `env.statusLabel`. |
| `frontend/src/components/operations/OperationsDestinationAndReasonFields.tsx` | Frontend (UI) | `0 -> ~110` | Criar | Etapas 5–6 e botão submit sem ler `dest.statusLabel`. |
| `frontend/src/components/operations/OperationsRegistrationForm.tsx` | Frontend (UI) | `0 -> ~95` | Criar | Formulário principal com banners de erro/sucesso. |
| `frontend/src/components/operations/ActiveOperationsSidebar.tsx` | Frontend (UI) | `0 -> ~135` | Criar | Coluna direita de impedimentos ativos e alterações vigentes. |
| `frontend/src/components/operations/index.ts` | Frontend (Barrel) | `0 -> ~15` | Criar | Barrel dos submódulos de Operações. |
| `frontend/src/pages/OperationsAdminPage.tsx` | Frontend (View) | `677 -> ~65` | Modificar | Orquestra `useOperationsAdmin` e subcomponentes. |
| `frontend/src/hooks/useOccupancyRealtimeSync.ts` | Frontend (Hook) | `0 -> ~55` | Criar | Encapsula Socket.IO `occupancy:updated`, invalidação e toast. |
| `frontend/src/components/AppOverlayDialog.tsx` | Frontend (UI) | `0 -> ~170` | Criar | Casca modal overlay para `AGENDA`, `OPERATIONS` e `HISTORY_CRUD` (linhas `148–291` de `App.tsx` já somam `144` linhas de JSX antes de imports/props, mantendo-se `<= 200` linhas). |
| `frontend/src/App.tsx` | Frontend (Root) | `304 -> ~100` | Modificar | Remove `getDefaultInitialTimestamp()` (`simulatedAt = undefined`) e usa `useOccupancyRealtimeSync` + `AppOverlayDialog`. |
| `frontend/src/constants/spatial/buildSpatialNodes.ts` | Frontend (Spatial) | `170 -> ~115` | Modificar | Deriva `statusLabel`/`hexColor` via `getEnvironmentStatusPresentation`; delega e reexporta `resolveLiveRoomPresentation`. |
| `frontend/src/constants/spatial/dynamicSpatialPlacement.ts` | Frontend (Spatial) | `174 -> ~176` | Modificar | Deriva `statusLabel`/`hexColor` via `getEnvironmentStatusPresentation(env.status)`. |
| `frontend/src/components/map/MapRoomChangesAccordion.tsx` | Frontend (UI) | `103 -> ~105` | Modificar | Usa `formatOperationalChangeNotice(selectedEnv.activeChange)`. |
| `frontend/src/components/map/MapHoverTooltip.tsx` | Frontend (UI) | `118 -> ~120` | Modificar | Usa `formatOperationalChangeNotice(hoveredNode.evaluatedEnv.activeChange)`. |
| `frontend/src/components/map/mapSearchAndGuideUtils.ts` | Frontend (Helper) | `0 -> ~115` | Criar | Consolida busca textual (com `subjectCode`) e `resolveStudentSmartGuide` / `findStudentTargetRoomCode`. |
| `frontend/src/components/map/useMapSearchAndGuide.ts` | Frontend (Hook) | `172 -> ~85` | Modificar | Delega filtro e guia do estudante para `mapSearchAndGuideUtils.ts`. |
| `frontend/src/pages/MapPage.tsx` | Frontend (View) | `185 -> ~183` | Modificar | Usa `findStudentTargetRoomCode` em `handleSelectStudentTerm` (`<= 200` linhas). |
| `frontend/src/constants/spatial/__tests__/spatialNodes.spec.ts` | Frontend (Test) | `198 -> ~186` | Modificar | Remove chaves `@deprecated` das fixtures DTO (`<= 200` linhas). |
| `frontend/src/constants/spatial/__tests__/dynamicSpatialNodes.spec.ts` | Frontend (Test) | `146 -> ~142` | Modificar | Remove chaves `@deprecated` das fixtures DTO (`<= 200` linhas). |
| `frontend/src/utils/__tests__/occupancyPresentation.spec.ts` | Frontend (Test) | `0 -> ~160` | Criar | Testa os 5 status, `formatOperationalChangeNotice`, `resolveLiveRoomPresentation` e independência de campos `@deprecated`. |
| `frontend/src/components/map/__tests__/mapSearchAndGuideUtils.spec.ts` | Frontend (Test) | `0 -> ~155` | Criar | Testa busca (`208`, `ES-VVS`, docente, próxima aula, transferência) e `resolveStudentSmartGuide` / `findStudentTargetRoomCode`. |
| `frontend/src/components/operations/__tests__/operationsAndAgendaHelpers.spec.ts` | Frontend (Test) | `0 -> ~155` | Criar | Testa `operationsHelpers`, `agendaConstants` (`groupAgendaItemsBySlot`) e compatibilidade dos barrels. |

---

## 4. Impacto em Schema, Contratos, Dependências e Infra
- **Prisma (`schema.prisma` / `seed.ts`):** Zero alterações (escopo estritamente `[FRONTEND]`).
- **API `/api/v1/*` & Socket.IO (`occupancy:updated`):** Zero alteração de endpoints ou payloads. O cliente simplesmente para de ler `statusLabel`, `visualColor`, `hexColor` e `formattedNotice` retornados pelo backend, derivando-os localmente a partir de `status` e `activeChange`. Invalidação das queries (`occupancy`, `agenda`, `active-operations`, `audit-history`) permanece idêntica.
- **Novas Dependências (`AGENTS.md` Regra 4):** Nenhuma (`frontend/package.json` intocado; Vitest segue em `environment: 'node'`).
- **Deploy (`Dockerfile`, `docker-compose.yml`, `nginx.conf`):** Sem alterações (`tsc -b && vite build` compila automaticamente todos os novos submódulos).

---

## 5. Estratégia de Verificação (Por Critério de Aceitação)

| CA | Tipo de Verificação | Comando / Roteiro Exato | O que será validado |
| :--- | :--- | :--- | :--- |
| CA-01 | Unitário Vitest + Typecheck + Browser (`360x800` / `1366x768`) | `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npx vitest run src/components/operations/__tests__/operationsAndAgendaHelpers.spec.ts` + inspeção em `Operações` (`coord.es@unifio.edu.br`, `Sala 208 -> 210`, dia BRT) | Helpers de default/filtragem, guard `ADMIN`, wizard modular e invalidação pós-mutação. |
| CA-02 | Unitário Vitest + Typecheck + Browser (`360x800` / `1366x768`) | `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npx vitest run src/components/operations/__tests__/operationsAndAgendaHelpers.spec.ts` + abrir `Agenda` e modal `<dialog>` (`aluno.es@unifio.edu.br`, `6º Termo A`) | Agrupamento por slot, alertas, salto ao mapa e autenticação via `LoginModalDialog` preservando `OFFICIAL_CLASS_GROUPS`. |
| CA-03 | Unitário Vitest + Build | `cd frontend; npx vitest run src/services/__tests__/operationsApi.spec.ts src/services/__tests__/operationsSync.spec.ts; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build` | Paridade de spies `apiClient`, `CAMPUS_BLOCKS_CONFIG` vs `CAMPUS_BLOCK_ANCHORS`, gestos pan/zoom e Socket.IO. |
| CA-04 | Unitário Vitest + Busca Estática + Typecheck | `cd frontend; npx vitest run src/utils/__tests__/occupancyPresentation.spec.ts src/constants/spatial/__tests__/spatialNodes.spec.ts src/constants/spatial/__tests__/dynamicSpatialNodes.spec.ts; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Get-ChildItem -Path src -Include *.ts,*.tsx -Recurse -File \| Where-Object { $_.FullName -notmatch 'occupancyPresentation\.spec\.ts$' } \| Select-String -CaseSensitive -Pattern "formattedNotice\|visualColor\|VisualColorName\|(env\|dest\|liveEnv\|selectedEnv\|activeChange\|evaluatedEnv)\??\.(statusLabel\|hexColor)") { throw "Leitura deprecated sobre DTO detectada" }; if (Get-ChildItem -Path src/types -Filter *.ts -File \| Select-String -CaseSensitive -Pattern "statusLabel\|hexColor\|visualColor\|VisualColorName\|formattedNotice") { throw "Campo deprecated declarado em src/types" }` | Zero leituras/declarações de `statusLabel`, `visualColor`, `VisualColorName`, `hexColor` ou `formattedNotice` sobre DTOs em produção e `spatialNodes`/`dynamicSpatialNodes` (excluindo fixture runtime em `occupancyPresentation.spec.ts` e permitindo chamadas válidas de `occupancyPresentation`). |
| CA-05 | Unitário Vitest + Busca Estática + Browser | `cd frontend; npx vitest run src/components/map/__tests__/mapSearchAndGuideUtils.spec.ts; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Get-ChildItem -Path src -Include *.ts,*.tsx -Recurse -File \| Select-String -Pattern "getDefaultInitialTimestamp") { throw "getDefaultInitialTimestamp ainda existe" }` | `simulatedAt` inicia como `undefined` (`"Agora"`), busca encontra `ES-VVS`/`208` e `studentSmartGuide` consolida `MapPage` + `useMapSearchAndGuide`. |
| CA-06 | Auditoria Universal de Linhas + Typecheck + Testes + Build | `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src -Include *.ts,*.tsx -Recurse -File \| ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }` | **100%** dos arquivos `.ts`/`.tsx` de `frontend/src` com `<= 200` linhas físicas, zero erros TS/Vite e suíte Vitest 100% verde. |

---

## 6. Riscos e Plano de Rollback

| Risco | Probabilidade | Impacto | Mitigação |
| :--- | :---: | :---: | :--- |
| Importação circular entre `utils/occupancyPresentation.ts`, `constants/map/*` e `constants/spatial/*` | Média | Alto | `utils/occupancyPresentation.ts` importa **apenas** `../types/occupancy`; `spatial/dynamicSpatialPlacement.ts` e `map/mapCameraAndUi.ts` apenas consomem dela (`DAG` validado por `tsc -b` e `vite build`). |
| Quebra intermediária de `tsc` ao remover ou tornar opcionais campos `@deprecated` de `types/occupancy.ts` antes dos consumidores | Alta (se feito cedo) | Alto | Manter `statusLabel: string`, `visualColor: VisualColorName`, `hexColor: string` em `EvaluatedEnvironmentDTO` e `formattedNotice: string` em `ActiveOperationalChangeDTO` como **obrigatórios** (com JSDoc `@deprecated`) durante `T01`–`T10` (evitando `TS2322` com `"strict": true` em `buildSpatialNodes.ts:80–81` e `dynamicSpatialPlacement.ts:159–160`), migrar todos os consumidores em `T08` e `T10`, e removê-las (incluindo JSDoc) somente em `T11` junto com atualização das fixtures em `spatialNodes.spec.ts` e `dynamicSpatialNodes.spec.ts`. |
| Falso positivo no `Select-String` dos Checkers de `T11`/`T12` por comentários/JSDoc em `T02`–`T10` | Média | Médio | Proibir explicitamente em `T02`–`T10` a citação textual de `formattedNotice`, `visualColor` ou `VisualColorName` em código ou comentários/JSDoc de arquivos novos/migrados (`occupancyPresentation.ts` etc.), já que o `Select-String -CaseSensitive` de `T11`/`T12` varre todo `src/**/*.{ts,tsx}`. |
| Algum subcomponente (`LoginModalDialog.tsx`, `OperationsScopeStepFields.tsx`, `useOperationsAdmin.ts`, `useMapPanZoom.ts`, `spatialNodes.spec.ts`) ultrapassar `200` linhas | Média | Médio | Extrair `LoginCredentialsFields.tsx` com `DEMO_LOGIN_PROFILES.map(...)` e JSX compacto, usar `.map(...)` de `OPERATION_TYPE_OPTIONS`/`IMPEDIMENT_MODE_OPTIONS` em `OperationsScopeStepFields.tsx` (`<= 165`), mover matemática de câmera para `mapCameraTypes.ts`, extrair `operationsHelpers.ts`, e rodar auditoria `(Get-Content ...).Count -gt 200` no Checker de **cada** tarefa `T01`–`T12`. |
| Quebra de `vi.spyOn(apiClient, ...)` em `operationsApi.spec.ts` / `operationsSync.spec.ts` após fatiar `services/api.ts` | Baixa | Alto | Instanciar `apiClient` uma única vez em `services/httpClient.ts` e reexportar essa mesma referência em `services/api.ts`; validar já no Checker de `T02`. |
| Regressão visual/layout ou alteração acidental de seletores DOM/ARIA usados pelo usuário ou por futuras specs | Baixa | Médio | Seguir `refatoracao-segura` preservando exatamente classes Tailwind, IDs DOM, `h-screen` (até Spec 010) e `OFFICIAL_CLASS_GROUPS` (até Spec 011). |

- **Rollback:** Como não há alterações em `backend/**`, `schema.prisma` ou `package.json`, o rollback é imediato via `git revert <commits_da_spec_009>` (ou `git checkout -- frontend/src` removendo os novos subdiretórios criados), seguido de `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build`.

---

## 7. Revisão Crítica Adversarial (Auditoria Pré-Execução)
- [x] Todos os arquivos, símbolos e rotas citados foram verificados no código real (`OperationsAdminPage.tsx`, `AgendaPage.tsx`, `AuthContext.tsx`, `App.tsx`, `useMapPanZoom.ts`, `mapConfig.ts`, `types/api.ts`, `services/api.ts`, `buildSpatialNodes.ts`, `dynamicSpatialPlacement.ts`, `MapRoomChangesAccordion.tsx`, `MapHoverTooltip.tsx`, `useMapSearchAndGuide.ts`, `MapPage.tsx`, `spatialNodes.spec.ts`, `dynamicSpatialNodes.spec.ts`, `operationsApi.spec.ts`, `operationsSync.spec.ts`)?
- [x] Todos os arquivos consumidores/importadores foram mapeados (`MapFilterBar.tsx`, `MapBaseTerrainLayer.tsx`, `MapBlocksLayer.tsx`, `MapRoomNode.tsx`, `MapRoomDetailsCard.tsx`, `MapSearchDropdown.tsx`, `MapStatusLegend.tsx`, `MapTimeSimulatorPopover.tsx`, `CampusMap2D.tsx`, `HistoryAndCrudPage.tsx`, `useHistoryAndCrud.ts`, `components/map/index.ts`, `constants/spatial/index.ts`, `constants/spatialDefinitions.ts`)?
- [x] Respeita `AGENTS.md` (100% dos arquivos novos e refatorados `<= 200` linhas físicas, zero dados fixos novos nas views, zero dependências novas no `frontend/package.json`, preservação dos comportamentos atuais para Spec 010/011)?
- [x] Respeita `DOMAIN.md` (`RN01–RN12`, fuso `America/Sao_Paulo`, status físico efêmero sem forçamento `19:30`, zero dados fakes fora do seed oficial)?
- [x] Nível de Confiança: `ALTA`
