# SPEC 009 — Decomposição de Páginas, Contextos e Hooks Acima de 200 Linhas no Frontend e Desacoplamento de Apresentação

- **Status:** CONCLUÍDO
- **Autor / Solicitante:** Agente Planejador (Spec Architect) — Onda 2 (`auto-tech-debt-loop` + `spec-driven-workflow`)
- **Débitos Alvo (`TECH_DEBT.md`):** Seção 1.#1, Seção 1.#3, Seção 1.#4, Seção 1.#6, Seção 1.#7, Seção 1.#8, Seção 1.#10, Seção 1.#11, Seção 1.1, Fila #09, Fila #10, Fila #11, Fila #12
- **Referências:** [AGENTS.md](../../../AGENTS.md) · [ARCHITECTURE.md](../../ARCHITECTURE.md) · [DOMAIN.md](../../DOMAIN.md) · [TECH_DEBT.md](../../TECH_DEBT.md)

---

## 1. Problema e Objetivo
- **Problema atual:** Após a conclusão da Onda 1 (`Spec 006` e `Spec 007`) e da decomposição dos serviços de backend (`Spec 008`), **todos os 8 arquivos restantes acima do limite de `200 linhas físicas`** em `AGENTS.md` concentram-se no Frontend, somados a acoplamentos residuais de apresentação e simulação temporal (`TECH_DEBT.md` Seção 1.1 e 4.2):
  1. **Fila `#09` (`1.#1` — `OperationsAdminPage.tsx`, `677` físicas / `637` não-vazias):** Concentra estado de formulário, 3 queries TanStack, regras de seleção padrão, wizard de 6 etapas, tratamento de erro/sucesso e painel lateral de impedimentos e alterações ativas em um único componente, além de ler `env.statusLabel` e `dest.statusLabel` (`@deprecated`).
  2. **Fila `#10` (`1.#3`, `1.#5` pós-Spec 008 — `AgendaPage.tsx`, `382` físicas / `359` não-vazias; `AuthContext.tsx`, `349` físicas / `324` não-vazias):** `AgendaPage.tsx` acopla seleção de dia, banners de alertas operacionais, barra de filtros, agrupamento por slot (`groupedBySlot`) e cards de grade; `AuthContext.tsx` mistura estado global de sessão/JWT com `195` linhas de JSX do modal `<dialog>` de login e perfis de preenchimento rápido. *(Nota de rastreabilidade: na tabela renumerada pós-Spec 008 de `TECH_DEBT.md` Seção 1, os 8 arquivos ativos `#1`–`#8` correspondem aos itens pré-Spec 008 `#1, #3, #4, #6, #7, #8, #10, #11`.)*
  3. **Fila `#11` (`1.#2, 1.#4, 1.#6, 1.#7, 1.#8` pós-Spec 008):**
     - `frontend/src/constants/mapConfig.ts` (`445` físicas / `422` não-vazias) mistura configurações de câmera/chips/presets/cores com geometria de terreno, vias e blocos SVG;
     - `frontend/src/components/map/useMapPanZoom.ts` (`370` físicas / `338` não-vazias) mistura matemática imperativa de câmera/foco/rotas com `~150` linhas de listeners DOM de mouse, wheel e pinch touch;
     - `frontend/src/types/api.ts` (`338` físicas / `317` não-vazias) e `frontend/src/services/api.ts` (`300` físicas / `270` não-vazias) concentram todos os domínios (`auth`, `occupancy`, `agenda`, `operations`, `audit`, `catalog`) em arquivos únicos;
     - `frontend/src/App.tsx` (`304` físicas / `279` não-vazias) mistura ciclo de vida WebSocket (`Socket.IO`), casca do modal overlay e a função de forçamento temporal `getDefaultInitialTimestamp()`.
  4. **Fila `#12` (`1.1` e `4.2` pendente no Frontend):**
     - `buildSpatialNodes.ts` (`lines 80–81, 114–115`), `dynamicSpatialPlacement.ts` (`lines 159–160`), `MapRoomChangesAccordion.tsx` (`line 50`), `MapHoverTooltip.tsx` (`line 87`) e `OperationsAdminPage.tsx` (`lines 299, 511`) ainda leem campos marcados como `@deprecated` no DTO do backend (`statusLabel`, `hexColor`, `formattedNotice`) ou mantêm formatação textual/hex local duplicada;
     - `useMapSearchAndGuide.ts` (`lines 59–150`) e `MapPage.tsx` (`lines 70–72`) duplicam o algoritmo de resolução da aula da turma do aluno e mantêm busca textual inline sem `subjectCode`;
     - `App.tsx` (`lines 19–42`) força `simulatedAt` para `19:30` fora do turno noturno (`19:15`–`22:50`) via `getDefaultInitialTimestamp()`, mascarando a leitura real do campus em tempo real (`Agora`).
