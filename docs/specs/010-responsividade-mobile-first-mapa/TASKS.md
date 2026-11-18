# TASKS 010 — Responsividade Mobile-First, Proteção de Câmera, Touch UI e HUD sem Colisões

- **Spec:** [SPEC.md](./SPEC.md)
- **Plano:** [PLAN.md](./PLAN.md)
- **Status Global:** EM EXECUÇÃO

---

## Fila de Execução (Loop Engineering)

### [x] T01 — [FRONTEND] Migrar `h-screen` para `h-[100dvh]` e Blindar `useMapPanZoom` Contra Teclado Virtual (`#13` / `2.1`, `2.4`)
- **Depende de:** Nenhuma
- **CAs atendidos:** CA-01, CA-02, CA-07
- **Arquivos permitidos:**
  - `frontend/src/App.tsx`
  - `frontend/src/pages/MapPage.tsx`
  - `frontend/src/components/map/mapCameraTypes.ts`
  - `frontend/src/components/map/useMapPanZoom.ts`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Em `frontend/src/App.tsx` (`<= 200` linhas): substituir `h-screen` por `h-[100dvh]` na linha `43` e ajustar o toast Socket.IO (linha `49`) para `fixed bottom-20 md:bottom-4 inset-x-3 sm:inset-x-0 mx-auto max-w-md z-50` evitando corte lateral ou sobreposição aos botões inferiores em `360x800`.
  2. Em `frontend/src/pages/MapPage.tsx` (`<= 200` linhas): substituir `h-screen` por `h-[100dvh]` na linha `95` e atualizar o comentário `(100vw, 100vh)` na linha `96` para `(100vw, 100dvh)` (mantendo props atuais dos subcomponentes intactas até `T05` para preservar `tsc` verde nesta etapa).
  3. Em `frontend/src/components/map/mapCameraTypes.ts` (`<= 200` linhas): exportar `VIEWPORT_WIDTH_RESIZE_THRESHOLD = 48` e a função pura `shouldRecenterOnViewportResize(previousWidth: number, nextWidth: number, threshold = VIEWPORT_WIDTH_RESIZE_THRESHOLD): boolean` retornando `Math.abs(nextWidth - previousWidth) >= threshold`.
  4. Em `frontend/src/components/map/useMapPanZoom.ts` (`<= 200` linhas): adicionar `lastViewportWidthRef = useRef<number | null>(null)` inicializado no `useEffect` de montagem; no `handleResize`, ignorar o evento quando `!shouldRecenterOnViewportResize(lastViewportWidthRef.current ?? window.innerWidth, window.innerWidth)` e atualizar `lastViewportWidthRef.current = window.innerWidth` antes de chamar `recenterCampus()`.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Get-ChildItem -Path src/App.tsx, src/pages/MapPage.tsx -File | Select-String -Pattern "\bh-screen\b") { throw "h-screen residual encontrado" }; Get-ChildItem -Path src/App.tsx, src/pages/MapPage.tsx, src/components/map/mapCameraTypes.ts, src/components/map/useMapPanZoom.ts -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `fix(frontend): migra viewport para 100dvh e blinda useMapPanZoom contra resize vertical do teclado`

---

