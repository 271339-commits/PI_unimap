# PLAN 010 — Responsividade Mobile-First, Proteção de Câmera, Touch UI e HUD sem Colisões

- **Spec de Referência:** [SPEC.md](./SPEC.md)
- **Status:** AGUARDANDO REVISÃO
- **Porte da Mudança:** MÉDIO/GRANDE (`[FRONTEND]` — adequação mobile-first, touch UX, câmera/rotas e HUD em `frontend/src`; zero alterações em `backend/**`, `schema.prisma`, `seed` ou `frontend/package.json`)

---

## 1. Diagnóstico da Área Afetada (Verificado no Código)

1. **Altura `100vh` (`h-screen`) e cortes por barras retráteis (`#13` / `2.1`):**
   - `frontend/src/App.tsx:43` e `frontend/src/pages/MapPage.tsx:95` utilizam `className="relative w-screen h-screen overflow-hidden..."`. Em navegadores mobile, `100vh` ultrapassa a área útil visível com barra de endereço ativa.
   - `frontend/src/components/AppOverlayDialog.tsx:96` usa `max-h-[90vh]` e `frontend/src/components/map/MapRoomDetailsCard.tsx:46` usa `max-h-[78vh]`.
   - `frontend/src/App.tsx:49` posiciona o toast Socket.IO em `fixed bottom-4 inset-x-0 mx-auto max-w-md z-50`, encostando nas bordas de `360px` e competindo com os botões da base.

2. **Reset involuntário da câmera ao abrir teclado virtual (`#13` / `2.4`):**
   - `frontend/src/components/map/useMapPanZoom.ts:144-149` registra `const handleResize = () => recenterCampus(); window.addEventListener('resize', handleResize);`. Quando o teclado virtual abre no mobile (ex.: `360x800` -> `360x460`), `window.innerHeight` cai e dispara `resize`, resetando o foco/zoom mesmo com `window.innerWidth` inalterado.

3. **Tooltip de hover preso em dispositivos touch (`#14` / `2.3`):**
   - `frontend/src/components/map/MapRoomNode.tsx:38-39` vincula `onMouseEnter={() => onMouseEnter(node.code)}` e `onMouseLeave`. Em telas touch, o toque dispara compatibilidade de `mouseenter` após `touchend` (depois do `onTouchStart` em `useMapPointerGestures.ts:90-91`), reativando `hoveredInfo` em `CampusMap2D.tsx:102-112` sem disparar `mouseleave` e sem ser limpo em `handleRoomClick` (`CampusMap2D.tsx:90-100`).
   - `CampusMap2D.tsx` encontra-se com **`195` linhas físicas** e `MapRoomNode.tsx` com **`190` linhas físicas** — qualquer adição descuidada ultrapassaria o teto de `200` linhas (`AGENTS.md`).

4. **Enquadramento de rotas com escala fixa (`#14` / `2.7`):**
   - `frontend/src/components/map/mapCameraTypes.ts:147-159` calcula `computeRouteTransform` apenas pelo ponto médio entre `mainEntrancePoint` e `(node.targetX, node.targetY)` com `MAP_CAMERA_CONFIG.routeScale.mobile = 0.5` e `desktop = 0.72` (`mapCameraAndUi.ts:99`).
   - Rotas reais extensas como `lasp` (`x: 830..1655`, `y: 250..1170` -> `825x920` no SVG) e `b6-odonto` (calculada via `toWorldCoords(465, 1245, -35, -64, -8)` => `[408, 1275]`, resultando em `x: 408..1465`, `y: 1085..1275` -> `1057x190`) estouram a largura de `360px` em escala `0.5` (`1057 * 0.5 = 528.5px > 360px`). Além disso, `MAP_CAMERA_CONFIG.minScale` (`0.32` em `mapCameraAndUi.ts:93`) limita o ajuste seguro com margens horizontais em `360px` (`312 / 1057 = 0.295`).