- **Objetivo esperado:** Decompor os **8 arquivos `> 200` linhas** do frontend em módulos coesos e testáveis **`<= 200` linhas físicas** (atingindo **zero** arquivos `.ts`/`.tsx` acima de 200 linhas em `frontend/src`), eliminar todas as leituras de campos `@deprecated` (`statusLabel`, `visualColor`, `hexColor`, `formattedNotice`) centralizando a apresentação visual em um único módulo derivado de `status` e dos dados estruturados de `activeChange`, consolidar busca e Guia do Estudante em helpers puros testáveis, e remover `getDefaultInitialTimestamp()` preservando **100%** da paridade visual e funcional nos viewports `360x800` e `1366x768`.
- **Perfis impactados:** `STUDENT` (leitura real em tempo real sem simulação forçada, busca com código de disciplina e Guia do Estudante consolidado, Minha Agenda, login) · `PROFESSOR` (Minha Agenda e mapa) · `ADMIN` (Operações Administrativas modularizadas, liberação de impedimentos e CRUDs).

---

## 2. Regras de Domínio e Diretrizes Aplicáveis
- **Regras de Negócio (`DOMAIN.md`):**
  - `RN01`–`RN04`: Grade oficial preservada intacta, transferências (`ROOM_TRANSFER`) e cancelamentos (`CANCELLATION`) refletidos na Agenda e nos avisos formatados localmente a partir dos campos estruturados (`type`, `originEnvironmentCode`, `destinationEnvironmentCode`, `reason`);
  - `RN05`–`RN07`, `RN11`: Precedência de 6 níveis e cores oficiais dos estados físicos (`FREE` `#22c55e`, `OCCUPIED` `#3b82f6`, `BLOCKED` `#eab308`, `UNUSABLE` `#ef4444`, `INACTIVE` `#6b7280`) derivadas exclusivamente de `status` em módulo único de apresentação;
  - `RN08`–`RN09`: Ações administrativas (`OperationsAdminPage`) exigem perfil `ADMIN` e invalidam as queries `['occupancy']`, `['agenda']`, `['active-operations']` e `['audit-history']`;
  - `RN12`: Status físico efêmero no fuso `America/Sao_Paulo` (`UTC-3`), iniciando em tempo real (`simulatedAt === undefined`) ao abrir a aplicação sem mascaramento forçado para `19:30`;
  - `D10`–`D11`: Convenção de 3 dígitos preservada em busca textual, agrupamento por blocos e nós dinâmicos.
- **Regras de Arquitetura (`AGENTS.md`, `refatoracao-segura`, `worktrees-backend-frontend`):**
  - Escopo estrito **`[FRONTEND]`** (`frontend/**`); **proibida** qualquer edição em `backend/**`;
  - **Teto absoluto de `200` linhas físicas** para todos os arquivos criados ou modificados (incluindo páginas, contextos, hooks, serviços, tipos, constantes e novas suítes Vitest);
  - **Zero regressão visual (`refatoracao-segura`):** preservar classes CSS/Tailwind, IDs DOM (`#room-card`, `#search-results-dropdown`, `#svg-route-path`, `#admin-login-email`, `#student-term-select`, etc.), atributos ARIA e comportamento de câmera/layout existentes nos viewports `360x800` e `1366x768` (ajustes de responsividade como `100dvh`, Bottom Sheet e bounding box de rotas pertencem à **Spec 010**);
  - **Zero novas dependências** em `frontend/package.json` (`AGENTS.md` Regra 4);
  - Preservação de barreis de compatibilidade (`types/api.ts`, `services/api.ts`, `constants/mapConfig.ts`, `AuthContext.tsx` com `OFFICIAL_CLASS_GROUPS` até a **Spec 011 `#16`**).

---

## 3. Escopo e Fora de Escopo

### Dentro do escopo
- **`#09` (`OperationsAdminPage.tsx`):** Extrair `components/operations/` (`operationsHelpers.ts`, `useOperationsAdmin.ts`, `OperationsRestrictedGuard.tsx`, `OperationsScopeStepFields.tsx`, `OperationsDestinationAndReasonFields.tsx`, `OperationsRegistrationForm.tsx`, `ActiveOperationsSidebar.tsx`, `index.ts`) reduzindo `OperationsAdminPage.tsx` de `677` para `<= 200` linhas físicas.
- **`#10` (`AgendaPage.tsx` e `AuthContext.tsx`):**
  - Extrair `components/agenda/` (`agendaConstants.ts`, `AgendaDayHeader.tsx`, `AgendaOperationalAlerts.tsx`, `AgendaFilterBar.tsx`, `AgendaTimeSlotSection.tsx`, `index.ts`) reduzindo `AgendaPage.tsx` de `382` para `<= 200` linhas físicas;
  - Extrair `components/auth/` (`loginModalPresets.ts`, `LoginCredentialsFields.tsx`, `LoginModalDialog.tsx`) reduzindo `AuthContext.tsx` de `349` para `<= 200` linhas físicas.