### [x] T02 — [FRONTEND] Implementar *Bounding Box* Dinâmico de Rotas em `traceRouteToNode` e Helpers de Touch (`#14` / `2.7`)
- **Depende de:** T01
- **CAs atendidos:** CA-04, CA-07
- **Arquivos permitidos:**
  - `frontend/src/constants/map/mapCameraAndUi.ts`
  - `frontend/src/components/map/mapRouteAndTouchUtils.ts`
  - `frontend/src/components/map/mapCameraTypes.ts`
  - `frontend/src/components/map/useMapPanZoom.ts`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Em `frontend/src/constants/map/mapCameraAndUi.ts` (`<= 200` linhas): ajustar `MAP_CAMERA_CONFIG.minScale` de `0.32` para `0.22` e adicionar `maxRouteScale: 1.05` para suportar enquadramento completo de rotas extensas (`b6-odonto`, `lasp`) em `360x800`.
  2. Criar `frontend/src/components/map/mapRouteAndTouchUtils.ts` (`<= 145` linhas) exportando:
     - `collectRoutePoints(node: Pick<SpatialLandmarkInfo, 'targetX' | 'targetY' | 'routeWaypoints'>)`: reúne `routeWaypoints` (com fallback para `[mainEntrancePoint.x, mainEntrancePoint.y]` caso vazio) e `[node.targetX, node.targetY]`;
     - `computeRouteBoundingBox(points)`: retorna `{ minX, maxX, minY, maxY, width, height, centerX, centerY }`;
     - `getRouteSafeViewportPadding(screenW: number)`: retorna `{ top: 196, right: 24, bottom: 240, left: 24 }` para `screenW < MAP_CAMERA_CONFIG.mobileBreakpoint` (superando os `182px` do `MapFloatingHeader` + raio do nó no topo e os `224px` do Bottom Sheet `28dvh` + raio na base em `360x800`) e `{ top: 152, right: 60, bottom: 80, left: 420 }` para desktop (ficando abaixo dos `136px` do `MapFloatingHeader` e à direita do `#room-card` `w-96` à esquerda);
     - `computeDynamicRouteTransform(node, screenW, screenH)`: calcula escala ideal `Math.min(usableW / Math.max(bbox.width, 1), usableH / Math.max(bbox.height, 1))` limitada entre `MAP_CAMERA_CONFIG.minScale` e `MAP_CAMERA_CONFIG.maxRouteScale`, centralizando `(bbox.centerX, bbox.centerY)` no centro da área útil segura `(pad.left + usableW / 2, pad.top + usableH / 2)`;
     - Helpers puros para a tarefa `T03`: `TOUCH_HOVER_COOLDOWN_MS = 1200`, `isCoarseOrNoHoverPointer()` (guardando `typeof window` e `matchMedia`) e `shouldSuppressMapHover(lastTouchAt: number, now?: number)`.
  3. Em `frontend/src/components/map/mapCameraTypes.ts` (`<= 200` linhas): atualizar `computeRouteTransform` para receber `Pick<SpatialLandmarkInfo, 'targetX' | 'targetY' | 'routeWaypoints'>` e delegar para `computeDynamicRouteTransform`.
  4. Em `frontend/src/components/map/useMapPanZoom.ts` (`<= 200` linhas): confirmar uso de `computeRouteTransform(node, window.innerWidth, window.innerHeight)` em `traceRouteToNode` (passando o `SpatialLandmarkInfo` completo com `routeWaypoints`).
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src/constants/map/mapCameraAndUi.ts, src/components/map/mapRouteAndTouchUtils.ts, src/components/map/mapCameraTypes.ts, src/components/map/useMapPanZoom.ts -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `feat(frontend): calcula bounding box dinamico e margem segura para rotas em traceRouteToNode`

---

### [x] T03 — [FRONTEND] Suprimir `MapHoverTooltip` em Dispositivos Touch e `pointer: coarse` (`#14` / `2.3`)
- **Depende de:** T02
- **CAs atendidos:** CA-03, CA-07
- **Arquivos permitidos:**
  - `frontend/src/index.css`
  - `frontend/src/components/map/MapHoverTooltip.tsx`
  - `frontend/src/components/map/MapRoomNode.tsx`
  - `frontend/src/components/map/useMapPointerGestures.ts`
  - `frontend/src/components/map/useMapPanZoom.ts`
  - `frontend/src/components/CampusMap2D.tsx`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Em `frontend/src/index.css` (`<= 200` linhas): adicionar regra `@media (pointer: coarse), (hover: none) { .map-hover-tooltip { display: none !important; } }`.
  2. Em `frontend/src/components/map/MapHoverTooltip.tsx` (`<= 200` linhas): adicionar a classe `map-hover-tooltip` ao `<div role="tooltip">`.
  3. Em `frontend/src/components/map/MapRoomNode.tsx` (`<= 200` linhas): substituir `onMouseEnter`/`onMouseLeave` (linhas `38–39`) por `onPointerEnter={(e) => { if (e.pointerType === 'mouse') onMouseEnter(node.code); }}` e `onPointerLeave={(e) => { if (e.pointerType === 'mouse') onMouseLeave(node.code); }}` (mantendo o arquivo `<= 195` linhas).
  4. Em `useMapPanZoom.ts` e `useMapPointerGestures.ts` (`<= 200` linhas cada): adicionar `lastTouchAtRef = useRef<number>(0)` em `useMapPanZoom`, atualizá-lo com `Date.now()` dentro de `onTouchStart` em `useMapPointerGestures.ts`, e expor `lastTouchAtRef` no retorno de `useMapPanZoom`.
  5. Em `frontend/src/components/CampusMap2D.tsx` (`<= 195` linhas — compactar assinatura de props/forwardRef das linhas `29–47` e `useMemo` da linha `49–52` para abrir ~10 linhas de folga): em `handleBolinhaMouseEnter`, verificar `if (shouldSuppressMapHover(lastTouchAtRef.current)) { setHoveredInfo(null); return; }`; em `handleRoomClick`, chamar `setHoveredInfo(null)` antes de focar/selecionar a sala.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src/index.css, src/components/map/MapHoverTooltip.tsx, src/components/map/MapRoomNode.tsx, src/components/map/useMapPointerGestures.ts, src/components/map/useMapPanZoom.ts, src/components/CampusMap2D.tsx -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `fix(frontend): suprime MapHoverTooltip e hover retido em dispositivos touch e pointer coarse`