5. **Colisões de HUD `fixed`, legenda oculta e alvos `< 44px` (`#15` / `2.2`, `2.5`, `2.6`):**
   - **Cabeçalho (`MapFloatingHeader.tsx:76-135`, `190` linhas):** Na largura `360px` (`324px` úteis), `MapHeaderQuickActions.tsx:38-122` tem `5` botões (`px-2.5 py-2.5` = `~38x38px`, `< 44x44px`). Se ampliados para `44px` na mesma linha do `<input type="search">`, `5 * 44px + gaps = 236px` deixariam `< 85px` para o campo de busca (`< 10px` de texto após `pl-10 pr-9`). Além disso, `MapFloatingHeader.tsx:84` oculta o botão `UNIFIO` (`hidden sm:flex`).
   - **Colisões em `360x800`:** `MapStudentGuideCard.tsx:30` (`fixed top-28 right-4 w-80`) sobrepõe a base do `MapFloatingHeader`; `MapRoomDetailsCard.tsx:39,46` (`fixed bottom-4 left-4 w-[calc(100%-2rem)] max-h-[78vh] z-40`, `193` linhas) cobre `MapZoomControls.tsx:15` (`bottom-24 right-4 z-30`) e colide com `MapStudentGuideCard` (`z-30`) e toast Socket.IO (`bottom-4 z-50`).
   - **Legenda (`MapStatusLegend.tsx:6`, `16` linhas):** Usa `hidden lg:flex`, ocultando completamente os status para `< 1024px`.
   - **Modal Overlay (`AppOverlayDialog.tsx:94-139`, `163` linhas):** Usa `hidden md:flex` na barra de abas (`line 113`), impedindo alternância rápida entre `Agenda`, `Operações` e `Histórico & CRUD` em smartphones, e botões com `py-1` / `py-1.5` (`< 44px`).

6. **Descoberta `.spec.tsx` no Vitest e leitura estática compatível com `tsconfig.json`:**
   - `frontend/vitest.config.ts:6` define `include: ['src/**/*.spec.ts']`, o que exclui arquivos `.spec.tsx` da descoberta de `npm test` e `npx vitest run ...`.
   - `frontend/package.json` não possui `@types/node` e `frontend/tsconfig.json:19` compila todo `src/` (`include: ["src"]`). Como `frontend/src/vite-env.d.ts:1` já referencia `vite/client` (`declare module '*?raw'`), verificações estáticas nos testes devem usar imports `?raw` do Vite em vez de `node:fs`/`node:path`/`process`.

7. **Colisão com `TECH_DEBT.md`:**
   - Todos os bugs da Seção 4 (`4.1`–`4.6`) e os arquivos `> 200` linhas da Seção 1 foram resolvidos nas Specs `006`–`009`. Nenhum bug lógico aberto colide com esta Spec.

---

## 2. Abordagem Escolhida e Alternativas

1. **Viewport Dinâmico (`100dvh`) + Proteção de Câmera por Largura (`#13`):**
   - Migrar `h-screen` para `h-[100dvh]` em `App.tsx` e `MapPage.tsx`, `max-h-[92dvh] sm:max-h-[90dvh]` em `AppOverlayDialog.tsx` e alturas do `#room-card` para `dvh`.
   - Extrair `shouldRecenterOnViewportResize(previousWidth, nextWidth, threshold = 48)` em `mapCameraTypes.ts` e guardar `lastViewportWidthRef` em `useMapPanZoom.ts` para ignorar variações verticais causadas por teclado virtual, reagindo apenas a mudanças horizontais reais (rotação/resize desktop).
2. **Supressão Touch em Múltiplas Camadas + *Bounding Box* Real de Rotas (`#14`):**
   - Criar módulo puro `frontend/src/components/map/mapRouteAndTouchUtils.ts` (`<= 145` linhas) para manter `mapCameraTypes.ts`, `useMapPanZoom.ts` e `CampusMap2D.tsx` bem abaixo de `200` linhas.
   - **Supressão de tooltip touch em 3 camadas:** (a) `MapRoomNode.tsx` passa a usar `onPointerEnter`/`onPointerLeave` invocando hover apenas quando `e.pointerType === 'mouse'`; (b) `useMapPointerGestures.ts` registra `lastTouchAtRef.current = Date.now()` em `onTouchStart`, e `CampusMap2D.tsx` bloqueia `handleBolinhaMouseEnter` quando `shouldSuppressMapHover(lastTouchAtRef.current)` (`(pointer: coarse)` / `(hover: none)` ou toque `< 1200ms`) além de limpar `setHoveredInfo(null)` em `handleRoomClick`; (c) `.map-hover-tooltip` em `index.css` aplica `display: none !important` sob `@media (pointer: coarse), (hover: none)`.
   - **Enquadramento de rotas:** `computeDynamicRouteTransform` coleta todos os pontos do trajeto real (`routeWaypoints` + `[targetX, targetY]`, com fallback em `mainEntrancePoint`), calcula seu *bounding box* e ajusta `scale` (entre `minScale: 0.22` e `maxRouteScale: 1.05`) e translação dentro da zona segura da viewport (`mobile < 768`: `top: 196, right: 24, bottom: 240, left: 24`, superando os `182px` do `MapFloatingHeader` + raio do nó no topo e os `224px` do Bottom Sheet `28dvh` + raio na base em `360x800`; `desktop >= 768`: `top: 152, right: 60, bottom: 80, left: 420` para manter a rota abaixo dos `136px` do `MapFloatingHeader` e à direita do `#room-card` lateral `w-96`).
