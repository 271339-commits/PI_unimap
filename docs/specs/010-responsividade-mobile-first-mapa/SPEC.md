# SPEC 010 — Responsividade Mobile-First, Proteção de Câmera, Touch UI e HUD sem Colisões

- **Status:** CONCLUÍDO
- **Autor / Solicitante:** Agente Planejador (Spec Architect) — Onda 3 (`auto-tech-debt-loop` + `spec-driven-workflow`)
- **Débitos Alvo (`TECH_DEBT.md`):** Seção 2.1, Seção 2.2, Seção 2.3, Seção 2.4, Seção 2.5, Seção 2.6, Seção 2.7, Fila #13, Fila #14, Fila #15
- **Referências:** [AGENTS.md](../../../AGENTS.md) · [ARCHITECTURE.md](../../ARCHITECTURE.md) · [DOMAIN.md](../../DOMAIN.md) · [TECH_DEBT.md](../../TECH_DEBT.md)

---

## 1. Problema e Objetivo
- **Problema atual:** Após a conclusão das Ondas 1 (`Spec 006`–`007`) e 2 (`Spec 008`–`009`), toda a camada de apresentação do mapa ainda sofre com **7 fragilidades críticas de responsividade e usabilidade touch** mapeadas na Seção 2 de `docs/TECH_DEBT.md`:
  1. **Fila `#13` (`2.1` e `2.4`):** `App.tsx:43` e `MapPage.tsx:95` usam `h-screen` (`100vh`) em vez de `h-[100dvh]`, e `AppOverlayDialog.tsx:96` / `MapRoomDetailsCard.tsx:46` usam `vh` (`90vh` / `78vh`), causando cortes sob barras retráteis mobile; além disso, `useMapPanZoom.ts:144-149` dispara `recenterCampus()` em todo evento `window.resize`, resetando o pan/zoom do usuário sempre que o teclado virtual mobile é aberto no campo de busca.
  2. **Fila `#14` (`2.3` e `2.7`):** Em dispositivos touch, `MapRoomNode.tsx:38-39` e `CampusMap2D.tsx:102-116,183-189` disparam `onMouseEnter` sintético sem `onMouseLeave`, deixando `MapHoverTooltip` congelado simultaneamente ao `#room-card`; e `computeRouteTransform` (`mapCameraTypes.ts:147-159`, chamado por `traceRouteToNode` em `useMapPanZoom.ts:118-126`) usa escala fixa (`0.5` mobile / `0.72` desktop) centrada no ponto médio entre Portaria e sala, cortando rotas diagonais extensas (ex.: Portaria até `b6-odonto` no Bloco 6 ou `lasp`) em `360x800`.
  3. **Fila `#15` (`2.2`, `2.5` e `2.6`):** Em `360x800`, os painéis `fixed` (`MapFloatingHeader.tsx`, `MapStudentGuideCard.tsx`, `MapRoomDetailsCard.tsx`, `MapZoomControls.tsx` e o toast Socket.IO de `App.tsx`) colidem entre si e o `#room-card` cobre até `78vh`, ocluindo controles de zoom e guia; `MapStatusLegend.tsx:6` usa `hidden lg:flex` deixando usuários `< 1024px` sem legenda; os botões de ação no cabeçalho (`MapHeaderQuickActions.tsx`, `MapFloatingHeader.tsx:84`) têm área clicável `~38x38px` (`< 44x44px`) e as abas entre overlays no `AppOverlayDialog.tsx:113` usam `hidden md:flex`, ocultando a navegação rápida em telas mobile.