- **`#11` (`App.tsx`, `useMapPanZoom.ts`, `mapConfig.ts`, `types/api.ts`, `services/api.ts`):**
  - Fatiar `types/api.ts` (`338 -> <= 200` linhas) em `types/{auth,occupancy,agenda,operations,catalog}.ts` + barrel `types/api.ts`;
  - Fatiar `services/api.ts` (`300 -> <= 200` linhas) em `services/{httpClient,authApi,occupancyAgendaApi,operationsApi,catalogCrudApi}.ts` + barrel `services/api.ts`;
  - Fatiar `constants/mapConfig.ts` (`445 -> <= 200` linhas) em `constants/map/{mapCameraAndUi,mapTerrainGeometry,mapBlockSvgTypes,centralBlocksSvg,peripheralBlocksSvg,index}.ts` + barrel `constants/mapConfig.ts`;
  - Fatiar `components/map/useMapPanZoom.ts` (`370 -> <= 200` linhas) em `mapCameraTypes.ts` (tipos e cálculos puros de câmera), `useMapPointerGestures.ts` e `useMapPanZoom.ts`;
  - Decompor `App.tsx` (`304 -> <= 200` linhas) extraindo `hooks/useOccupancyRealtimeSync.ts` e `components/AppOverlayDialog.tsx`.
- **`#12` (Desacoplamento de Apresentação `@deprecated`, Busca/Guia e Tempo Real):**
  - Criar `frontend/src/utils/occupancyPresentation.ts` como fonte única de `STATUS_PRESENTATION_MAP`, `getEnvironmentStatusPresentation`, `formatOperationalChangeNotice` e `resolveLiveRoomPresentation` / `resolveFallbackRoomPresentation`;
  - Remover leituras e propriedades `@deprecated` (`statusLabel`, `visualColor`, `VisualColorName`, `hexColor`, `formattedNotice`) de `types/occupancy.ts`, `buildSpatialNodes.ts`, `dynamicSpatialPlacement.ts`, `MapRoomChangesAccordion.tsx`, `MapHoverTooltip.tsx`, submódulos de `OperationsAdminPage` e fixtures de teste (`spatialNodes.spec.ts`, `dynamicSpatialNodes.spec.ts`);
  - Consolidar busca e Guia do Estudante em `components/map/mapSearchAndGuideUtils.ts` (alinhado a `occupancySearchFilter.ts` incluindo `subjectCode`, consumido por `useMapSearchAndGuide.ts` e `MapPage.tsx`);
  - Remover `getDefaultInitialTimestamp()` de `App.tsx`, iniciando `simulatedAt` em `undefined` (tempo real em `America/Sao_Paulo`).
- **Suítes Vitest:** Adicionar testes unitários (`<= 200` linhas físicas cada) cobrindo apresentação centralizada, busca/guia do estudante, helpers de operações/agenda e retrocompatibilidade dos barrels.

### Fora do escopo (NÃO alterar)
- Qualquer arquivo em `backend/**` (`backend/src/**`, `backend/prisma/**`, `backend/tests/**`);
- Criação de novos endpoints de backend para guia estudantil ou busca (decisão de fronteira `[FRONTEND]`: a lógica pura de busca e guia fica isolada em `mapSearchAndGuideUtils.ts`, pronta para eventual troca por API dedicada sem impactar UI/hooks);
- Correções de responsividade da **Onda 3 / Spec 010** (`#13`–`#15`: migração `h-screen` -> `h-[100dvh]`, proteção de `resize` no teclado virtual, supressão de tooltip em touch, bounding box de rotas, Bottom Sheet mobile, legenda mobile e alvos `>= 44x44px`);
- Dinamização de dados estáticos da **Onda 4 / Spec 011** (`#16`, `#18`, `#19`: substituição de `OFFICIAL_CLASS_GROUPS` por `/academic/catalog`, gating de `DEMO_LOGIN_PROFILES` com `import.meta.env.DEV`, consumo de `mapPosition` do banco de dados);
- Alterações em `frontend/package.json`, `Dockerfile`, `docker-compose.yml` ou `nginx.conf`.