3. **HUD Responsivo sem Colisões, Bottom Sheet Retrátil e Alvos `>= 44x44px` (`#15`):**
   - **`MapFloatingHeader` + `MapHeaderQuickActions`:** Em `< 640px`, `flex-wrap sm:flex-nowrap` organiza a linha 1 para `[Botão UNIFIO com aria-label + Socket dot (44x44px)] + [Campo de Busca flex-1 min-w-0 (h >= 44px)]` e a linha 2 (`w-full justify-between`) para os `5` botões de ação rápida (`>= 44x44px` cada, com `aria-label`), mantendo linha única em `>= 640px` / `1366x768`.
   - **HUD sem colisões em `360x800`:** `MapPage.tsx` propaga `hasSelectedRoom={Boolean(selectedNode)}`:
     - Sem sala selecionada: `MapStudentGuideCard` posiciona-se abaixo do cabeçalho (`top-48 sm:top-[9.25rem]` — `192px` no mobile acima dos `182px` do `MapFloatingHeader` e `148px` a partir de `sm:`/`md:`/`1366x768` acima dos `136px` do cabeçalho, removendo `md:top-28`), `MapStatusLegend` exibe botão flutuante sob demanda (`bottom-4 left-3 lg:hidden`, `>= 44x44px`) e `MapZoomControls` fica em `bottom-4 right-3`;
     - Com sala selecionada: em `< 768px`, `MapStudentGuideCard`, `MapZoomControls` e o gatilho mobile da legenda ocultam-se (`hidden md:...`), dando lugar ao **Bottom Sheet retrátil** em `MapRoomDetailsCard.tsx` (`max-h-[46dvh]` padrão, `max-h-[28dvh]` quando rota ativa, expansível a `max-h-[76dvh]`, subcomponente `MapRoomDetailsContent.tsx` extraído para manter ambos `<= 145` linhas). Em `>= 768px` (`1366x768`), todos os painéis mantêm layout desktop lado a lado.
   - **`AppOverlayDialog.tsx`:** Cabeçalho empilhável em mobile com contêiner de ações `flex-wrap md:flex-nowrap justify-end w-full md:w-auto`, barra de abas (`Agenda | Operações | Histórico & CRUD`) sempre visível e rolável horizontalmente (`min-h-[44px]`, substituindo `hidden md:flex`) e botão `"Voltar ao Mapa"` com `w-full sm:w-auto justify-center min-h-[44px]` evitando corte horizontal em `360x800`.
4. **Alternativa descartada e estratégia de testes sem novas dependências:** Instalar biblioteca externa de Bottom Sheet, `@types/node` ou JSDOM/Testing Library violaria `AGENTS.md` Regra 4 (`requires_new_dependency: false`). A combinação de Tailwind/CSS responsivo + extração de subcomponentes puros + ajuste de `frontend/vitest.config.ts` (`include: ['src/**/*.spec.{ts,tsx}']`) + testes unitários em `node` com `react-dom/server` (`renderToStaticMarkup`), mocks leves (`vi.mock`) de `AuthContext` e páginas filhas do overlay, e imports estáticos `?raw` do Vite (`import appSource from '../../../App.tsx?raw'`) atende 100% dos requisitos sem novas dependências e com `tsc --noEmit` / `tsc -b` verdes.

---

## 3. Mapa de Arquivos Afetados

