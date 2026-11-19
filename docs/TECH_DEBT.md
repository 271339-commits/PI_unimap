# Auditoria de Dívida Técnica (`TECH_DEBT.md`)

> **Escopo deste Documento:** Mapeamento técnico e auditoria crítica verificada sobre o estado atual do repositório do **UNIFIO Occupancy System** (atualizada pós-Spec 001, Spec 002, Spec 003, Spec 004, Spec 005, Spec 006, Spec 007, Spec 008, Spec 009, Spec 010 e Spec 011), dividido em cinco seções principais:
> 1. **Arquivos excessivamente longos (`> 200 linhas`, conforme `AGENTS.md`)** ou com mistura de regras de negócio com apresentação/infraestrutura;
> 2. **Pontos de vulnerabilidade na responsividade** (*mobile vs. desktop*) no mapa, controles e painéis flutuantes;
> 3. **Dados *hardcoded* (estáticos no código)** que devem ser migrados para a API e o banco de dados oficial da UNIFIO;
> 4. **Locais onde o código pode falhar ou quebrar** (inconsistências de estado, fuso horário, erros não tratados e falhas lógicas);
> 5. **Fila Ordenada de Execução (`#01` a `#19`) e Histórico de Specs (`Spec 001` a `Spec 011`)**.

---

## 1. Arquivos Acima de 200 Linhas e Mistura de Responsabilidades

> **Regra de Ouro do Repositório (`AGENTS.md`):** *"Nenhum arquivo de componente ou view deve ultrapassar 200 linhas. Se crescer além disso, extraia subcomponentes."*

### Itens Resolvidos Recentemente
- **✅ RESOLVIDO (Spec 009) — `frontend/src/pages/OperationsAdminPage.tsx`:** Reduzido de **677 linhas físicas (637 não-vazias)** para **67 linhas físicas (62 não-vazias)**, orquestrando 8 submódulos coesos em `frontend/src/components/operations/` sem leitura de campos `@deprecated`:
  - `useOperationsAdmin.ts`: `173` físicas / `154` não-vazias
  - `OperationsScopeStepFields.tsx`: `149` físicas / `144` não-vazias
  - `OperationsRegistrationForm.tsx`: `139` físicas / `133` não-vazias
  - `ActiveOperationsSidebar.tsx`: `126` físicas / `120` não-vazias
  - `operationsHelpers.ts`: `119` físicas / `110` não-vazias
  - `OperationsDestinationAndReasonFields.tsx`: `114` físicas / `110` não-vazias
  - `OperationsRestrictedGuard.tsx`: `33` físicas / `31` não-vazias
  - `index.ts`: `23` físicas / `23` não-vazias
- **✅ RESOLVIDO (Spec 009) — `frontend/src/constants/mapConfig.ts`:** Reduzido de **445 linhas físicas (422 não-vazias)** para **10 linhas físicas (10 não-vazias)** como barrel retrocompatível (`./map` e `./spatialDefinitions`), delegando para 6 submódulos em `frontend/src/constants/map/`:
  - `centralBlocksSvg.ts`: `143` físicas / `142` não-vazias
  - `peripheralBlocksSvg.ts`: `108` físicas / `106` não-vazias
  - `mapCameraAndUi.ts`: `104` físicas / `95` não-vazias
  - `mapBlockSvgTypes.ts`: `64` físicas / `58` não-vazias
  - `mapTerrainGeometry.ts`: `58` físicas / `53` não-vazias
  - `index.ts`: `33` físicas / `33` não-vazias
- **✅ RESOLVIDO (Spec 009) — `frontend/src/pages/AgendaPage.tsx`:** Reduzido de **382 linhas físicas (359 não-vazias)** para **103 linhas físicas (94 não-vazias)**, delegando para 6 submódulos em `frontend/src/components/agenda/`:
  - `AgendaTimeSlotSection.tsx`: `149` físicas / `141` não-vazias
  - `AgendaFilterBar.tsx`: `104` físicas / `99` não-vazias
  - `AgendaOperationalAlerts.tsx`: `62` físicas / `57` não-vazias
  - `AgendaDayHeader.tsx`: `49` físicas / `46` não-vazias
  - `agendaConstants.ts`: `32` físicas / `27` não-vazias
  - `index.ts`: `6` físicas / `6` não-vazias
- **✅ RESOLVIDO (Spec 009) — `frontend/src/components/map/useMapPanZoom.ts`:** Reduzido de **370 linhas físicas (338 não-vazias)** para **184 linhas físicas (168 não-vazias)**, delegando cálculos puros de câmera/matrizes e listeners DOM de gestos para:
  - `frontend/src/components/map/useMapPointerGestures.ts`: `162` físicas / `148` não-vazias
  - `frontend/src/components/map/mapCameraTypes.ts`: `159` físicas / `145` não-vazias
- **✅ RESOLVIDO (Spec 009) — `frontend/src/context/AuthContext.tsx`:** Reduzido de **349 linhas físicas (324 não-vazias)** para **125 linhas físicas (109 não-vazias)** (preservando `AuthProvider`, `useAuth` e `OFFICIAL_CLASS_GROUPS`), delegando presets e `<dialog>` de login para 3 submódulos em `frontend/src/components/auth/`:
  - `LoginModalDialog.tsx`: `163` físicas / `150` não-vazias
  - `LoginCredentialsFields.tsx`: `120` físicas / `114` não-vazias
  - `loginModalPresets.ts`: `53` físicas / `49` não-vazias
- **✅ RESOLVIDO (Spec 009) — `frontend/src/types/api.ts`:** Reduzido de **338 linhas físicas (317 não-vazias)** para **5 linhas físicas (5 não-vazias)** como barrel retrocompatível, fatiado em 5 módulos de domínio em `frontend/src/types/` (já sem tipos/campos `@deprecated`):
  - `occupancy.ts`: `120` físicas / `111` não-vazias
  - `agenda.ts`: `80` físicas / `77` não-vazias
  - `catalog.ts`: `63` físicas / `61` não-vazias
  - `operations.ts`: `62` físicas / `59` não-vazias
  - `auth.ts`: `9` físicas / `8` não-vazias
- **✅ RESOLVIDO (Spec 009) — `frontend/src/App.tsx`:** Reduzido de **304 linhas físicas (279 não-vazias)** para **90 linhas físicas (81 não-vazias)** (removendo `getDefaultInitialTimestamp()` e iniciando `simulatedAt` em `undefined`), delegando ciclo de vida Socket.IO e modal overlay para:
  - `frontend/src/components/AppOverlayDialog.tsx`: `163` físicas / `150` não-vazias
  - `frontend/src/hooks/useOccupancyRealtimeSync.ts`: `60` físicas / `50` não-vazias
- **✅ RESOLVIDO (Spec 009) — `frontend/src/services/api.ts`:** Reduzido de **300 linhas físicas (270 não-vazias)** para **30 linhas físicas (30 não-vazias)** como barrel retrocompatível preservando `apiClient` singleton, fatiado em 5 módulos em `frontend/src/services/`:
  - `catalogCrudApi.ts`: `105` físicas / `94` não-vazias
  - `operationsApi.ts`: `75` físicas / `69` não-vazias
  - `httpClient.ts`: `53` físicas / `45` não-vazias
  - `occupancyAgendaApi.ts`: `34` físicas / `32` não-vazias
  - `authApi.ts`: `18` físicas / `16` não-vazias
- **✅ RESOLVIDO (Spec 008) — `backend/src/services/OperationService.ts`:** Reduzido de **512 linhas físicas (457 não-vazias)** para **58 linhas físicas (52 não-vazias)**, atuando como *Facade* enxuta com zero acesso direto a `prisma.*` e delegando para 6 submódulos em `backend/src/services/operations/` + 3 repositórios dedicados (`transaction.repository.ts`: `13` físicas / `11` não-vazias; `impediment.repository.ts`: `80` físicas / `74` não-vazias; `operation.repository.ts`: `137` físicas / `128` não-vazias):
  - `operationScopeValidator.ts`: `187` físicas / `164` não-vazias
  - `operationAuditBuilder.ts`: `154` físicas / `142` não-vazias
  - `operationRegistrationService.ts`: `139` físicas / `126` não-vazias
  - `operationLifecycleService.ts`: `135` físicas / `114` não-vazias
  - `operationTypes.ts`: `41` físicas / `38` não-vazias
  - `index.ts`: `27` físicas / `24` não-vazias
- **✅ RESOLVIDO (Spec 008) — `backend/src/services/CrudService.ts`:** Reduzido de **362 linhas físicas (324 não-vazias)** para **103 linhas físicas (89 não-vazias)**, atuando como *Facade* enxuta com zero acesso direto a `prisma.*` e delegando para 3 submódulos em `backend/src/services/crud/` + 2 repositórios dedicados (`infrastructure.repository.ts`: `132` físicas / `119` não-vazias; `academic.repository.ts`: `113` físicas / `102` não-vazias):
  - `infrastructureCrudService.ts`: `185` físicas / `159` não-vazias
  - `academicCrudService.ts`: `133` físicas / `117` não-vazias
  - `index.ts`: `33` físicas / `30` não-vazias