- **Objetivo esperado:** Tornar o mapa interativo, a câmera, o traçado de rotas e todo o HUD/overlay plenamente responsivos e ergonômicos em smartphones (`360x800`) e desktops (`1366x768`), garantindo altura `100dvh`, câmera imune ao teclado virtual, supressão confiável de tooltip hover em touch, enquadramento dinâmico por *bounding box* de rota, padrão *Bottom Sheet* retrátil + auto-ocultação de cards conflitantes no mobile, legenda expansível sob demanda em `< 1024px`, alvos de toque `>= 44x44px`, abas acessíveis no modal overlay e todos os arquivos `<= 200` linhas físicas.
- **Perfis impactados:** `STUDENT` (consulta móvel em trânsito no campus, busca por turma/sala, guia da aula e rotas desde a Portaria) · `PROFESSOR` (consulta mobile de mapa e Agenda) · `ADMIN` (inspeção de salas, liberação rápida e alternância entre overlays no celular).

---

## 2. Regras de Domínio e Diretrizes Aplicáveis
- **Regras de Negócio (`DOMAIN.md`):**
  - `RN01`–`RN07`, `RN11`: Preservação integral dos 5 status físicos (`FREE`, `OCCUPIED`, `BLOCKED`, `UNUSABLE`, `INACTIVE`), cores oficiais e avisos de transferência/cancelamento no `#room-card`, legenda e guia do estudante;
  - `RN08`: Manutenção do botão de acesso à alteração operacional (`ArrowRightLeft`) e liberação rápida no `#room-card` (`ADMIN`);
  - `RN12`: Avaliação temporal em `America/Sao_Paulo` (`UTC-3`) preservada no cabeçalho, simulador de turnos (`MapTimeSimulatorPopover`) e consultas `['occupancy']`;
  - `D10`–`D11`: Navegação e destaque visual preservados para blocos `1`–`7`, anexos e nós dinâmicos criados via CRUD (ex.: `Sala 714`).
- **Regras de Arquitetura (`AGENTS.md`, `ui-mapa-responsivo`, `refatoracao-segura`):**
  - Escopo estrito **`[FRONTEND]`** (`frontend/**`); **proibida** qualquer alteração em `backend/**`;
  - **Teto absoluto de `200` linhas físicas** para todos os arquivos modificados e criados (extraindo subcomponentes/utilitários puros sempre que necessário, como `mapRouteAndTouchUtils.ts` e `MapRoomDetailsContent.tsx`);
  - **Mobile-First e Touch-Friendly (`AGENTS.md` Regra 3):** Alvos interativos `>= 44x44px` (`min-h-[44px] min-w-[44px]` / `w-11 h-11`), zero dependência de `hover`, layout baseado em `100dvh` e `overflow` controlado;
  - **Proibição de novas dependências (`AGENTS.md` Regra 4):** Zero pacotes adicionados em `frontend/package.json`.

---

## 3. Escopo e Fora de Escopo

### Dentro do escopo
- **`#13` (`2.1` e `2.4`):**
  - Substituir `h-screen` por `h-[100dvh]` em `App.tsx` e `MapPage.tsx`, e migrar `vh` para `dvh` em `AppOverlayDialog.tsx` (`max-h-[92dvh] sm:max-h-[90dvh]`) e `MapRoomDetailsCard.tsx`; ajustar o toast Socket.IO de `App.tsx` para não colidir com bordas ou botões inferiores em `360x800`;
  - Blindar `useMapPanZoom.ts` com `shouldRecenterOnViewportResize` (`mapCameraTypes.ts`) comparando apenas variações relevantes de `window.innerWidth` (`>= 48px`), impedindo reset de câmera quando o teclado virtual altera apenas a altura.
- **`#14` (`2.3` e `2.7`):**
  - Suprimir `MapHoverTooltip` e estado `hoveredInfo` em dispositivos touch / `pointer: coarse` / `hover: none` ou pós-toque recente (`index.css`, `MapHoverTooltip.tsx`, `MapRoomNode.tsx` com `onPointerEnter`/`onPointerLeave` filtrando `e.pointerType === 'mouse'`, `useMapPointerGestures.ts`, `useMapPanZoom.ts`, `CampusMap2D.tsx`, `mapRouteAndTouchUtils.ts`), limpando também `hoveredInfo` ao clicar/tocar em uma sala;
  - Calcular o *bounding box* real de todos os pontos da rota (`routeWaypoints` + destino `[targetX, targetY]`, com fallback em `mainEntrancePoint`) e ajustar dinamicamente escala e translação à área útil da viewport (`360x800` e `1366x768`) em `mapRouteAndTouchUtils.ts` / `computeRouteTransform`, ajustando `MAP_CAMERA_CONFIG.minScale` (`0.22`) e `maxRouteScale` (`1.05`) em `constants/map/mapCameraAndUi.ts`.