---

## 4. Política de Dados Reais (Zero Fake Data)
- Todos os cenários de especificação e testes utilizam exclusivamente entidades reais do seed oficial em `backend/prisma/seed/`:
  - **Usuários:** `aluno.es@unifio.edu.br` (`STUDENT`), `carlos.mendes@unifio.edu.br` (`PROFESSOR`), `coord.es@unifio.edu.br` (`ADMIN`);
  - **Turmas:** `2º Termo A` a `8º Termo` (destacando `6º Termo A`, `6º Termo B`, `8º Termo`);
  - **Salas e Blocos:** `Bloco 1` (`102`, `104`), `Bloco 2` (`208`, `210`), `Bloco 3` (`305`), `Bloco 7` (`705`, `709`, `711`, `712`, `713`, `725`, `730`) e `Sala 714` (cenário CRUD documentado em `TECH_DEBT.md` §4.3);
  - **Disciplinas, Docentes e Turnos:** `ES-VVS` (`Rafael Abrantes Silveira`), `ES-CCS` (`Matheus Farias Coutinho`), `ES-PI6` (`Carlos Alberto Mendes`), `ES-TG` (`Fernanda Lacerda Campos`), faixas `19:15-20:55` e `21:10-22:50`.

---

## 5. Critérios de Aceitação (Verificáveis)

- **CA-01 — Decomposição da `OperationsAdminPage` com Paridade Operacional (`#09` / `1.#1`):**
  - **Dado** um administrador (`coord.es@unifio.edu.br`) ou usuário não autenticado acessando a aba `Operações` nos viewports `360x800` e `1366x768`, no fuso `America/Sao_Paulo` (`RN12`, ex.: `simulatedAt = '2026-11-17T21:15:00-03:00'` ou tempo real)
  - **Quando** a página `OperationsAdminPage.tsx` for decomposta em `frontend/src/components/operations/*` (`operationsHelpers.ts`, `useOperationsAdmin.ts`, `OperationsRestrictedGuard.tsx`, `OperationsScopeStepFields.tsx`, `OperationsDestinationAndReasonFields.tsx`, `OperationsRegistrationForm.tsx`, `ActiveOperationsSidebar.tsx`)
  - **Então** todos os arquivos resultantes devem ter `<= 200` linhas físicas, mantendo intactos o bloqueio para não-admins (`RN08`), a seleção padrão (`Sala 208` -> `Sala 210` `FREE`), o seletor de dia BRT (`0`–`6`), o envio de `dayOfWeek` e `referenceAt: simulatedAt`, a listagem/liberação de impedimentos e revogação de alterações e a invalidação das 4 queries (`occupancy`, `agenda`, `active-operations`, `audit-history`).

- **CA-02 — Decomposição da `AgendaPage` e do `AuthContext` + `<dialog>` de Login (`#10` / `1.#3`, `1.#5`):**
  - **Dado** consultas de agenda em `AgendaPage` (ex.: `6º Termo A` na Segunda-feira com transferência `Sala 208 -> Sala 210` e `ES-VVS`) e fluxos de autenticação no modal `<dialog>` (`aluno.es@unifio.edu.br`, `carlos.mendes@unifio.edu.br`, `coord.es@unifio.edu.br` e seleção de turma) nos viewports `360x800` e `1366x768`
  - **Quando** `AgendaPage.tsx` for decomposta em `components/agenda/*` e `AuthContext.tsx` delegar presets, campos e modal para `components/auth/` (`loginModalPresets.ts`, `LoginCredentialsFields.tsx` e `LoginModalDialog.tsx`)
  - **Então** todos os arquivos resultantes devem ter `<= 200` linhas físicas (`LoginModalDialog.tsx <= 185`), `AuthContext.tsx` deve preservar `AuthProvider`, `useAuth`, limpeza de `loginError` ao abrir/fechar o modal e a exportação `OFFICIAL_CLASS_GROUPS` (consumida por `MapFilterBar.tsx`), e `AgendaPage` deve manter filtros por dia/turma/docente/busca, alertas deduplicados, agrupamento por slot (`19:15 - 20:55`, `21:10 - 22:50`) e botão `"Localizar Sala ... no Mapa"`.