- **✅ RESOLVIDO (Spec 008) — `backend/src/services/ScheduleService.ts`:** Reduzido de **350 linhas físicas (318 não-vazias)** para **37 linhas físicas (32 não-vazias)**, atuando como *Facade* enxuta com zero acesso direto a `prisma.*` e delegando para 4 submódulos em `backend/src/services/schedules/` + `schedule.repository.ts` estendido (`163` físicas / `150` não-vazias):
  - `scheduleAgendaService.ts`: `184` físicas / `167` não-vazias
  - `scheduleAgendaPresentation.ts`: `171` físicas / `159` não-vazias
  - `scheduleManagementService.ts`: `131` físicas / `114` não-vazias
  - `index.ts`: `26` físicas / `23` não-vazias
- **✅ RESOLVIDO (Spec 004) — `backend/prisma/seed.ts`:** Reduzido de **671 linhas físicas (624 não-vazias)** para **20 linhas físicas (17 não-vazias)**, atuando como *entrypoint* enxuto para 6 submódulos declarativos e motor de execução (`<= 198` linhas físicas) em `backend/prisma/seed/`:
  - `seedRunner.ts`: `198` físicas / `174` não-vazias
  - `schedulesCatalog.ts`: `161` físicas / `157` não-vazias
  - `types.ts`: `132` físicas / `118` não-vazias
  - `infrastructureCatalog.ts`: `121` físicas / `116` não-vazias
  - `academicCatalog.ts`: `80` físicas / `76` não-vazias
  - `index.ts`: `5` físicas / `5` não-vazias
- **✅ RESOLVIDO (Spec 002) — `backend/src/services/OccupancyEngineService.ts`:** Reduzido de **709 linhas físicas (629 não-vazias)** para **85 linhas físicas (77 não-vazias)** na Spec 002 (atualmente **86 físicas / 78 não-vazias** pós-Spec 006), atuando como *Facade* para 6 submódulos coesos e abaixo do limite de 200 linhas em `backend/src/services/occupancy/`:
  - `occupancyChangeResolvers.ts`: `197` físicas / `179` não-vazias
  - `occupancyPrecedenceEvaluator.ts`: `147` físicas / `134` não-vazias
  - `occupancyAllocationValidator.ts`: `146` físicas / `129` não-vazias (era `113`/`100` na Spec 002; estendido na Spec 006)
  - `occupancySearchFilter.ts`: `97` físicas / `83` não-vazias
  - `occupancyPresentation.ts`: `50` físicas / `46` não-vazias
  - `index.ts`: `28` físicas / `24` não-vazias (era `27`/`23` na Spec 002; estendido na Spec 006)

### Arquivos Ativos Acima de 200 Linhas (Auditoria Completa `.ts` / `.tsx`)
**✅ 0 arquivos de código ativos acima de 200 linhas físicas** no repositório (`backend/src`, `backend/prisma` e `frontend/src` — 100% em conformidade com o teto de **200 linhas físicas** de `AGENTS.md` pós-Spec 011).

| # | Arquivo | Linhas Físicas | Linhas Não-Vazias | Camada | Tipo | Severidade | Diagnóstico Arquitetural |
| :- | :--- | :---: | :---: | :--- | :--- | :---: | :--- |
| — | *Nenhum arquivo `.ts` ou `.tsx` ativo excede 200 linhas* | — | — | — | — | — | Todos os arquivos permanecem `<= 200` linhas físicas pós-**Spec 011** (`CrudController.ts` `191 -> 156` com `crudSchemas.ts` `65`, `infrastructureCrudService.ts` `189` com `environmentSpatialResolver.ts` `172`, `academicShifts.ts` `136`, `seedRunner.ts` `198` com `spatialPositionsCatalog.ts` `100`, `useHistoryAndCrud.ts` `197`, `OfficialScheduleAllocationForm.tsx` `191`, `MapFloatingHeader.tsx` `194`), além da remoção de 4 catálogos estáticos obsoletos. |

---

### 1.1. Detalhamento do Acoplamento entre Regra de Negócio e Apresentação

1. **Lógica de Negócio e Domínio Presentes no Frontend:**
   - **✅ RESOLVIDO (Spec 009) — Formatação de Status e Avisos (`occupancyPresentation.ts`, `buildSpatialNodes.ts` e `MapRoomChangesAccordion.tsx`):** Toda a apresentação visual e formatação de avisos foi centralizada em `frontend/src/utils/occupancyPresentation.ts` (`154` físicas / `140` não-vazias) derivada exclusivamente de `status` e dos campos estruturados de `activeChange`, eliminando todas as leituras e declarações `@deprecated` (`statusLabel`, `visualColor`, `VisualColorName`, `hexColor`, `formattedNotice`) em `types/occupancy.ts`, `buildSpatialNodes.ts` (`126` / `111`), `dynamicSpatialPlacement.ts` (`177` / `159`), `MapRoomChangesAccordion.tsx` (`104` / `98`), `MapHoverTooltip.tsx` (`123` / `112`), `OperationsScopeStepFields.tsx` (`149` / `144`), `OperationsDestinationAndReasonFields.tsx` (`114` / `110`) e `mapCameraAndUi.ts` (`104` / `95`), validado em `occupancyPresentation.spec.ts` (`175` / `158`).
   - **✅ PARCIALMENTE RESOLVIDO (Spec 009) — Cálculo da Aula Atual do Estudante (`mapSearchAndGuideUtils.ts` e `useMapSearchAndGuide.ts`):** A lógica pura de resolução do guia foi consolidada em `frontend/src/components/map/mapSearchAndGuideUtils.ts` (`164` físicas / `144` não-vazias — `resolveStudentSmartGuide` e `findStudentTargetRoomCode`), eliminando a duplicação entre `useMapSearchAndGuide.ts` (`86` / `76`) e `MapPage.tsx` (`184` / `169`). *Escopo remanescente futuro:* eventual migração para endpoint dedicado no backend caso desejado.
   - **✅ PARCIALMENTE RESOLVIDO (Spec 009) — Duplicação da Busca Textual (`mapSearchAndGuideUtils.ts` vs. `occupancySearchFilter.ts`):** A busca textual no cliente foi consolidada em `matchesSpatialNodeSearch` / `filterSpatialNodesForSearch` dentro de `mapSearchAndGuideUtils.ts` (incluindo `subjectCode`, alinhado a `backend/src/services/occupancy/occupancySearchFilter.ts`), validada em `mapSearchAndGuideUtils.spec.ts` (`177` / `159`). *Escopo remanescente futuro:* delegação opcional para busca server-side.
   - **✅ RESOLVIDO (Spec 009) — Forçamento de Horário Simulado (`App.tsx`):** A função `getDefaultInitialTimestamp()` foi removida de `frontend/src/App.tsx`, inicializando `simulatedAt` como `undefined` para leitura real em tempo real (`"Agora"`, `RN12` no fuso `America/Sao_Paulo`).

2. **Acoplamento Inverso no Backend (Backend Conhecendo UI e Furo de Camadas):**
   - **✅ PARCIALMENTE RESOLVIDO (Spec 009 — Desacoplamento no Cliente) — Campos Visuais Legados no DTO (`occupancyPresentation.ts` e `occupancy.types.ts`):** Na Spec 002, cores hexadecimais e `formattedNotice` foram marcados como `@deprecated` em `backend/src/types/occupancy.types.ts`. Na **Spec 009**, o cliente deixou de ler e declarar todos os campos `@deprecated` (`statusLabel`, `visualColor`, `VisualColorName`, `hexColor`, `formattedNotice`), permanecendo no backend apenas por retrocompatibilidade HTTP até eventual remoção de contrato.
   - **✅ RESOLVIDO (Spec 008) — Furo de Camadas Arquiteturais (`CrudService.ts`, `OperationService.ts`, `ScheduleService.ts`):** Todo acesso direto a `prisma.*` e `$transaction` nos serviços foi isolado em `backend/src/repositories/` (`transaction.repository.ts`, `impediment.repository.ts`, `operation.repository.ts`, `infrastructure.repository.ts`, `academic.repository.ts`, `schedule.repository.ts`), zerando referências a `config/prisma` e `prisma.` em `backend/src/services/**` e permitindo testes unitários isolados com mocks em `operationModules.spec.ts` (`191` físicas / `169` não-vazias) e `crudAndScheduleModules.spec.ts` (`192` físicas / `170` não-vazias). Além disso, a formatação de alertas de UI da agenda foi isolada em `backend/src/services/schedules/scheduleAgendaPresentation.ts` (`171` físicas / `159` não-vazias).

---

## 2. Pontos Frágeis de Responsividade (Mobile vs. Desktop)