- **`#15` (`2.2`, `2.5` e `2.6`):**
  - Eliminar colisões de elementos `fixed` em `360x800`: converter `MapRoomDetailsCard` em **Bottom Sheet retrátil no mobile** (`< 768px`, extraindo `MapRoomDetailsContent.tsx` para respeitar `<= 200` linhas) com modos compacto (`46dvh`), rota (`28dvh`) e expandido (`76dvh`) preservando o card lateral no desktop (`md:`); ocultar `MapStudentGuideCard`, `MapZoomControls` e o gatilho mobile de `MapStatusLegend` em `< 768px` enquanto `#room-card` estiver ativo; reposicionar `MapStudentGuideCard` abaixo do cabeçalho mobile;
  - Expor legenda de cores sob demanda para telas `< 1024px` (`lg:hidden`) em `MapStatusLegend.tsx` via botão flutuante `>= 44x44px` (`aria-expanded`, `aria-controls`) mantendo a barra inline desktop (`lg:flex`);
  - Garantir área de toque `>= 44x44px` nos botões e controles de `MapFloatingHeader.tsx` (reorganizando linha de busca + barra de ações em `< 640px` com botão `UNIFIO` acessível), `MapHeaderQuickActions.tsx`, `MapFilterBar.tsx`, `MapTimeSimulatorPopover.tsx`, `MapStudentGuideCard.tsx`, `MapRoomDetailsCard.tsx`, `MapRoomChangesAccordion.tsx` e `AppOverlayDialog.tsx`, além de expor o seletor de abas (`Agenda | Operações | Histórico & CRUD`) no mobile dentro de `AppOverlayDialog.tsx`.
- **Testes automatizados (`Vitest`):** Ajustar `frontend/vitest.config.ts` para descoberta de `*.spec.{ts,tsx}` e adicionar suítes unitárias e de renderização SSR (`react-dom/server`, sem novas dependências, utilizando imports `?raw` do Vite via `vite/client`) cobrindo câmera/resize/touch/bounding box de rota, acessibilidade de alvos `44px`, legenda mobile, abas mobile e eliminação de `h-screen` / `vh`.

### Fora do escopo (NÃO alterar)
- Qualquer arquivo em `backend/**`, `schema.prisma`, `backend/prisma/seed/**` ou `frontend/package.json`;
- Dinamização de `OFFICIAL_CLASS_GROUPS`, restrição de `DEMO_LOGIN_PROFILES` a `import.meta.env.DEV` e consumo de `mapPosition` do banco (**Onda 4 / Spec 011 — `#16` e `#19`**);
- Alteração de contratos REST `/api/v1/*`, eventos Socket.IO (`occupancy:updated`) ou layout interno das tabelas/formulários administrativos além da casca `AppOverlayDialog.tsx`.

---

## 4. Política de Dados Reais (Zero Fake Data)
- Todos os cenários de especificação e testes utilizam exclusivamente entidades reais do seed oficial (`backend/prisma/seed/`) e pontos oficiais do catálogo espacial (`frontend/src/constants/spatial/`):
  - **Salas e Pontos do Campus:** `208` e `210` (Bloco 2, cenário `Manutenção no projetor`), `102` e `104` (Bloco 1), `305` (Bloco 3), `705`, `709`, `711`, `712`, `713`, `725`, `730` (Bloco 7), `b6-odonto` (Bloco 6) e `lasp` (LASP), além do cenário dinâmico `714`;
  - **Turmas, Disciplinas e Perfis:** `6º Termo A` (`ES-VVS` — `Verificação e Validação de Software`, `Rafael Abrantes Silveira`, `19:15 - 20:55`), `8º Termo` (`ES-TG` — `Fernanda Lacerda Campos`, `21:10 - 22:50`), perfis `aluno.es@unifio.edu.br`, `carlos.mendes@unifio.edu.br` e `coord.es@unifio.edu.br`.