| Caminho | Camada | Linhas Atuais -> Estimadas | Ação | O que muda e por quê |
| :--- | :--- | :---: | :---: | :--- |
| `frontend/src/App.tsx` | Frontend (Root) | `90 -> ~92` | Modificar | Migra `h-screen` para `h-[100dvh]` e ajusta margem/altura do toast Socket.IO no mobile (`bottom-20 md:bottom-4 inset-x-3 sm:inset-x-0`). |
| `frontend/src/pages/MapPage.tsx` | Frontend (View) | `184 -> ~187` | Modificar | Migra `h-screen` para `h-[100dvh]` (`T01`) e propaga `hasSelectedRoom={Boolean(selectedNode)}` ao HUD (`T05`). |
| `frontend/src/index.css` | Frontend (CSS) | `94 -> ~101` | Modificar | Adiciona `@media (pointer: coarse), (hover: none)` suprimindo `.map-hover-tooltip`. |
| `frontend/src/constants/map/mapCameraAndUi.ts` | Frontend (Const) | `104 -> ~106` | Modificar | Ajusta `MAP_CAMERA_CONFIG.minScale` (`0.22`) e adiciona `maxRouteScale` (`1.05`). |
| `frontend/src/components/map/mapRouteAndTouchUtils.ts` | Frontend (Helper) | `0 -> ~135` | Criar | Centraliza cálculo de *bounding box* real de rota (`collectRoutePoints`, `computeRouteBoundingBox`, `getRouteSafeViewportPadding`, `computeDynamicRouteTransform`) e guardas de hover touch (`isCoarseOrNoHoverPointer`, `shouldSuppressMapHover`). |
| `frontend/src/components/map/mapCameraTypes.ts` | Frontend (Hook) | `159 -> ~150` | Modificar | Adiciona `shouldRecenterOnViewportResize` (`threshold = 48`) e delega `computeRouteTransform` para `mapRouteAndTouchUtils.ts`. |
| `frontend/src/components/map/useMapPanZoom.ts` | Frontend (Hook) | `184 -> ~192` | Modificar | Blinda `handleResize` contra redimensionamento vertical (teclado virtual) e expõe `lastTouchAtRef`. |
| `frontend/src/components/map/useMapPointerGestures.ts` | Frontend (Hook) | `162 -> ~166` | Modificar | Atualiza `lastTouchAtRef.current = Date.now()` em `onTouchStart`. |
| `frontend/src/components/map/MapRoomNode.tsx` | Frontend (UI) | `190 -> ~192` | Modificar | Substitui `onMouseEnter`/`onMouseLeave` por `onPointerEnter`/`onPointerLeave` filtrando `e.pointerType === 'mouse'`. |
| `frontend/src/components/map/MapHoverTooltip.tsx` | Frontend (UI) | `123 -> 123` | Modificar | Adiciona classe `map-hover-tooltip` para supressão via CSS em `pointer: coarse`. |
| `frontend/src/components/CampusMap2D.tsx` | Frontend (UI) | `195 -> ~185` | Modificar | Compacta assinatura de props, aplica `shouldSuppressMapHover(lastTouchAtRef.current)` em `handleBolinhaMouseEnter` e limpa `setHoveredInfo(null)` em `handleRoomClick`. |
| `frontend/src/components/map/MapFloatingHeader.tsx` | Frontend (UI) | `190 -> ~190` | Modificar | Layout `flex-wrap sm:flex-nowrap` em `360px`, botão `UNIFIO` visível no mobile (`>= 44x44px` e `aria-label`), `min-w-0` no container da busca, busca e limpar com `>= 44x44px`. |
| `frontend/src/components/map/MapHeaderQuickActions.tsx` | Frontend (UI) | `127 -> ~134` | Modificar | Distribui ações na largura mobile e garante `min-h-[44px] min-w-[44px]` + `aria-label` nos 5 botões. |
| `frontend/src/components/map/MapFilterBar.tsx` | Frontend (UI) | `73 -> ~75` | Modificar | Garante `min-h-[44px]` no seletor de turma e em todos os chips de filtro. |
| `frontend/src/components/map/MapSearchDropdown.tsx` | Frontend (UI) | `77 -> ~78` | Modificar | Usa `max-h-[40dvh] sm:max-h-72` para não vazar sob teclado virtual aberto. |
| `frontend/src/components/map/MapTimeSimulatorPopover.tsx` | Frontend (UI) | `122 -> ~125` | Modificar | Garante `min-h-[44px]` nos botões (`Agora`, presets, `Fechar`) e inputs de simulação `America/Sao_Paulo`. |
| `frontend/src/components/AppOverlayDialog.tsx` | Frontend (UI) | `163 -> ~172` | Modificar | Migra `max-h-[90vh]` -> `max-h-[92dvh] sm:max-h-[90dvh]`, remove `hidden md:flex`, usa `flex-wrap md:flex-nowrap` para evitar corte de `"Voltar ao Mapa"` e aplica `min-h-[44px]`. |
| `frontend/src/components/map/MapRoomDetailsContent.tsx` | Frontend (UI) | `0 -> ~140` | Criar | Subcomponente extraído de `MapRoomDetailsCard.tsx` com detalhes da sala, ações de rota (`>= 44x44px`) e `#route-info-box`. |
| `frontend/src/components/map/MapRoomDetailsCard.tsx` | Frontend (UI) | `193 -> ~115` | Modificar | Implementa padrão Bottom Sheet retrátil no mobile (`46dvh` / `28dvh` / `76dvh`) preservando card lateral desktop (`md:`), com botões `>= 44x44px`. |
| `frontend/src/components/map/MapRoomChangesAccordion.tsx` | Frontend (UI) | `104 -> ~106` | Modificar | Garante `min-h-[44px]` em `<summary>` e botões de navegação/liberação. |
| `frontend/src/components/map/MapStudentGuideCard.tsx` | Frontend (UI) | `129 -> ~136` | Modificar | Posiciona em `top-48 sm:top-[9.25rem]` (sem `md:top-28`), oculta no mobile quando `hasSelectedRoom` e garante botões `>= 44x44px`. |
| `frontend/src/components/map/MapZoomControls.tsx` | Frontend (UI) | `90 -> ~96` | Modificar | Oculta no mobile quando `hasSelectedRoom` e alinha em `right-3 md:right-6 bottom-4 md:bottom-8`. |
| `frontend/src/components/map/MapStatusLegend.tsx` | Frontend (UI) | `16 -> ~75` | Modificar | Mantém barra desktop (`lg:flex`) e expõe botão `>= 44x44px` + popover sob demanda em `< 1024px` (`lg:hidden`, `left-0 md:left-auto md:right-0 bottom-full mb-2 w-64 max-w-[calc(100vw-5.5rem)]`). |
| `frontend/vitest.config.ts` | Frontend (Test Config) | `8 -> 8` | Modificar | Atualiza `test.include` de `['src/**/*.spec.ts']` para `['src/**/*.spec.{ts,tsx}']` para descoberta de `mapHudAccessibility.spec.tsx` no Vitest. |
| `frontend/src/components/map/__tests__/mapResponsiveAndCamera.spec.ts` | Frontend (Test) | `0 -> ~160` | Criar | Testa `shouldRecenterOnViewportResize`, `shouldSuppressMapHover` e *bounding box* de `computeRouteTransform` em `360x800` e `1366x768` com nós reais. |
| `frontend/src/components/map/__tests__/mapHudAccessibility.spec.tsx` | Frontend (Test) | `0 -> ~170` | Criar | Testa via `renderToStaticMarkup` (`react-dom/server` + `vi.mock` de `AuthContext` e páginas do overlay) e imports estáticos `?raw` do Vite (`App.tsx?raw`, `MapPage.tsx?raw`, `AppOverlayDialog.tsx?raw`, `MapRoomDetailsCard.tsx?raw`, sem `node:fs`/`node:path`): `100dvh`, alvos `44px`, legenda mobile, abas mobile em `AppOverlayDialog` e ocultação anti-colisão do HUD. |