---

### [x] T04 — [FRONTEND] Adequar Alvos `>= 44x44px` no Cabeçalho, Filtros, Simulador e Expor Abas Mobile no `AppOverlayDialog` (`#15` / `2.6`)
- **Depende de:** T01
- **CAs atendidos:** CA-01, CA-06, CA-07
- **Arquivos permitidos:**
  - `frontend/src/components/map/MapFloatingHeader.tsx`
  - `frontend/src/components/map/MapHeaderQuickActions.tsx`
  - `frontend/src/components/map/MapFilterBar.tsx`
  - `frontend/src/components/map/MapSearchDropdown.tsx`
  - `frontend/src/components/map/MapTimeSimulatorPopover.tsx`
  - `frontend/src/components/AppOverlayDialog.tsx`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Em `MapFloatingHeader.tsx` (`<= 200` linhas — mantendo formatação compacta abaixo do teto, compactando `interface MapFloatingHeaderProps` nas linhas `12–29` se necessário): ajustar wrapper para `top-2.5 sm:top-3.5 ... w-[calc(100%-1rem)] sm:w-[calc(100%-1.5rem)]`, `<search className="relative flex flex-wrap sm:flex-nowrap items-center gap-1.5 sm:gap-2">`, tornar visível no mobile o botão centralizador `UNIFIO` incluindo `aria-label="Centralizar Mapa UNIFIO"` (`flex items-center justify-center gap-1.5 ... min-h-[44px] min-w-[44px] px-2.5 sm:px-3`, exibindo `<span aria-hidden="true">📍</span><span className="hidden sm:inline"> UNIFIO</span>`), adicionar `min-w-0` no contêiner do campo de busca (`<div className="relative flex-1 min-w-0 flex items-center">`), aplicar `min-h-[44px] pr-11` no `<input type="search">` e `min-w-[44px] min-h-[44px] flex items-center justify-center right-0.5` no botão limpar busca.
  2. Em `MapHeaderQuickActions.tsx` (`<= 200` linhas): aplicar `w-full sm:w-auto justify-between sm:justify-start` no contêiner (alinhando os 5 botões na 2ª linha em `< 640px` sem esmagar a busca) e garantir `min-h-[44px] min-w-[44px] justify-center` + `aria-label` descritivo em todos os botões (`Simulador`, `Agenda`, `Operações`, `Histórico & Cadastros`, `Sair`/`Entrar`).
  3. Em `MapFilterBar.tsx`, `MapTimeSimulatorPopover.tsx` e `MapSearchDropdown.tsx` (`<= 200` linhas cada): garantir `min-h-[44px]` no seletor de turma, nos chips de filtro (`px-3`), nos botões de preset/`Agora`/`Fechar` e inputs de data/hora; trocar `max-h-72` por `max-h-[40dvh] sm:max-h-72` em `MapSearchDropdown.tsx`.
  4. Em `AppOverlayDialog.tsx` (`<= 200` linhas): trocar `max-h-[90vh]` por `max-h-[92dvh] sm:max-h-[90dvh]`; estruturar o cabeçalho com `px-4 sm:px-5 py-3.5 flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between`; no `<div className="flex ... items-center gap-2">` das ações (linhas `112–138`), aplicar `flex-wrap md:flex-nowrap justify-end w-full md:w-auto` para evitar corte horizontal em `360x800`; remover `hidden md:flex` da barra de abas (`Agenda | Operações | Histórico & CRUD`) tornando-a visível e rolável em `360x800` (`flex items-center gap-1 bg-slate-800 p-1 rounded-xl w-full md:w-auto overflow-x-auto no-scrollbar` com `role="tablist"`, `role="tab"`, `aria-selected` e `whitespace-nowrap shrink-0`); garantir `min-h-[44px] min-w-[44px]` nas abas e aplicar `w-full sm:w-auto justify-center min-h-[44px] min-w-[44px] shrink-0` no botão `"Voltar ao Mapa"`.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Select-String -Path src/components/AppOverlayDialog.tsx -Pattern "hidden md:flex") { throw "hidden md:flex residual em AppOverlayDialog" }; Get-ChildItem -Path src/components/map/MapFloatingHeader.tsx, src/components/map/MapHeaderQuickActions.tsx, src/components/map/MapFilterBar.tsx, src/components/map/MapSearchDropdown.tsx, src/components/map/MapTimeSimulatorPopover.tsx, src/components/AppOverlayDialog.tsx -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `feat(frontend): garante alvos de 44px no cabecalho/filtros e abas mobile no AppOverlayDialog`