---

## 5. Critérios de Aceitação (Verificáveis)

- **CA-01 — Altura Dinâmica `100dvh` e Remoção de `h-screen` (`#13` / `2.1`):**
  - **Dado** a aplicação carregada no navegador em viewport mobile (`360x800`) e desktop (`1366x768`), em tempo real ou simulando horário no fuso `America/Sao_Paulo` (`RN12`)
  - **Quando** o `AppShell` (`App.tsx`), a `MapPage` (`MapPage.tsx`), o modal `AppOverlayDialog` e o `#room-card` (`MapRoomDetailsCard`) forem renderizados com barras de navegação móveis retraídas ou expandidas
  - **Então** zero contêineres raiz de tela cheia devem usar `h-screen` (`100vh`), devendo utilizar `h-[100dvh]` (e `dvh` nas alturas máximas de modal/sheet), sem corte do rodapé do `#room-card`, da legenda ou do toast em `360x800`.

- **CA-02 — Proteção da Câmera Contra Teclado Virtual em `useMapPanZoom` (`#13` / `2.4`):**
  - **Dado** o mapa posicionado sobre uma sala específica (ex.: `Sala 208` ou `Sala 709`) ou com zoom/pan manual em `360x800`
  - **Quando** ocorrerem eventos `window.resize` puramente verticais ou com variação de largura inferior a `48px` (ex.: abertura do teclado virtual ao focar a busca reduzindo `360x800` para `360x460` e fechamento retornando para `360x800`)
  - **Então** `recenterCampus()` **não** deve ser disparado (preservando `scale`, `translateX` e `translateY` atuais), executando recentralização apenas quando houver mudança relevante de largura (`>= 48px`, ex.: rotação `360 <-> 800` ou redimensionamento `1366 <-> 360`).

- **CA-03 — Supressão Completa de `MapHoverTooltip` em Touch / `pointer: coarse` (`#14` / `2.3`):**
  - **Dado** o mapa exibido em dispositivo touch (`pointer: coarse` / `hover: none`) ou após interação tátil (`touchstart` / `pointerType === 'touch'`) em `360x800`, e em desktop com mouse (`pointer: fine` / `hover: hover`) em `1366x768`
  - **Quando** o usuário tocar em uma sala do mapa (ex.: `Sala 208`) no mobile vs. passar o mouse sobre a `Sala 210` no desktop
  - **Então** em touch/coarse nenhum `MapHoverTooltip` (`role="tooltip"`) ou estado `hoveredInfo` deve ficar retido após o toque ou junto ao `#room-card` (além da regra CSS `@media (pointer: coarse), (hover: none)`), enquanto no desktop com mouse o tooltip flutuante continua abrindo normalmente no `pointerenter` e fechando no `pointerleave` ou clique.

- **CA-04 — Enquadramento Dinâmico por *Bounding Box* Real em `traceRouteToNode` (`#14` / `2.7`):**
  - **Dado** rotas oficiais do campus com diferentes extensões desde a Portaria (`[1465, 1170]`): curta/média (`Sala 210` no Bloco 2) e diagonais longas (`b6-odonto` no Bloco 6 e `lasp` no LASP), avaliadas nos viewports `360x800` e `1366x768`
  - **Quando** `traceRouteToNode(code)` / `computeRouteTransform` for acionado pelo usuário no guia do estudante ou no botão `"Como Chegar (Desde a Portaria)"`
  - **Então** a transformação calculada deve considerar o *bounding box* de todos os `routeWaypoints` + destino `[targetX, targetY]`, garantindo matematicamente que **100%** dos pontos da rota projetados na tela (`translate + coord * scale`) caibam dentro da área útil segura da viewport (abaixo do `MapFloatingHeader` e acima do Bottom Sheet `28dvh` em `360x800`, e abaixo do `MapFloatingHeader` / à direita do `#room-card` lateral em `1366x768`) sem cortar extremos.