---

## 4. Impacto em Schema, Contratos, Dependências e Infra
- **Prisma (`schema.prisma` / `seed.ts`):** Zero alterações (escopo estritamente `[FRONTEND]`).
- **API `/api/v1/*` & Socket.IO (`occupancy:updated`):** Zero alteração de contratos HTTP, query keys TanStack Query ou payload WebSocket.
- **Novas Dependências (`AGENTS.md` Regra 4):** Nenhuma (`frontend/package.json` intocado; testes continuam em Vitest `environment: 'node'` utilizando `react-dom/server` já disponível em `react-dom`).
- **Deploy (`Dockerfile`, `docker-compose.yml`, `nginx.conf`):** Zero alterações.

---

## 5. Estratégia de Verificação (Por Critério de Aceitação)

| CA | Tipo de Verificação | Comando / Roteiro Exato | O que será validado |
| :--- | :--- | :--- | :--- |
| CA-01 | Busca Estática (`?raw` + PowerShell) + SSR Vitest + Browser (`360x800` / `1366x768`) | `cd frontend; npx vitest run src/components/map/__tests__/mapHudAccessibility.spec.tsx; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; if (Get-ChildItem -Path src/App.tsx, src/pages/MapPage.tsx, src/components/AppOverlayDialog.tsx, src/components/map/MapRoomDetailsCard.tsx -File \| Select-String -Pattern "h-screen\|\b\d+vh\b") { throw "Unidade vh/h-screen residual" }` | Descoberta de `mapHudAccessibility.spec.tsx` via `vitest.config.ts` (`*.spec.{ts,tsx}`), checagem estática via `?raw` (sem `node:fs`) e ausência de `h-screen`/`vh` substituídos por `h-[100dvh]`/`dvh`, preservando área útil mobile e desktop. |
| CA-02 | Unitário Vitest + Browser (`360x800` -> `360x460`) | `cd frontend; npx vitest run src/components/map/__tests__/mapResponsiveAndCamera.spec.ts` + foco no input de busca em `360x800` com resize vertical | `shouldRecenterOnViewportResize` bloqueia reset com variação horizontal `< 48px` e libera em `360 <-> 800` e `1366 <-> 360`. |
| CA-03 | Unitário Vitest + CSS/DOM + Browser Touch (`360x800`) | `cd frontend; npx vitest run src/components/map/__tests__/mapResponsiveAndCamera.spec.ts` + tocar na `Sala 208` em modo touch (`pointer: coarse`) e passar mouse na `Sala 210` em `1366x768` | Supressão de `MapHoverTooltip` e `hoveredInfo` em touch/coarse; funcionamento normal em mouse desktop. |
| CA-04 | Unitário Vitest + Browser (`360x800` / `1366x768`) | `cd frontend; npx vitest run src/components/map/__tests__/mapResponsiveAndCamera.spec.ts` + acionar `"Como Chegar"` para `210`, `b6-odonto` e `lasp` | Todos os `routeWaypoints` + destino de `210`, `b6-odonto`, `lasp` e `714` projetados dentro dos limites visíveis da viewport em `360x800` e `1366x768`. |
| CA-05 | SSR Vitest + Auditoria Visual (`360x800` / `1366x768`) | `cd frontend; npx vitest run src/components/map/__tests__/mapHudAccessibility.spec.tsx` + inspeção com `6º Termo A` (`Sala 208` selecionada e rota ativa) em `360x800` e `1366x768` | Bottom Sheet retrátil (`46dvh` / `28dvh` / `76dvh`), auto-ocultação mobile do Guia/Zoom/Legenda quando sala ativa, e popover de legenda expansível sob demanda em `< 1024px`. |
| CA-06 | SSR Vitest + Auditoria de Alvos/Abas (`360x800`) | `cd frontend; npx vitest run src/components/map/__tests__/mapHudAccessibility.spec.tsx` + navegação entre `Agenda`, `Operações` e `Histórico & CRUD` em `360x800` | Presença de classes `min-h-[44px]`/`min-w-[44px]`/`w-11 h-11` e visibilidade das abas do `AppOverlayDialog` sem `hidden md:flex`. |
| CA-07 | Typecheck + Suíte Completa + Build + Auditoria `<= 200` Linhas | `cd frontend; npx tsc --noEmit; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm test; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; npm run build; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }; Get-ChildItem -Path src -Include *.ts,*.tsx -Recurse -File \| ForEach-Object { if ((Get-Content $_.FullName).Count -gt 200) { throw "Excedeu 200 linhas: $($_.FullName)" } }` | Zero erros TS/Vite, 100% dos testes Vitest passando e 100% dos arquivos `.ts`/`.tsx` de `frontend/src` com `<= 200` linhas físicas. |