A aplicação utiliza um layout de **mapa em tela cheia com elementos flutuantes ancorados (`fixed`)**. Em telas menores que `768px` e em dispositivos com suporte a toque, foram identificadas **7 fragilidades críticas** (**todas resolvidas na Spec 010**):

### 2.1. Uso de `100vh` (`h-screen`) em vez de `100dvh` (`MapPage.tsx` e `App.tsx`) — ✅ RESOLVIDO (Spec 010)
- **Localização:** `frontend/src/pages/MapPage.tsx` (`186` físicas / `171` não-vazias), `frontend/src/App.tsx` (`90` físicas / `81` não-vazias), `frontend/src/components/AppOverlayDialog.tsx` (`195` físicas / `181` não-vazias) e `frontend/src/components/map/MapRoomDetailsCard.tsx` (`112` físicas / `103` não-vazias).
- **Resolução (Spec 010 / Fila `#13`):** Substituído `h-screen` por `h-[100dvh]` em `App.tsx` e `MapPage.tsx`, migradas as alturas máximas para `dvh` (`max-h-[92dvh] sm:max-h-[90dvh]` em `AppOverlayDialog.tsx`, `max-h-[46dvh]` / `28dvh` / `76dvh` e `md:max-h-[78dvh]` em `MapRoomDetailsCard.tsx`, `max-h-[40dvh]` em `MapSearchDropdown.tsx` `77` / `74`), e ajustado o toast Socket.IO de `App.tsx` (`bottom-20 md:bottom-4 inset-x-3 sm:inset-x-0`), evitando cortes por barras retráteis mobile.

### 2.2. Colisão e Oclusão de Elementos Flutuantes em Telas Mobile — ✅ RESOLVIDO (Spec 010)
- **Localização:** `frontend/src/pages/MapPage.tsx` (`186` / `171`), `frontend/src/components/map/MapRoomDetailsCard.tsx` (`112` / `103`), `frontend/src/components/map/MapRoomDetailsContent.tsx` (`138` / `128`), `frontend/src/components/map/MapStudentGuideCard.tsx` (`134` / `125`) e `frontend/src/components/map/MapZoomControls.tsx` (`103` / `98`).
- **Resolução (Spec 010 / Fila `#15`):** `MapRoomDetailsCard.tsx` foi convertido em **Bottom Sheet retrátil no mobile (`< 768px`)** (`max-h-[46dvh]` padrão, `max-h-[28dvh]` com rota ativa, expansível a `max-h-[76dvh]`, preservando o card lateral em `md:`), extraindo `MapRoomDetailsContent.tsx`. `MapPage.tsx` propaga `hasSelectedRoom={Boolean(selectedNode)}` para ocultar `MapStudentGuideCard`, `MapZoomControls` e o gatilho mobile de `MapStatusLegend` em `< 768px` quando há sala ativa, e `MapStudentGuideCard.tsx` foi reposicionado para `top-48 sm:top-[9.25rem]` (sem `md:top-28`) abaixo do cabeçalho.

### 2.3. Tooltip de Hover Retido em Dispositivos Touch — ✅ RESOLVIDO (Spec 010)
- **Localização:** `frontend/src/index.css` (`100` / `86`), `frontend/src/components/map/MapHoverTooltip.tsx` (`123` / `112`), `frontend/src/components/map/MapRoomNode.tsx` (`190` / `181`), `frontend/src/components/map/useMapPointerGestures.ts` (`166` / `152`), `frontend/src/components/map/useMapPanZoom.ts` (`194` / `178`), `frontend/src/components/CampusMap2D.tsx` (`188` / `169`) e `frontend/src/components/map/mapRouteAndTouchUtils.ts` (`130` / `114`).
- **Resolução (Spec 010 / Fila `#14`):** Implementada supressão em 3 camadas: (1) `MapRoomNode.tsx` substituiu `onMouseEnter`/`onMouseLeave` por `onPointerEnter`/`onPointerLeave` filtrando `e.pointerType === 'mouse'`; (2) `useMapPointerGestures.ts` e `useMapPanZoom.ts` registram `lastTouchAtRef` em `onTouchStart`, enquanto `CampusMap2D.tsx` aplica `shouldSuppressMapHover(lastTouchAtRef.current)` (`TOUCH_HOVER_COOLDOWN_MS = 1200` + `isCoarseOrNoHoverPointer()`) e limpa `setHoveredInfo(null)` em `handleRoomClick`; (3) `index.css` oculta `.map-hover-tooltip` via `@media (pointer: coarse), (hover: none)`.

### 2.4. Redefinição Involuntária da Câmera ao Abrir o Teclado Virtual — ✅ RESOLVIDO (Spec 010)
- **Localização:** `frontend/src/components/map/mapCameraTypes.ts` (`165` / `149`) e `frontend/src/components/map/useMapPanZoom.ts` (`194` / `178`).
- **Resolução (Spec 010 / Fila `#13`):** Adicionados `VIEWPORT_WIDTH_RESIZE_THRESHOLD = 48` e `shouldRecenterOnViewportResize` em `mapCameraTypes.ts`; `useMapPanZoom.ts` guarda `lastViewportWidthRef` e ignora eventos `window.resize` com variação horizontal `< 48px` (ex.: abertura/fechamento do teclado virtual mobile), recentralizando apenas em rotações ou redimensionamentos horizontais reais.

### 2.5. Legenda de Cores Oculta em Dispositivos Móveis — ✅ RESOLVIDO (Spec 010)
- **Localização:** `frontend/src/components/map/MapStatusLegend.tsx` (`93` físicas / `86` não-vazias).
- **Resolução (Spec 010 / Fila `#15`):** Mantida a barra inline desktop (`hidden lg:flex`) e adicionado para `< 1024px` (`lg:hidden`, oculto em `< md:` quando `hasSelectedRoom` está ativo) botão flutuante `>= 44x44px` (`aria-expanded`, `aria-controls`) que abre popover ancorado acima com todos os itens de `MAP_LEGEND_ITEMS` e botão de fechamento acessível.

### 2.6. Alvos de Toque Reduzidos e Navegação Oculta nos Modais — ✅ RESOLVIDO (Spec 010)
- **Localização:** `frontend/src/components/map/MapFloatingHeader.tsx` (`189` / `175`), `frontend/src/components/map/MapHeaderQuickActions.tsx` (`136` / `128`), `frontend/src/components/map/MapFilterBar.tsx` (`77` / `72`), `frontend/src/components/map/MapTimeSimulatorPopover.tsx` (`124` / `115`), `frontend/src/components/map/MapRoomChangesAccordion.tsx` (`104` / `98`), `frontend/src/components/map/MapRoomDetailsContent.tsx` (`138` / `128`), `frontend/src/components/map/MapStudentGuideCard.tsx` (`134` / `125`) e `frontend/src/components/AppOverlayDialog.tsx` (`195` / `181`).
- **Resolução (Spec 010 / Fila `#15`):** Garantidos alvos mínimos `>= 44x44px` (`min-h-[44px] min-w-[44px]`) em todos os controles primários do cabeçalho, botão centralizador `UNIFIO` visível no mobile (`aria-label="Centralizar Mapa UNIFIO"`), quebra `flex-wrap sm:flex-nowrap` preservando o campo de busca (`min-w-0`), filtros, simulador, acordeão e detalhes. Em `AppOverlayDialog.tsx`, removida a classe `hidden md:flex` da barra de abas (`Agenda | Operações | Histórico & CRUD` rolável e acessível no mobile) e aplicado `flex-wrap md:flex-nowrap` com `"Voltar ao Mapa"` `min-h-[44px]`.

### 2.7. Enquadramento de Rotas com Fator de Escala Fixo — ✅ RESOLVIDO (Spec 010)
- **Localização:** `frontend/src/constants/map/mapCameraAndUi.ts` (`105` / `96`), `frontend/src/components/map/mapRouteAndTouchUtils.ts` (`130` / `114`), `frontend/src/components/map/mapCameraTypes.ts` (`165` / `149`) e `frontend/src/components/map/useMapPanZoom.ts` (`194` / `178`).
- **Resolução (Spec 010 / Fila `#14`):** Ajustado `MAP_CAMERA_CONFIG.minScale` (`0.22`) e adicionado `maxRouteScale` (`1.05`) em `mapCameraAndUi.ts`. `computeRouteTransform` passou a delegar para `computeDynamicRouteTransform` (`collectRoutePoints`, `computeRouteBoundingBox`, `getRouteSafeViewportPadding`), calculando o *bounding box* real de `routeWaypoints` + destino e ajustando escala e translação à área segura da viewport (`360x800` e `1366x768`), validado em `mapResponsiveAndCamera.spec.ts` (`176` / `159`).

---

## 3. Dados *Hardcoded* que Devem Vir de uma API / Banco de Dados Real

Para que o sistema passe de protótipo/MVP para produção integrado aos sistemas institucionais da UNIFIO, os seguintes dados devem ser dinamizados:

### 3.1. Coordenadas Espaciais, Blocos e Ambientes Não-Acadêmicos — ✅ RESOLVIDO (Spec 011)
- **Onde estava fixo:** `frontend/src/constants/spatial/` (`centralBlocksRooms.ts`, `campusContextRooms.ts`, `block7Rooms.ts`, `rawSpatialCatalog.ts`), `frontend/src/constants/mapConfig.ts` (`CAMPUS_BLOCKS_CONFIG`) e `backend/src/services/crud/infrastructureCrudService.ts` (linha 141) / `infrastructure.repository.ts` (linha 116).
- **Resolução (Spec 011 / Filas `#18` e `#19`):**
  1. **Backend (`#18`):** Removido o placeholder `{ x: 1, y: 1, width: 1, height: 1 }` de `infrastructureCrudService.ts` (`189` físicas / `171` não-vazias) e `infrastructure.repository.ts` (`154` / `140`), criando `environmentSpatialResolver.ts` (`172` / `152`) para resolver coordenadas SVG reais sem colisão (`>= 38px`) considerando irmãos do bloco; `occupancy.types.ts` (`185` / `171`) passou a tipar `EnvironmentMapPositionDTO`; `crudSchemas.ts` (`65` / `56`) reduziu `CrudController.ts` (`191 -> 156` físicas / `142` não-vazias) aceitando `mapPosition` opcional.
  2. **Seed PostgreSQL (`#18`):** `backend/prisma/seed/` (`spatialPositionsCatalog.ts` `100` / `84`, `infrastructureCatalog.ts` `90` / `84`, `types.ts` `140` / `126`, `seedRunner.ts` `198` / `174`, `index.ts` `6` / `6`) agora persiste os **9 blocos**, **12 andares** e **23 ambientes** (12 salas acadêmicas + 11 pontos físicos `b1-sec` a `lasp`) com coordenadas SVG reais e `routeWaypoints`.
  3. **Frontend (`#19`):** Excluídos os 4 catálogos estáticos obsoletos (`centralBlocksRooms.ts`, `campusContextRooms.ts`, `block7Rooms.ts`, `rawSpatialCatalog.ts`); `buildSpatialNodes.ts` (`121` / `106`) e `MapBlocksLayer.tsx` (`171` / `157`) consomem `env.mapPosition` (`EnvironmentMapPosition` em `types/occupancy.ts` `133` / `123`) diretamente da API sem listas fixas `roomCodes`, validado em `spatialNodes.spec.ts` (`166`), `dynamicSpatialNodes.spec.ts` (`179`) e `mapResponsiveAndCamera.spec.ts` (`162`).

### 3.2. Lista de Turmas Oficiais (`OFFICIAL_CLASS_GROUPS`) e Credenciais de Demonstração — ✅ RESOLVIDO (Spec 011)
- **Onde estava fixo:** `frontend/src/components/auth/loginModalPresets.ts`, `frontend/src/context/AuthContext.tsx`, `frontend/src/components/auth/LoginModalDialog.tsx`, `frontend/src/components/auth/LoginCredentialsFields.tsx`, `frontend/src/components/map/MapFilterBar.tsx`, `frontend/src/components/operations/OperationsRestrictedGuard.tsx` e `frontend/src/pages/HistoryAndCrudPage.tsx`.
- **Resolução (Spec 011 / Fila `#16`):**
  1. Removida `OFFICIAL_CLASS_GROUPS` de `loginModalPresets.ts` (`58` / `53`), `AuthContext.tsx` (`146` / `129`) e `MapFilterBar.tsx` (`100` / `93`); `AuthProvider` consome `GET /api/v1/academic/catalog` via React Query (`['academic-catalog']`) expondo `availableClassGroups` dinamicamente ao `MapFilterBar` e `LoginCredentialsFields` (`133` / `126`).
  2. `DEMO_LOGIN_PROFILES` e `getInitialDemoCredentials()` foram isolados sob `import.meta.env.DEV` em `loginModalPresets.ts`, botões administrativos usam rótulos neutros em `OperationsRestrictedGuard.tsx` (`33` / `31`) e `HistoryAndCrudPage.tsx` (`169` / `158`), e o bundle de produção `frontend/dist/assets/*.js` foi auditado com zero ocorrências de credenciais demo (`authAndConfigDynamic.spec.tsx` `194` / `183`).

### 3.3. Horários de Turno Letivo e Presets de Simulação — ✅ RESOLVIDO (Spec 011)
- **Onde estava fixo:** `backend/src/websocket/shiftScheduler.ts`, `frontend/src/components/history-crud/historyCrudConstants.ts` e `frontend/src/constants/map/mapCameraAndUi.ts`.
- **Resolução (Spec 011 / Filas `#16` e `#17`):**
  1. **Backend (`#17`):** Criado `backend/src/config/academicShifts.ts` (`136` / `119`) com schemas Zod e defaults parametrizáveis via `SHIFT_TRANSITIONS_JSON`, `SHIFT_ACTIVE_DAYS`, `ACADEMIC_SLOTS_JSON` e `SIMULATION_PRESETS_JSON`; `shiftScheduler.ts` (`74` / `63`) aceita `ShiftSchedulerOptions` e expõe `stopShiftTransitionScheduler()`; `ScheduleController.ts` (`105` / `91`) e `routes/index.ts` (`102` / `91`) expõem `GET /api/v1/schedules/config`.
  2. **Frontend (`#16`):** `occupancyAgendaApi.ts` (`40` / `37`) expõe `fetchScheduleConfig()`; `useMapSearchAndGuide.ts` (`100` / `87`), `MapPage.tsx` (`179` / `164`), `MapFloatingHeader.tsx` (`194` / `180`) e `MapTimeSimulatorPopover.tsx` (`133` / `124`) consomem presets dinâmicos (`VITE_SIMULATION_PRESETS_JSON` / `/schedules/config`); `historyCrudConstants.ts` (`118` / `102`), `useHistoryAndCrud.ts` (`197` / `182`), `AcademicCrudTab.tsx` (`49` / `45`) e `OfficialScheduleAllocationForm.tsx` (`191` / `174`) suportam slots dinâmicos da API (`VITE_SCHEDULE_SLOTS_JSON` / `/schedules/config`) e alocação em horário personalizado (`CUSTOM` `HH:mm-HH:mm`).

### 3.4. Prazos Padrão e Segredos de Ambiente — ✅ RESOLVIDO (Spec 011)
- **Onde estava fixo:** `backend/src/services/operations/operationScopeValidator.ts` (linha 24), `backend/src/services/schedules/scheduleManagementService.ts` (linhas 19–20) e `backend/src/config/env.ts` (linhas 8–11).
- **Resolução (Spec 011 / Fila `#17`):**
  - `backend/src/config/env.ts` (`115` / `105`) exporta `resolveEnvConfig()`, exigindo `DATABASE_URL` e `JWT_SECRET` não-vazios quando `NODE_ENV=production` (lançando `Error` explícito sem fallbacks inseguros);
  - `operationScopeValidator.ts` (`188` / `165`) substituiu o literal `7` por `env.DEFAULT_OPERATION_DURATION_DAYS`;
  - `timezone.ts` (`182` / `158`) adicionou `buildSaoPauloYearBounds()` e `scheduleManagementService.ts` (`127` / `110`) substituiu `'2026-01-01'`/`'2026-12-31'` por cálculo dinâmico no fuso `America/Sao_Paulo` (`RN12`) com override opcional via `DEFAULT_SCHEDULE_VALID_FROM`/`UNTIL`, validado em `spec011EnvAndScheduler.spec.ts` (`173` / `150`).

### 3.5. Carga Inicial de Dados (`seed.ts`) vs. Sincronização Acadêmica — ✅ PARCIALMENTE RESOLVIDO (Spec 004 + Spec 011)
- **Onde está localizado:** `backend/prisma/seed.ts` (`20` linhas físicas / `17` não-vazias) e 7 submódulos declarativos em `backend/prisma/seed/*.ts` (`<= 198` linhas físicas cada).
- **Status e Escopo Remanescente:** A decomposição procedural e abstração declarativa foram concluídas na **Spec 004** (`671 -> 20` linhas físicas). Na **Spec 011 (Fila `#18`)**, o catálogo persistido passou a incluir todos os **9 blocos**, **12 andares** e **23 ambientes** (12 salas + 11 pontos físicos `b1-sec` a `lasp`) com coordenadas SVG reais e `routeWaypoints` em `spatialPositionsCatalog.ts` (`100` / `84`) e `infrastructureCatalog.ts` (`90` / `84`). Permanece pendente apenas a futura integração por conectores automatizados com o ERP institucional da UNIFIO (`Fora do escopo` da Spec 011).

---

## 4. Onde o Código Pode Estar Quebrando (Bugs Latentes e Riscos em Runtime)