---

### [ ] T05 — [FRONTEND] Implementar Bottom Sheet Retrátil, Legenda Mobile sob Demanda e HUD sem Colisões (`#15` / `2.2`, `2.5`, `2.6`)
- **Depende de:** T01, T04
- **CAs atendidos:** CA-01, CA-05, CA-06, CA-07
- **Arquivos permitidos:**
  - `frontend/src/components/map/MapRoomDetailsContent.tsx`
  - `frontend/src/components/map/MapRoomDetailsCard.tsx`
  - `frontend/src/components/map/MapRoomChangesAccordion.tsx`
  - `frontend/src/components/map/MapStudentGuideCard.tsx`
  - `frontend/src/components/map/MapZoomControls.tsx`
  - `frontend/src/components/map/MapStatusLegend.tsx`
  - `frontend/src/pages/MapPage.tsx`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Criar `frontend/src/components/map/MapRoomDetailsContent.tsx` (`<= 145` linhas) extraindo o corpo informacional (disciplina, docente/turma, horário/capacidade, `MapRoomChangesAccordion`, `releaseFeedback`) e ações (`#btn-route`, `#btn-clear-route`, botão operação `ArrowRightLeft`, `#route-info-box`) com `min-h-[44px] min-w-[44px]` em todos os botões; atualizar `MapRoomChangesAccordion.tsx` (`<= 200` linhas) com `min-h-[44px]` em `<summary>` e nos botões de ação.
  2. Refatorar `MapRoomDetailsCard.tsx` (`<= 125` linhas) para operar como **Bottom Sheet retrátil em `< 768px`** e card flutuante no desktop (`md:`):
     - No mobile (`< md:`): `fixed inset-x-0 bottom-0 w-full rounded-t-3xl` com barra puxadora visual, botão alternador Expandir/Recolher (`md:hidden min-h-[44px] min-w-[44px]`) e `#card-close-btn` (`min-h-[44px] min-w-[44px]`), aplicando altura dinâmica `max-h-[76dvh]` quando `isMobileExpanded`, `max-h-[28dvh]` quando rota ativa e não expandido manualmente, ou `max-h-[46dvh]` padrão; resetar `isMobileExpanded` ao trocar de sala ou ativar rota;
     - No desktop (`md:`): manter `md:inset-x-auto md:bottom-6 md:left-6 md:w-96 md:rounded-2xl md:max-h-[78dvh]`.
  3. Em `MapStudentGuideCard.tsx` (`<= 200` linhas): aceitar `hasSelectedRoom?: boolean`, ocultar no mobile quando `hasSelectedRoom` (`hasSelectedRoom ? 'hidden md:block' : 'block'`), posicionar abaixo do cabeçalho em todos os viewports (`top-48 sm:top-[9.25rem] right-3 md:right-6 left-3 sm:left-auto sm:w-80`, **removendo `md:top-28`** para garantir `192px > 182px` em `360x800` e `148px > 136px` a partir de `sm:`/`md:`/`1366x768`) e aplicar `min-h-[44px] min-w-[44px]` no botão minimizar/expandir e nos botões `Focar Sala` / `Rota`.
  4. Em `MapZoomControls.tsx` (`<= 200` linhas): aceitar `hasSelectedRoom?: boolean`, ocultar no mobile quando `hasSelectedRoom` (`hasSelectedRoom ? 'hidden md:flex' : 'flex'`) e posicionar em `right-3 md:right-6 bottom-4 md:bottom-8`.
  5. Em `MapStatusLegend.tsx` (`<= 100` linhas): aceitar `hasSelectedRoom?: boolean`, manter a barra inline desktop (`hidden lg:flex fixed bottom-4 right-20`) e adicionar para `< 1024px` (`lg:hidden`, oculto em `< md:` se `hasSelectedRoom`) botão flutuante `min-h-[44px] min-w-[44px]` (`bottom-4 left-3 md:left-auto md:right-20 md:bottom-8`, `aria-expanded`, `aria-controls`) que alterna popover ancorado acima (`left-0 md:left-auto md:right-0 bottom-full mb-2 w-64 max-w-[calc(100vw-5.5rem)]`) com todos os itens de `MAP_LEGEND_ITEMS` e botão fechar `>= 44x44px`.
  6. Em `MapPage.tsx` (`<= 200` linhas): passar `hasSelectedRoom={Boolean(selectedNode)}` para `MapStudentGuideCard`, `MapZoomControls` e `MapStatusLegend`.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src/components/map/MapRoomDetailsContent.tsx, src/components/map/MapRoomDetailsCard.tsx, src/components/map/MapRoomChangesAccordion.tsx, src/components/map/MapStudentGuideCard.tsx, src/components/map/MapZoomControls.tsx, src/components/map/MapStatusLegend.tsx, src/pages/MapPage.tsx -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `feat(frontend): implementa Bottom Sheet retratil, legenda mobile sob demanda e HUD sem colisoes`