---

## 6. Riscos e Plano de Rollback

| Risco | Probabilidade | Impacto | Mitigação |
| :--- | :---: | :---: | :--- |
| `CampusMap2D.tsx` (`195`), `MapRoomNode.tsx` (`190`), `MapFloatingHeader.tsx` (`190`), `MapRoomDetailsCard.tsx` (`193`) ou `useMapPanZoom.ts` (`184`) ultrapassarem `200` linhas | Alta (se editados sem extração) | Alto | Extrair lógica pura de rota/touch para `mapRouteAndTouchUtils.ts` (`<= 145`), extrair `MapRoomDetailsContent.tsx` (`<= 145`) de `MapRoomDetailsCard.tsx`, compactar assinatura de `CampusMap2D.tsx` (`~185`) e validar contagem de linhas no Checker de **cada** tarefa `T01`–`T06`. |
| Ampliação dos `5` botões de `MapHeaderQuickActions` para `44x44px` esmagar o `<input type="search">` em `360px` | Alta (se mantidos em 1 linha) | Alto | Aplicar `flex-wrap sm:flex-nowrap` em `MapFloatingHeader.tsx`, mantendo busca em largura útil na linha 1 e ações distribuídas com `w-full sm:w-auto justify-between` na linha 2 em `< 640px`, preservando linha única em desktop. |
| Quebra de `tsc --noEmit` intermediária caso `MapPage.tsx` passe `hasSelectedRoom` antes dos subcomponentes aceitarem a prop | Média (se mal ordenado) | Médio | `T01` altera apenas `h-[100dvh]` em `MapPage.tsx`; `hasSelectedRoom` é adicionado simultaneamente nos subcomponentes e em `MapPage.tsx` dentro de `T05`. |
| Mudança de `onMouseEnter` para `onPointerEnter` quebrar teste ou mouse desktop | Baixa | Médio | Filtrar `e.pointerType === 'mouse'` em `MapRoomNode.tsx` (disparado normalmente por mouse desktop) combinado com fallback CSS `@media (pointer: coarse), (hover: none)` e cooldown `lastTouchAtRef`. |
| `computeRouteTransform` exceder `minScale` antiga (`0.32`) em rotas muito longas (`b6-odonto` em `360x800`) | Média | Médio | Reduzir `MAP_CAMERA_CONFIG.minScale` de `0.32` para `0.22` em `mapCameraAndUi.ts` e validar matematicamente `210`, `b6-odonto`, `lasp` e `714` na suíte `mapResponsiveAndCamera.spec.ts`. |