Mapeamento de comportamentos anômalos, inconsistências de concorrência ou falhas funcionais presentes na implementação (todos cobertos por testes diagnósticos automatizados criados na Spec 001 em `backend/tests/integration/techDebt.bugs.spec.ts` e `frontend/src/constants/spatial/__tests__/spatialNodes.spec.ts`):

### 4.1. Quebra na Seleção de Aulas em Dias Diferentes de Segunda-Feira — ✅ RESOLVIDO (Spec 006 + Spec 007)
- **Localização:** `backend/src/services/OperationService.ts` (**✅ resolvido na Spec 006**) e `frontend/src/utils/timezone.ts`, `frontend/src/pages/OperationsAdminPage.tsx`, `frontend/src/services/api.ts` (**✅ resolvido na Spec 007**).
- **Resolução:**
  1. **✅ Backend (`Spec 006` / Fila `#04`):** Removido o fallback semanal de Segunda a Sexta em `OperationService.ts`, passando a respeitar estritamente `input.dayOfWeek` ou o dia derivado em `America/Sao_Paulo` (`startsAt` / `referenceAt`).
  2. **✅ Frontend (`Spec 007` / Fila `#05`):** Extraído `frontend/src/utils/timezone.ts` (`getSaoPauloDayOfWeek`, `WEEKDAY_OPTIONS_PT` em `America/Sao_Paulo` / `hourCycle: 'h23'`), substituído `dayOfWeek: 1` fixo por `selectedDayOfWeek` dinâmico com seletor sincronizado em `OperationsAdminPage.tsx` e propagado `dayOfWeek` opcional em `registerOperationalChange` (`services/api.ts`).

### 4.2. Dessincronia entre o Simulador Temporal e o Relógio Real do Backend — ✅ RESOLVIDO (Spec 006 + Spec 007 + Spec 009)
- **Localização:** `backend/src/services/OperationService.ts`, `backend/src/controllers/OperationController.ts`, `backend/src/utils/timezone.ts`, `backend/src/repositories/environment.repository.ts`, `backend/src/services/OccupancyEngineService.ts`, `backend/src/services/occupancy/occupancyChangeResolvers.ts`, `backend/src/services/occupancy/occupancyAllocationValidator.ts` (**✅ resolvido na Spec 006**); `frontend/src/utils/timezone.ts`, `frontend/src/services/api.ts`, `frontend/src/pages/OperationsAdminPage.tsx`, `frontend/src/pages/MapPage.tsx`, `frontend/src/components/map/MapFloatingHeader.tsx` (**✅ resolvido na Spec 007**); e `frontend/src/App.tsx` (**✅ resolvido na Spec 009**).
- **Resolução Completa:**
  1. **✅ Backend (`Spec 006` / Fila `#04`):** Adicionado `resolveSaoPauloReferenceDate` (`timezone.ts`), suporte a `referenceAt` opcional (`register`, `release`, `revoke`, `listActive?at=`) em `OperationController.ts` / `OperationService.ts`, exportado `isImpedimentActiveAt` (`occupancyChangeResolvers.ts`) e alinhada a consulta de impedimentos em `environment.repository.ts` (`{ OR: [{ releasedAt: null }, { releasedAt: { gt: at } }] }`) com `OccupancyEngineService.ts` e `occupancyAllocationValidator.ts`.
  2. **✅ Frontend — Propagação Temporal (`Spec 007` / Fila `#05`):** `services/api.ts` (`registerOperationalChange`, `fetchActiveOperations`, `releaseImpedimentRequest`, `revokeOperationRequest`), `OperationsAdminPage.tsx` e `MapPage.tsx` (`handleReleaseImpediment`) passaram a propagar `referenceAt: simulatedAt` e `?at=simulatedAt`, e `MapFloatingHeader.tsx` passou a sincronizar `simDate`/`simTime` via `resolveSimulatorFieldsSP` em `America/Sao_Paulo`.
  3. **✅ Frontend — Tempo Real Inicial (`Spec 009` / Fila `#12`):** Removida a função `getDefaultInitialTimestamp()` de `frontend/src/App.tsx` (`90` físicas / `81` não-vazias), inicializando `simulatedAt` com `undefined` (modo `"Agora"` em tempo real no fuso `America/Sao_Paulo`).

### 4.3. Ambientes Criados no CRUD Não Aparecem no Mapa e Quebram o Foco — ✅ RESOLVIDO (Spec 007)
- **Localização:** `frontend/src/constants/spatial/blockAnchors.ts`, `frontend/src/constants/spatial/dynamicSpatialPlacement.ts`, `frontend/src/constants/spatial/buildSpatialNodes.ts`, `frontend/src/constants/mapConfig.ts`, `frontend/src/components/map/MapBlocksLayer.tsx`, `frontend/src/components/CampusMap2D.tsx`, `frontend/src/components/map/useMapPanZoom.ts`, `frontend/src/pages/MapPage.tsx` e `frontend/src/App.tsx` (**Fila `#06`**).
- **Resolução:** Extraídos `CAMPUS_BLOCK_ANCHORS` (`blockAnchors.ts`) e `buildDynamicSpatialLandmark` (`dynamicSpatialPlacement.ts`, grafo acíclico sem colisão `>= 38px` e suporte a blocos inéditos), integrados em `buildSpatialNodes.ts` e `CAMPUS_BLOCKS_CONFIG` (`mapConfig.ts`). `MapBlocksLayer.tsx` passou a desenhar nós dinâmicos no grupo do bloco correspondente e em `<g id="group-dynamic-blocks">` alinhado por `node.blockOrigin`; `CampusMap2D.tsx`, `useMapPanZoom.ts`, `useMapSearchAndGuide.ts`, `MapPage.tsx` e `App.tsx` (`focusRequest`) passaram a resolver `code` ou `id` e aguardar refetches com `pendingFocusRef` sem sobrescrita de `recenterCampus()`, validado em `spatialNodes.spec.ts` e `dynamicSpatialNodes.spec.ts`.

### 4.4. Bloqueio Temporário Impede Cadastro de Grade Semestral — ✅ RESOLVIDO (Spec 006)
- **Localização:** `backend/src/types/occupancy.types.ts`, `backend/src/services/occupancy/occupancyAllocationValidator.ts` e `backend/src/services/ScheduleService.ts` (**Fila `#03`**).
- **Resolução:** Introduzido `allocationMode?: 'OPERATIONAL_TRANSFER' | 'OFFICIAL_SCHEDULE'` em `AllocationAvailabilityParams`, permitindo em `ScheduleService.createSchedule` (`OFFICIAL_SCHEDULE`) o cadastro de grade semestral sob manutenções pontuais finitas (`201 Created`) enquanto preserva bloqueio (`409 SCHEDULE_CONFLICT`) para impedimentos sem prazo (`endsAt === null`), impedimentos que cubram 100% da vigência `[validFrom, validUntil]` (`RN05`/`RN07`) e conflitos recorrentes (`RN10`).

### 4.5. Inativação de Bloco Ignorada pelo Motor de Ocupação — ✅ RESOLVIDO (Spec 006)
- **Localização:** `backend/src/services/occupancy/occupancyPrecedenceEvaluator.ts`, `backend/src/services/occupancy/occupancyAllocationValidator.ts`, `backend/src/controllers/CrudController.ts` e `backend/src/routes/index.ts` (**Fila `#02`**).
- **Resolução:** `occupancyPrecedenceEvaluator.ts` e `occupancyAllocationValidator.ts` passaram a verificar `!env.isActive || !env.floor.block.isActive` (classificando como `INACTIVE`, `precedenceLevel: 1` e bloqueando alocações por `RN06`), e a rota administrativa `PATCH /api/v1/blocks/:id/active` (`authenticate`, `requireAdmin`) foi exposta em `CrudController.toggleBlockActive` + `routes/index.ts` com emissão de `occupancy:updated`.

### 4.6. Tratamento Incompleto de Erros do Prisma Causando Falhas 500 — ✅ RESOLVIDO (Spec 006)
- **Localização:** `backend/src/middlewares/error.middleware.ts` (**Fila `#01`**).
- **Resolução:** `errorHandler` passou a mapear `Prisma.PrismaClientKnownRequestError` `P2025` (`404 RECORD_NOT_FOUND`), `P2003` (`400 FOREIGN_KEY_VIOLATION`) e `P2023` (`400 INVALID_IDENTIFIER`), preservando `P2002` (`409 UNIQUE_CONSTRAINT_VIOLATION`) sem vazar `500 INTERNAL_SERVER_ERROR`.

---

## 5. Fila Ordenada de Execução e Roadmap de Specs (`#01` a `#19`)