- **CA-03 — Modularização de `types/api.ts`, `services/api.ts`, `mapConfig.ts`, `useMapPanZoom.ts` e `App.tsx` (`#11`):**
  - **Dado** todos os consumidores existentes em `frontend/src/**` e os testes `operationsApi.spec.ts` / `operationsSync.spec.ts` (que usam `vi.spyOn(apiClient, ...)` e validam `CAMPUS_BLOCKS_CONFIG` vs `CAMPUS_BLOCK_ANCHORS`)
  - **Quando** `types/api.ts`, `services/api.ts` e `mapConfig.ts` forem fatiados por domínio em subdiretórios com barrels retrocompatíveis, `useMapPanZoom.ts` extrair `mapCameraTypes.ts` + `useMapPointerGestures.ts`, e `App.tsx` extrair `hooks/useOccupancyRealtimeSync.ts` + `components/AppOverlayDialog.tsx`
  - **Então** todos os arquivos modificados e criados devem possuir `<= 200` linhas físicas, zero ciclos de importação ESM, preservação integral dos gestos de pan/zoom/pinch, foco (`focusNode`), rotas (`traceRouteToNode`) e escuta Socket.IO (`occupancy:updated`) nos viewports `360x800` e `1366x768`.

- **CA-04 — Remoção Completa de Leituras `@deprecated` e Centralização da Apresentação Visual (`#12` / `1.1`):**
  - **Dado** DTOs `EvaluatedEnvironmentDTO` e `ActiveOperationalChangeDTO` sem leitura (nem tipagem) dos campos `@deprecated` (`statusLabel`, `visualColor`, `VisualColorName`, `hexColor`, `formattedNotice`), para todos os 5 estados (`FREE`, `OCCUPIED`, `BLOCKED`, `UNUSABLE`, `INACTIVE`) e operações (`ROOM_TRANSFER` `208 -> 210` e `CANCELLATION`)
  - **Quando** `buildSpatialNodes.ts`, `dynamicSpatialPlacement.ts`, `MapRoomChangesAccordion.tsx`, `MapHoverTooltip.tsx`, `OperationsScopeStepFields.tsx`, `OperationsDestinationAndReasonFields.tsx` e `mapCameraAndUi.ts` consumirem `frontend/src/utils/occupancyPresentation.ts`
  - **Então** deve existir **zero** leitura ou definição de `statusLabel`, `visualColor`, `hexColor` ou `formattedNotice` sobre DTOs da API em `frontend/src/**`, mantendo cores (`#22c55e`, `#3b82f6`, `#eab308`, `#ef4444`, `#6b7280`), rótulos (`Livre`, `Ocupado`, `Impedido`, `Inutilizável`, `Inativo`) e avisos de transferência/cancelamento idênticos nos viewports `360x800` e `1366x768`.

- **CA-05 — Consolidação da Busca e Guia do Estudante + Remoção de `getDefaultInitialTimestamp()` (`#12` / `1.1`, `4.2`):**
  - **Dado** acesso ao sistema em qualquer horário no fuso `America/Sao_Paulo` (ex.: `14:00 -03:00` fora do turno noturno ou `21:15 -03:00` dentro do turno) e a lista de salas avaliadas com a turma selecionada `6º Termo A` (`ES-VVS` na `Sala 208 -> 210`, `ES-PI6` na `Sala 208`)
  - **Quando** a aplicação inicializar o `AppShell`, o usuário digitar um termo/código de disciplina (ex.: `208`, `ES-VVS`, `Rafael Abrantes`) na busca do mapa, ou selecionar a turma em `MapFilterBar`
  - **Então** `simulatedAt` deve iniciar como `undefined` (modo `"Agora"` em tempo real, sem forçar `19:30` por `getDefaultInitialTimestamp()`), e tanto `useMapSearchAndGuide.ts` quanto `MapPage.tsx` (`handleSelectStudentTerm`) devem delegar exclusivamente para `mapSearchAndGuideUtils.ts` (`filterSpatialNodesForSearch`, `resolveStudentSmartGuide`, `findStudentTargetRoomCode`) com cobertura em `subjectCode` e seleção consistente de `HAPPENING_NOW` / `UPCOMING_TODAY`.

- **CA-06 — Teto Universal `<= 200` Linhas, Typecheck, Suíte Vitest e Build de Produção:**
  - **Dado** todo o diretório `frontend/src` após a conclusão das tarefas `T01`–`T12`
  - **Quando** forem executados `cd frontend; npx tsc --noEmit`, `npm test`, `npm run build` e a auditoria PowerShell de contagem de linhas em `frontend/src` (arquivos `.ts` e `.tsx`)
  - **Então** **100%** dos arquivos `.ts`/`.tsx` de `frontend/src` devem possuir `<= 200` linhas físicas (zero exceções), o typecheck, o build Vite (`dist/`) e todas as suítes Vitest existentes e novas devem encerrar com exit code `0`, sem novas dependências em `frontend/package.json`.