- **CA-05 — Bottom Sheet Retrátil, Legenda Sob Demanda e HUD sem Colisões (`#15` / `2.2`, `2.5`):**
  - **Dado** o mapa em `360x800` (com ou sem `MapStudentGuideCard` ativo para `6º Termo A` no fuso `America/Sao_Paulo`, `RN12`) e em `1366x768`
  - **Quando** o usuário navegar livremente, expandir a legenda mobile ou selecionar a `Sala 208` (e posteriormente acionar `"Como Chegar"`)
  - **Então**:
    1. Em `360x800` sem sala selecionada, `MapFloatingHeader`, `MapStudentGuideCard`, `MapZoomControls` (inferior direito) e o gatilho de `MapStatusLegend` (inferior esquerdo, `lg:hidden`) ocupam faixas distintas sem sobreposição; tocar no gatilho da legenda abre os 4 itens de `MAP_LEGEND_ITEMS` (`OCCUPIED`, `FREE`, `BLOCKED`, `UNUSABLE`);
    2. Ao selecionar uma sala em `360x800`, `MapRoomDetailsCard` abre como **Bottom Sheet retrátil** (padrão `max-h-[46dvh]`, compacto `max-h-[28dvh]` com rota ativa, expansível até `max-h-[76dvh]`), ocultando automaticamente `MapStudentGuideCard`, `MapZoomControls` e o gatilho mobile da legenda para eliminar colisões;
    3. Em `1366x768`, o `#room-card` permanece ancorado no canto inferior esquerdo (`md:bottom-6 md:left-6 md:w-96`), coexistindo com `MapStudentGuideCard`, `MapZoomControls` e a legenda inline (`lg:flex`) sem ocultações.

- **CA-06 — Alvos de Toque `>= 44x44px` e Navegação de Abas Mobile no Overlay (`#15` / `2.6`):**
  - **Dado** toda a barra superior (`MapFloatingHeader` + `MapHeaderQuickActions` + `MapFilterBar`), cards flutuantes (`MapStudentGuideCard`, `MapRoomDetailsCard`, `MapStatusLegend`) e o modal `AppOverlayDialog` em viewport `360x800`
  - **Quando** o usuário interagir com os botões do cabeçalho (incluindo o botão centralizador `UNIFIO`, limpar busca, Simulador, Agenda, Operações, Histórico & CRUD e Entrar/Sair), filtros, ações do guia/detalhes ou abrir qualquer painel overlay
  - **Então** todos os controles interativos primários devem possuir dimensão mínima de toque `>= 44x44px` (`min-h-[44px]` / `min-w-[44px]` ou `w-11 h-11`), a linha de busca + ações deve quebrar de forma limpa sem esmagar o campo de busca em `360px`, e o `AppOverlayDialog` deve exibir as abas `Agenda | Operações | Histórico & CRUD` acessíveis no mobile (sem `hidden md:flex`) com botão `"Voltar ao Mapa"` sem corte horizontal.

- **CA-07 — Qualidade Estrutural, Teto `<= 200` Linhas, Typecheck, Testes e Build:**
  - **Dado** todo o repositório `frontend/src` após conclusão das tarefas `T01`–`T06`
  - **Quando** forem executados `cd frontend; npx tsc --noEmit`, `npm test`, `npm run build` e a auditoria PowerShell de contagem de linhas
  - **Então** **100%** dos arquivos `.ts`/`.tsx` de `frontend/src` devem possuir `<= 200` linhas físicas, `backend/**` e `frontend/package.json` devem permanecer intocados, e typecheck, suíte Vitest e build Vite devem encerrar com exit code `0`.