Esta fila consolida e prioriza todos os débitos pendentes das Seções 1 a 4 seguindo estritamente as diretrizes do repositório:
1. **Prioridade Inviolável (`AGENTS.md`):** **1º Bugs em Runtime (Seção 4)** -> **2º Arquivos `> 200` Linhas e Acoplamento (Seção 1)** -> **3º Responsividade Mobile-First e Touch UI (Seção 2)** -> **4º Dinamização de Dados Hardcoded e Produção (Seção 3)**.
2. **Isolamento de Camadas (`worktrees-backend-frontend`):** Nenhum item atômico (`#01` a `#19`) mistura `backend/**` e `frontend/**`. Itens híbridos (como `4.1`/`4.2`, `3.1` e `3.3`) foram fatiados em entradas independentes `[BACKEND]` e `[FRONTEND]` com pré-requisitos explícitos.
3. **Invariantes Obrigatórias:** Todas as verificações temporais respeitam o fuso oficial **`America/Sao_Paulo`** (`RN12`) e todas as validações visuais mobile/desktop cobrem os viewports **`360x800`** e **`1366x768`**.

### Onda 1 — Correção de Bugs em Runtime e Falhas Lógicas (Seção 4: `#01` a `#06`)

| Posição | Camada | Ref. `TECH_DEBT` | Severidade | Descrição & Arquivos Alvo Verificados | Pré-requisitos | Checker de Verificação | Spec Sugerida |
| :---: | :--- | :---: | :---: | :--- | :--- | :--- | :---: |
| **`#01`** | `[BACKEND]` | `4.6` | 🔴 Alta | **✅ RESOLVIDO (Spec 006):** Mapeado Prisma `P2025` (`404 RECORD_NOT_FOUND`), `P2003` (`400 FOREIGN_KEY_VIOLATION`) e `P2023` (`400 INVALID_IDENTIFIER`) preservando `P2002` (`409`) em `backend/src/middlewares/error.middleware.ts`, validado em `techDebt.bugs.spec.ts` e `spec006.regression.spec.ts`. | Nenhum | `cd backend; npx tsc --noEmit; npm test` | **Spec 006 (Concluída)** |
| **`#02`** | `[BACKEND]` | `4.5` | 🔴 Alta | **✅ RESOLVIDO (Spec 006):** Propagado `!env.floor.block.isActive` (`INACTIVE` / `RN06`) em `occupancyPrecedenceEvaluator.ts` e `occupancyAllocationValidator.ts`, e exposto `PATCH /api/v1/blocks/:id/active` em `CrudController.ts` e `routes/index.ts` com evento `occupancy:updated`. | `#01` | `cd backend; npx tsc --noEmit; npm test` | **Spec 006 (Concluída)** |
| **`#03`** | `[BACKEND]` | `4.4` | 🔴 Alta | **✅ RESOLVIDO (Spec 006):** Adicionado `allocationMode: 'OFFICIAL_SCHEDULE'` em `occupancy.types.ts`, `occupancyAllocationValidator.ts` e `ScheduleService.createSchedule`, permitindo grade semestral sob manutenção pontual finita enquanto mantém `RN05`/`RN07`/`RN10`. | `#01` | `cd backend; npx tsc --noEmit; npm test` | **Spec 006 (Concluída)** |
| **`#04`** | `[BACKEND]` | `4.1`, `4.2` | 🔴 Crítica | **✅ RESOLVIDO (Spec 006):** Removido fallback semanal em `OperationService.ts`, adicionado `resolveSaoPauloReferenceDate` (`timezone.ts`) e suporte a `referenceAt`/`?at=` em `OperationController.ts`/`OperationService.ts`, alinhando `environment.repository.ts`, `OccupancyEngineService.ts`, `occupancyChangeResolvers.ts` (`isImpedimentActiveAt`) e `occupancyAllocationValidator.ts`. | `#01` | `cd backend; npx tsc --noEmit; npm test` | **Spec 006 (Concluída)** |
| **`#05`** | `[FRONTEND]` | `4.1`, `4.2` | 🔴 Crítica | **✅ RESOLVIDO (Spec 007):** Criado `frontend/src/utils/timezone.ts` (`167` físicas / `145` não-vazias) para cálculo dinâmico de `dayOfWeek` e campos do simulador em `America/Sao_Paulo`; atualizado `OperationsAdminPage.tsx` (`selectedDayOfWeek` dinâmico + seletor `0`–`6`), `services/api.ts` (`dayOfWeek`, `referenceAt`, `?at=`), `MapPage.tsx` (`releaseImpedimentRequest(..., simulatedAt)`) e `MapFloatingHeader.tsx`, validado em `timezone.spec.ts`, `operationsApi.spec.ts` e `operationsSync.spec.ts`. | `✅ #04 (Spec 006)` | `cd frontend; npx tsc --noEmit; npm test; npm run build` | **Spec 007 (Concluída)** |
| **`#06`** | `[FRONTEND]` | `4.3` | 🟠 Média-Alta | **✅ RESOLVIDO (Spec 007):** Criados `blockAnchors.ts` (`173` / `170`) e `dynamicSpatialPlacement.ts` (`174` / `157`, grafo acíclico sem colisão `>= 38px`); integrados em `buildSpatialNodes.ts` (`170` / `151`), `mapConfig.ts`, `MapBlocksLayer.tsx` (`171` / `157`), `CampusMap2D.tsx` (`195` / `176`), `useMapPanZoom.ts` (`pendingFocusRef`), `MapPage.tsx` (`185` / `170`) e `App.tsx` (`focusRequest`), validado em `spatialNodes.spec.ts` e `dynamicSpatialNodes.spec.ts`. | Nenhum | `cd frontend; npx tsc --noEmit; npm test; npm run build` | **Spec 007 (Concluída)** |

### Onda 2 — Arquivos `> 200` Linhas e Desacoplamento Arquitetural (Seção 1: `#07` a `#12`)

| Posição | Camada | Ref. `TECH_DEBT` | Severidade | Descrição & Arquivos Alvo Verificados | Pré-requisitos | Checker de Verificação | Spec Sugerida |
| :---: | :--- | :---: | :---: | :--- | :--- | :--- | :---: |
| **`#07`** | `[BACKEND]` | `1.#2` *(resolvido)*, `1.1` | 🟠 Média-Alta | **✅ RESOLVIDO (Spec 008):** `backend/src/services/OperationService.ts` reduzido de `512 -> 58` linhas físicas (`52` não-vazias) como *Facade* para 6 submódulos em `backend/src/services/operations/*` (`<= 187` linhas físicas); `prisma.*` e `$transaction` isolados em `transaction.repository.ts` (`13`), `impediment.repository.ts` (`80`) e `operation.repository.ts` (`137`), validado em `operationModules.spec.ts` (`191`). | `✅ #04 (Spec 006)` | `cd backend; npx tsc --noEmit; npm test` | **Spec 008 (Concluída)** |
| **`#08`** | `[BACKEND]` | `1.#5`, `1.#6` *(resolvidos)*, `1.1` | 🟠 Média | **✅ RESOLVIDO (Spec 008):** `CrudService.ts` reduzido de `362 -> 103` linhas físicas (`89` não-vazias) em 3 submódulos `backend/src/services/crud/*` (`<= 185`) + `infrastructure.repository.ts` (`132`) e `academic.repository.ts` (`113`); `ScheduleService.ts` reduzido de `350 -> 37` linhas físicas (`32` não-vazias) em 4 submódulos `backend/src/services/schedules/*` (`<= 184`, isolando formatação em `scheduleAgendaPresentation.ts`) + `schedule.repository.ts` (`163`), validado em `crudAndScheduleModules.spec.ts` (`192`) com zero `prisma.*` em `services/**`. | `✅ #02, #03 (Spec 006)` | `cd backend; npx tsc --noEmit; npm test` | **Spec 008 (Concluída)** |
| **`#09`** | `[FRONTEND]` | `1.#1` *(resolvido)* | 🔴 Alta | **✅ RESOLVIDO (Spec 009):** `frontend/src/pages/OperationsAdminPage.tsx` reduzido de `677 -> 67` linhas físicas (`62` não-vazias), decomposto em 8 submódulos em `frontend/src/components/operations/*` (`<= 173` linhas físicas), eliminando leituras `@deprecated` de `statusLabel` e mantendo paridade completa de `RN08`, `RN12` e invalidação de cache. | `✅ #05 (Spec 007)` | `cd frontend; npx tsc --noEmit; npm test; npm run build` | **Spec 009 (Concluída)** |
| **`#10`** | `[FRONTEND]` | `1.#3`, `1.#5` *(resolvidos)* | 🟠 Média | **✅ RESOLVIDO (Spec 009):** `frontend/src/pages/AgendaPage.tsx` reduzido de `382 -> 103` linhas físicas (`94` não-vazias) em 6 submódulos `frontend/src/components/agenda/*` (`<= 149` linhas); `frontend/src/context/AuthContext.tsx` reduzido de `349 -> 125` linhas físicas (`109` não-vazias) extraindo `loginModalPresets.ts` (`53`), `LoginCredentialsFields.tsx` (`120`) e `LoginModalDialog.tsx` (`163`). | Nenhum | `cd frontend; npx tsc --noEmit; npm test; npm run build` | **Spec 009 (Concluída)** |
| **`#11`** | `[FRONTEND]` | `1.#2`, `1.#4`, `1.#6`, `1.#7`, `1.#8` *(resolvidos)* | 🟡 Média | **✅ RESOLVIDO (Spec 009):** `App.tsx` (`304 -> 90` + `useOccupancyRealtimeSync.ts` `60` e `AppOverlayDialog.tsx` `163`), `useMapPanZoom.ts` (`370 -> 184` + `mapCameraTypes.ts` `159` e `useMapPointerGestures.ts` `162`), `mapConfig.ts` (`445 -> 10` em 6 submódulos `constants/map/*` `<= 143`), `types/api.ts` (`338 -> 5` em 5 módulos `types/*` `<= 120`) e `services/api.ts` (`300 -> 30` em 5 módulos `services/*` `<= 105`), todos `<= 200` linhas com barrels retrocompatíveis. | `✅ #05, #06 (Spec 007)` | `cd frontend; npx tsc --noEmit; npm test; npm run build` | **Spec 009 (Concluída)** |
| **`#12`** | `[FRONTEND]` | `1.1`, `4.2` *(resolvidos)* | 🟡 Média | **✅ RESOLVIDO (Spec 009):** Criado `utils/occupancyPresentation.ts` (`154` / `140`) e removidos todos os campos/leituras `@deprecated` (`statusLabel`, `visualColor`, `VisualColorName`, `hexColor`, `formattedNotice`) em `types/occupancy.ts`, nós espaciais, tooltips e operações; consolidada busca (`subjectCode`) e guia em `mapSearchAndGuideUtils.ts` (`164` / `144`), removido `getDefaultInitialTimestamp()` de `App.tsx`, e adicionadas 3 suítes Vitest (`<= 177` linhas). | `✅ #09, #11 (Spec 009)` | `cd frontend; npx tsc --noEmit; npm test; npm run build` | **Spec 009 (Concluída)** |