- **Rollback:** Escopo 100% isolado em `frontend/**` sem alterações de banco ou dependências. O rollback é imediato via `git revert <commits_da_spec_010>` (ou remoção de `mapRouteAndTouchUtils.ts`, `MapRoomDetailsContent.tsx`, dos novos `.spec` e restauração de `vitest.config.ts`), seguido de `cd frontend; npx tsc --noEmit; npm test; npm run build`.

---

## 7. Revisão Crítica Adversarial (Auditoria Pré-Execução)
- [x] Todos os arquivos, símbolos e linhas citados foram verificados diretamente no código (`App.tsx`, `MapPage.tsx`, `index.css`, `mapCameraAndUi.ts`, `mapCameraTypes.ts`, `useMapPanZoom.ts`, `useMapPointerGestures.ts`, `CampusMap2D.tsx`, `MapRoomNode.tsx`, `MapHoverTooltip.tsx`, `MapFloatingHeader.tsx`, `MapHeaderQuickActions.tsx`, `MapFilterBar.tsx`, `MapSearchDropdown.tsx`, `MapTimeSimulatorPopover.tsx`, `AppOverlayDialog.tsx`, `MapRoomDetailsCard.tsx`, `MapRoomChangesAccordion.tsx`, `MapStudentGuideCard.tsx`, `MapZoomControls.tsx`, `MapStatusLegend.tsx`, `vitest.config.ts`, `vite-env.d.ts`, `tsconfig.json`, `package.json`)?
- [x] Todos os consumidores/importadores (`CampusMap2D`, `MapBlocksLayer`, `MapPage`, `components/map/index.ts`, `AuthContext`) foram mapeados e preservados?
- [x] Respeita `AGENTS.md` (100% dos arquivos novos e refatorados `<= 200` linhas físicas, sem dados fixos nas views, touch `>= 44x44px`, `100dvh`, sem dependências surpresa em `frontend/package.json`) e compila sem `@types/node` via imports `?raw`?
- [x] Respeita `DOMAIN.md` (`RN01–RN12`, fuso `America/Sao_Paulo`, dados reais do seed oficial UNIFIO)?
- [x] Nível de Confiança: `ALTA`