---

### [ ] T06 — [FRONTEND] Habilitar `.spec.tsx` no Vitest, Adicionar Suítes Mobile-First / Câmera / HUD e Auditar Teto Global `<= 200` Linhas (`#13`–`#15`)
- **Depende de:** T03, T04, T05
- **CAs atendidos:** CA-01, CA-02, CA-03, CA-04, CA-05, CA-06, CA-07
- **Arquivos permitidos:**
  - `frontend/vitest.config.ts`
  - `frontend/src/components/map/__tests__/mapResponsiveAndCamera.spec.ts`
  - `frontend/src/components/map/__tests__/mapHudAccessibility.spec.tsx`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Em `frontend/vitest.config.ts` (`<= 20` linhas): alterar `include: ['src/**/*.spec.ts']` (linha `6`) para `include: ['src/**/*.spec.{ts,tsx}']`, garantindo descoberta da suíte `mapHudAccessibility.spec.tsx` tanto em `npm test` quanto em `npx vitest run src/components/map/__tests__/mapHudAccessibility.spec.tsx`.
  2. Criar `frontend/src/components/map/__tests__/mapResponsiveAndCamera.spec.ts` (`<= 200` linhas):
     - Testar `shouldRecenterOnViewportResize` simulando abertura/fechamento de teclado virtual (`360x800 -> 360x460 -> 360x800` => `false`) vs. rotação/desktop (`360 -> 800`, `1366 -> 360` => `true`);
     - Testar `shouldSuppressMapHover` com stub de `window.matchMedia` para `(pointer: coarse)` / `(hover: none)` e cooldown pós-toque (`< 1200ms` => `true`; desktop mouse sem toque recente => `false`);
     - Testar `computeRouteTransform` / `computeRouteBoundingBox` / `getRouteSafeViewportPadding` com nós reais de `RAW_SPATIAL_DEFINITIONS` (`210`, `b6-odonto`, `lasp`) e nó dinâmico `714` em `360x800` (padding `{ top: 196, right: 24, bottom: 240, left: 24 }`) e `1366x768` (padding `{ top: 152, right: 60, bottom: 80, left: 420 }`), validando que todos os `routeWaypoints` + destino projetados na tela (`translate + coord * scale`) cabem integralmente dentro da área útil segura (`x` em `[24, 336]` e `y` em `[196, 560]` acima do Bottom Sheet `28dvh` = `576px` e abaixo do header `182px` em `360x800`; `x` em `[420, 1306]` e `y` em `[152, 688]` à direita do `#room-card` e abaixo do header `136px` em `1366x768`).
  3. Criar `frontend/src/components/map/__tests__/mapHudAccessibility.spec.tsx` (`<= 200` linhas) usando `renderToStaticMarkup` (`react-dom/server`, sem novas dependências), com `vi.mock` leve de `../../../context/AuthContext` (preservando `OFFICIAL_CLASS_GROUPS` e stubando `useAuth`), `../../../pages/AgendaPage`, `../../../pages/OperationsAdminPage` e `../../../pages/HistoryAndCrudPage` para executar em `environment: 'node'` sem `QueryClientProvider` nem `localStorage`:
     - Validar `MapStatusLegend` (desktop `lg:flex` + gatilho mobile `min-h-[44px] min-w-[44px]` `aria-expanded`), `MapZoomControls` (`w-11 h-11` e ocultação `hidden md:flex` quando `hasSelectedRoom={true}`), `MapStudentGuideCard` (`top-48 sm:top-[9.25rem]` sem `md:top-28`, `hidden md:block` com `hasSelectedRoom={true}` e `min-h-[44px]` nos botões), `MapFloatingHeader` (`aria-label="Centralizar Mapa UNIFIO"`, `min-w-0` na busca e alvos `min-h-[44px]`), `MapRoomDetailsCard` (com nó real `208 -> 210` `6º Termo A` `ES-VVS`, verificando `inset-x-0 bottom-0`, `dvh` e `min-h-[44px]`), `MapFilterBar` (`min-h-[44px]`) e `AppOverlayDialog` (presença das 3 abas sem `hidden md:flex`, `flex-wrap md:flex-nowrap` e `w-full sm:w-auto` no botão `"Voltar ao Mapa"` com `min-h-[44px]`);
     - **Leitura estática obrigatória via `?raw` do Vite (sem `node:fs`/`fs`/`node:path`/`path`/`process`):** como `frontend/package.json` não possui `@types/node`, `frontend/tsconfig.json` inclui todo `src/` e `frontend/src/vite-env.d.ts` já referencia `vite/client`, importar `appSource` (`../../../App.tsx?raw`), `mapPageSource` (`../../../pages/MapPage.tsx?raw`), `overlayDialogSource` (`../../AppOverlayDialog.tsx?raw`) e `roomDetailsCardSource` (`../MapRoomDetailsCard.tsx?raw`) para validar que os 4 arquivos utilizam `100dvh`/`dvh` e não contêm `\bh-screen\b` nem `\b\d+vh\b`.
  4. Executar verificação integral final: `npx tsc --noEmit`, `npx vitest run src/components/map/__tests__/mapHudAccessibility.spec.tsx`, `npm test`, `npm run build` e auditoria universal de linhas `<= 200` em todo `frontend/src`. *(Registrar também verificação visual em `360x800` e `1366x768` se servidor dev/preview estiver ativo.)*
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npx vitest run src/components/map/__tests__/mapHudAccessibility.spec.tsx; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (-not (Select-String -Path vitest.config.ts -Pattern "spec\.\{ts,tsx\}")) { throw "vitest.config.ts nao inclui .spec.tsx" }; if (Select-String -Path src/components/map/__tests__/mapHudAccessibility.spec.tsx -Pattern 'node:fs|node:path|from [''"]fs[''"]|from [''"]path[''"]') { throw "Import Node proibido sem @types/node; use ?raw" }; if (Get-ChildItem -Path src/App.tsx, src/pages/MapPage.tsx, src/components/AppOverlayDialog.tsx, src/components/map/MapRoomDetailsCard.tsx -File | Select-String -Pattern "\bh-screen\b|\b\d+vh\b") { throw "Unidade vh/h-screen detectada" }; Get-ChildItem -Path src -Include *.ts,*.tsx -Recurse -File | ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }`
- **Mensagem de Commit sugerida:** `test(frontend): habilita spec.tsx no Vitest, adiciona suites mobile-first e valida teto de 200 linhas`