### Onda 3 — Responsividade Mobile-First e Touch UI (Seção 2: `#13` a `#15`)

| Posição | Camada | Ref. `TECH_DEBT` | Severidade | Descrição & Arquivos Alvo Verificados | Pré-requisitos | Checker de Verificação | Spec Sugerida |
| :---: | :--- | :---: | :---: | :--- | :--- | :--- | :---: |
| **`#13`** | `[FRONTEND]` | `2.1`, `2.4` | 🔴 Alta | **✅ RESOLVIDO (Spec 010):** Migrado `h-screen` para `h-[100dvh]` (`App.tsx` `90`, `MapPage.tsx` `186`) e unidades `vh` para `dvh` (`AppOverlayDialog.tsx` `195`, `MapRoomDetailsCard.tsx` `112`, `MapSearchDropdown.tsx` `77`); blindado `useMapPanZoom.ts` (`194`) via `shouldRecenterOnViewportResize` (`mapCameraTypes.ts` `165`, `threshold = 48`) contra abertura de teclado virtual. | `✅ #11 (Spec 009)` | `cd frontend; npx tsc --noEmit; npm test; npm run build` + `mapResponsiveAndCamera.spec.ts` e `mapHudAccessibility.spec.tsx` | **Spec 010 (Concluída)** |
| **`#14`** | `[FRONTEND]` | `2.3`, `2.7` | 🟠 Média | **✅ RESOLVIDO (Spec 010):** Suprimido `MapHoverTooltip` em touch/`pointer: coarse` via `onPointerEnter`/`onPointerLeave` (`MapRoomNode.tsx` `190`), `lastTouchAtRef` + `shouldSuppressMapHover` (`useMapPointerGestures.ts` `166`, `CampusMap2D.tsx` `188`, `mapRouteAndTouchUtils.ts` `130`) e CSS `@media (pointer: coarse), (hover: none)` (`index.css` `100`); implementado *bounding box* dinâmico de rotas (`computeDynamicRouteTransform`, `minScale: 0.22`, `maxRouteScale: 1.05` em `mapCameraAndUi.ts` `105`), validado em `360x800` e `1366x768`. | `✅ #11 (Spec 009)`, `✅ #13 (Spec 010)` | `cd frontend; npx tsc --noEmit; npm test; npm run build` + `mapResponsiveAndCamera.spec.ts` | **Spec 010 (Concluída)** |
| **`#15`** | `[FRONTEND]` | `2.2`, `2.5`, `2.6` | 🔴 Alta | **✅ RESOLVIDO (Spec 010):** Eliminadas colisões de HUD `fixed` com Bottom Sheet retrátil (`MapRoomDetailsCard.tsx` `112` + `MapRoomDetailsContent.tsx` `138`), auto-ocultação mobile via `hasSelectedRoom` (`MapPage.tsx`, `MapStudentGuideCard.tsx` `134`, `MapZoomControls.tsx` `103`, `MapStatusLegend.tsx` `93`), legenda expansível sob demanda em `< 1024px`, alvos `>= 44x44px` (`MapFloatingHeader.tsx` `189`, `MapHeaderQuickActions.tsx` `136`, `MapFilterBar.tsx` `77`, `MapTimeSimulatorPopover.tsx` `124`, `MapRoomChangesAccordion.tsx` `104`) e abas mobile visíveis em `AppOverlayDialog.tsx` (`195`), validado em `mapHudAccessibility.spec.tsx` (`vitest.config.ts` `*.spec.{ts,tsx}`). | `✅ #10 (Spec 009)`, `✅ #13 (Spec 010)` | `cd frontend; npx tsc --noEmit; npm test; npm run build` + `mapHudAccessibility.spec.tsx` + auditoria `<= 200` linhas | **Spec 010 (Concluída)** |

### Onda 4 — Dinamização de Dados Hardcoded e Produção (Seção 3: `#16` a `#19`)

| Posição | Camada | Ref. `TECH_DEBT` | Severidade | Descrição & Arquivos Alvo Verificados | Pré-requisitos | Checker de Verificação | Spec Sugerida |
| :---: | :--- | :---: | :---: | :--- | :--- | :--- | :---: |
| **`#16`** | `[FRONTEND]` | `3.2`, `3.3` (Frontend) | 🟠 Média | **✅ RESOLVIDO (Spec 011):** Removida `OFFICIAL_CLASS_GROUPS` (`loginModalPresets.ts` `58`, `AuthContext.tsx` `146`, `MapFilterBar.tsx` `100`), consumindo turmas de `GET /api/v1/academic/catalog`; credenciais demo restritas a `import.meta.env.DEV` com zero vazamento em `dist/assets/*.js`; presets e slots consumidos de `GET /api/v1/schedules/config` (`VITE_SIMULATION_PRESETS_JSON` / `VITE_SCHEDULE_SLOTS_JSON`) com suporte a horário personalizado `CUSTOM` em `OfficialScheduleAllocationForm.tsx` (`191`), validado em `authAndConfigDynamic.spec.tsx` (`194`). | `✅ #10, #11 (Spec 009)` | `cd frontend; npx tsc --noEmit; npm test; npm run build` | **Spec 011 (Concluída)** |
| **`#17`** | `[BACKEND]` | `3.3` (Backend), `3.4` | 🟠 Média-Alta | **✅ RESOLVIDO (Spec 011):** Extraído `academicShifts.ts` (`136`) e refatorado `env.ts` (`115`) exigindo `DATABASE_URL` e `JWT_SECRET` em `NODE_ENV=production` sem fallback; parametrizado `shiftScheduler.ts` (`74` + `stopShiftTransitionScheduler`), prazo padrão via `env.DEFAULT_OPERATION_DURATION_DAYS` (`operationScopeValidator.ts` `188`), vigência dinâmica em `America/Sao_Paulo` (`timezone.ts` `182` + `scheduleManagementService.ts` `127`) e exposto `GET /api/v1/schedules/config`, validado em `spec011EnvAndScheduler.spec.ts` (`173`). | `✅ #07, #08 (Spec 008)` | `cd backend; npx tsc --noEmit; npm test` | **Spec 011 (Concluída)** |
| **`#18`** | `[BACKEND]` | `3.1`, `3.5` (parcial) | 🟡 Média | **✅ RESOLVIDO (Spec 004 + Spec 011):** Removido placeholder `{ x: 1, y: 1, width: 1, height: 1 }` de `infrastructureCrudService.ts` (`189`) e `infrastructure.repository.ts` (`154`), criado `environmentSpatialResolver.ts` (`172`), tipado `EnvironmentMapPositionDTO` (`occupancy.types.ts` `185`), extraído `crudSchemas.ts` (`65`, `CrudController.ts` `191 -> 156`) e persistidos os **9 blocos**, **12 andares** e **23 ambientes** (12 salas + 11 pontos físicos `b1-sec`..`lasp`) com coordenadas SVG e `routeWaypoints` em `spatialPositionsCatalog.ts` (`100`) + `infrastructureCatalog.ts` (`90`), validado em `spec011SpatialCrud.spec.ts` (`175`), `seedAbstraction.spec.ts` (`175`), `crud.schedules.audit.spec.ts` (`174`) e `occupancy.agenda.spec.ts` (`137`). *(Permanece em `3.5` apenas integração futura com ERP externo.)* | `✅ #08 (Spec 008)` | `cd backend; npx tsc --noEmit; npm run prisma:seed; npm test` | **Spec 011 (Concluída)** |
| **`#19`** | `[FRONTEND]` | `3.1` (Frontend) | 🟡 Média | **✅ RESOLVIDO (Spec 011):** Tipado `EnvironmentMapPosition` (`types/occupancy.ts` `133`); `buildSpatialNodes.ts` (`121`) e `MapBlocksLayer.tsx` (`171`) consomem `env.mapPosition` e os 11 pontos físicos diretamente da API sem listas fixas `roomCodes`; excluídos `centralBlocksRooms.ts`, `campusContextRooms.ts`, `block7Rooms.ts` e `rawSpatialCatalog.ts`, validado em `spatialNodes.spec.ts` (`166`), `dynamicSpatialNodes.spec.ts` (`179`) e `mapResponsiveAndCamera.spec.ts` (`162`) em `360x800` e `1366x768`. | `✅ #06 (Spec 007)`, `✅ #11 (Spec 009)`, `✅ #18 (Spec 011)` | `cd frontend; npx tsc --noEmit; npm test; npm run build` | **Spec 011 (Concluída)** |

---

### Histórico de Specs Concluídas (`Spec 001` a `Spec 011`)

| Spec | Título / Foco Entregue | Impacto Registrado no `TECH_DEBT.md` | Status |
| :--- | :--- | :--- | :---: |
| **Spec 001** | Suíte Completa de Testes Automatizados (`vitest` + `supertest`) | Implantou harness de verificação backend/frontend e testes diagnósticos para os bugs `4.1`–`4.6`. | ✅ CONCLUÍDA |
| **Spec 002** | Abstração e Modularização do `OccupancyEngineService` | Reduziu `OccupancyEngineService.ts` de `709 -> 85` linhas físicas em 6 submódulos `<= 197` linhas (`backend/src/services/occupancy/*`). | ✅ CONCLUÍDA |
| **Spec 003** | Auditoria Profunda do `TECH_DEBT.md` e Fila Ordenada | Alinhou a auditoria ao teto real de `200` linhas (`AGENTS.md`) e criou a Fila Ordenada `#01`–`#19`. | ✅ CONCLUÍDA |
| **Spec 004** | Abstração Declarativa e Modularização do `backend/prisma/seed.ts` | Reduziu `seed.ts` de `671 -> 20` linhas em 6 submódulos `<= 198` linhas (`backend/prisma/seed/*`), corrigiu comentário das 9 turmas (`3.2`) e concluiu a parte estrutural de `3.5` / `#18`. | ✅ CONCLUÍDA |
| **Spec 005** | Incremento do `loop-executor` e SDD para Baixa no `TECH_DEBT.md` | Adicionou **Passo 6 — CLOSE** no `loop-executor`, `Débitos Alvo` no SDD, deu baixa retroativa na Spec 004 e realinhou o roadmap (`Spec 006`–`Spec 011`). | ✅ CONCLUÍDA |
| **Spec 006** | Correção de Bugs Críticos de Backend em Runtime e Falhas Lógicas | Concluiu os itens `#01`–`#04` da Onda 1 (`4.4`, `4.5`, `4.6` e parte backend de `4.1`, `4.2`), atualizou `techDebt.bugs.spec.ts` e criou `spec006.regression.spec.ts`. | ✅ CONCLUÍDA |
| **Spec 007** | Correção dos Bugs de Frontend (Dia Dinâmico, Simulador e Nós do CRUD) | Concluiu os itens `#05` e `#06` da Onda 1 (`4.1`, `4.3` e propagação temporal de `4.2`), criou `utils/timezone.ts`, `blockAnchors.ts`, `dynamicSpatialPlacement.ts` e 4 novas suítes Vitest (`<= 198` linhas). | ✅ CONCLUÍDA |
| **Spec 008** | Decomposição de `OperationService`, `CrudService` e `ScheduleService` (`<= 200` Linhas) e Camada de Repositórios | Concluiu os itens `#07` e `#08` da Onda 2 e o furo de camadas da Seção `1.1` (`OperationService.ts` `512 -> 58`, `CrudService.ts` `362 -> 103`, `ScheduleService.ts` `350 -> 37`), extraiu 13 submódulos (`<= 187` linhas), 6 repositórios (`<= 163` linhas) com zero `prisma.*` em `services/**` e 2 suítes unitárias isoladas (`<= 192` linhas). | ✅ CONCLUÍDA |
| **Spec 009** | Decomposição de Páginas, Contextos e Hooks Acima de 200 Linhas no Frontend e Desacoplamento de Apresentação | Zerou os arquivos `> 200` linhas no repositório (`#09`–`#12`: `OperationsAdminPage.tsx` `677 -> 67`, `mapConfig.ts` `445 -> 10`, `AgendaPage.tsx` `382 -> 103`, `useMapPanZoom.ts` `370 -> 184`, `AuthContext.tsx` `349 -> 125`, `types/api.ts` `338 -> 5`, `App.tsx` `304 -> 90`, `services/api.ts` `300 -> 30`), criou `occupancyPresentation.ts` (`154`) e `mapSearchAndGuideUtils.ts` (`164`), eliminou `@deprecated` e `getDefaultInitialTimestamp()` (`4.2`), e adicionou 3 suítes Vitest (`<= 177` linhas). | ✅ CONCLUÍDA |
| **Spec 010** | Responsividade Mobile-First, Proteção de Câmera, Touch UI e HUD sem Colisões | Concluiu toda a Onda 3 (`#13`–`#15` e Seções `2.1`–`2.7`): `100dvh`/`dvh`, proteção de câmera contra teclado virtual (`shouldRecenterOnViewportResize`), supressão de tooltip em touch (`mapRouteAndTouchUtils.ts` `130`), *bounding box* dinâmico de rotas, Bottom Sheet retrátil (`MapRoomDetailsCard.tsx` `193 -> 112` + `MapRoomDetailsContent.tsx` `138`), legenda sob demanda (`MapStatusLegend.tsx` `93`), alvos `>= 44x44px`, abas mobile em `AppOverlayDialog.tsx` (`195`), descoberta `*.spec.{ts,tsx}` no Vitest e 2 suítes (`mapResponsiveAndCamera.spec.ts` `176`, `mapHudAccessibility.spec.tsx` `183`), mantendo 100% dos arquivos `<= 200` linhas. | ✅ CONCLUÍDA |
| **Spec 011** | Dinamização de Turmas, Turnos, Variáveis de Ambiente e Coordenadas Espaciais via API/Banco | Concluiu toda a Onda 4 (`#16`–`#19` e Seções `3.1`–`3.4`, além da parte cadastral de `3.5`): exigiu `DATABASE_URL`/`JWT_SECRET` em produção (`env.ts` `115`), parametrizou turnos/slots/presets (`academicShifts.ts` `136`, `GET /api/v1/schedules/config`), prazos e vigências em `America/Sao_Paulo`, removeu `{ x: 1, y: 1, width: 1, height: 1 }` (`environmentSpatialResolver.ts` `172`, `crudSchemas.ts` `65`), persistiu os 9 blocos, 12 andares e 23 ambientes (12 salas + 11 pontos físicos `b1-sec`..`lasp`) com coordenadas SVG no PostgreSQL (`spatialPositionsCatalog.ts` `100`), removeu `OFFICIAL_CLASS_GROUPS` e 4 catálogos estáticos obsoletos, isolou credenciais demo a `DEV` (bundle `dist/` limpo) e adicionou 3 suítes (`spec011EnvAndScheduler.spec.ts` `173`, `spec011SpatialCrud.spec.ts` `175`, `authAndConfigDynamic.spec.tsx` `194`), mantendo 100% dos arquivos `<= 200` linhas. | ✅ CONCLUÍDA |

---

### Mapa de Evolução Futura (Pós-Onda 4 Concluída)

> **✅ Fila Ordenada `#01` a `#19` 100% Concluída** após o fechamento da **Spec 011** (Ondas 1–4 encerradas).

| Frente Opcional | Origem `TECH_DEBT` | Foco Principal | Pré-requisito |
| :--- | :---: | :--- | :--- |
| **Conectores ERP UNIFIO** | `3.5` (escopo futuro) | Sincronização automatizada periódica de blocos, turmas e grades diretamente com o ERP institucional | Credenciais e API institucional UNIFIO |
| **Endpoints Server-Side de Guia/Busca** | `1.1` (parcial) | Delegação opcional de `resolveStudentSmartGuide` e busca textual para endpoints dedicados no backend | Opcional (atual `mapSearchAndGuideUtils.ts` já atende com paridade) |
