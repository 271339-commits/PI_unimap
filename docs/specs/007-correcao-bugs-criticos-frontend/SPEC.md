# SPEC 007 — Correção dos Bugs de Frontend (Dia Dinâmico, Simulador Temporal e Nós Criados no CRUD)

- **Status:** CONCLUÍDO
- **Autor / Solicitante:** Agente Planejador (Spec Architect) — Onda 1 (`auto-tech-debt-loop` + `spec-driven-workflow`)
- **Débitos Alvo (`TECH_DEBT.md`):** Seção 4.1, Seção 4.2, Seção 4.3, Fila #05, Fila #06
- **Referências:** [AGENTS.md](../../../AGENTS.md) · [ARCHITECTURE.md](../../ARCHITECTURE.md) · [DOMAIN.md](../../DOMAIN.md) · [TECH_DEBT.md](../../TECH_DEBT.md)

---

## 1. Problema e Objetivo
- **Problema atual:** Após a conclusão dos itens de backend na **Spec 006** (`#01` a `#04`), o cliente React ainda apresenta 3 falhas lógicas críticas mapeadas na Seção 4 de `docs/TECH_DEBT.md`:
  1. **`dayOfWeek` fixado em Segunda-feira (`4.1` / Fila `#05`):** Em `frontend/src/pages/OperationsAdminPage.tsx:62-65`, a consulta `fetchSchedulesAgenda` fixa `dayOfWeek: 1`, ignorando o dia da semana real ou simulado em `America/Sao_Paulo`, e `registerOperationalChange` (`lines 154-166`) não envia `dayOfWeek` dinâmico para o backend.
  2. **Dessincronia do Simulador Temporal nas mutações e listagens (`4.2` / Fila `#05`):** Em `frontend/src/services/api.ts:119-155`, `OperationsAdminPage.tsx:67-71,154-217` e `MapPage.tsx:81-96`, `simulatedAt` (`referenceAt` / `?at=`) não é propagado ao registrar alterações operacionais, listar operações/impedimentos ativos, liberar impedimentos (`releaseImpedimentRequest`) ou revogar transferências (`revokeOperationRequest`). Com isso, liberar um impedimento durante uma simulação em horário distinto do relógio real grava `releasedAt = new Date()` e mantém o ambiente bloqueado no instante simulado (`App.tsx` / `MapPage.tsx` / `OperationsAdminPage.tsx`).
  3. **Salas criadas no CRUD não aparecem no mapa nem aceitam foco (`4.3` / Fila `#06`):** `buildSpatialNodes` (`frontend/src/constants/spatial/buildSpatialNodes.ts:133-153`) itera exclusivamente sobre `RAW_SPATIAL_DEFINITIONS`, e `MapBlocksLayer.tsx:107-168` renderiza apenas `block.roomCodes` estáticos de `CAMPUS_BLOCKS_CONFIG` (`frontend/src/constants/mapConfig.ts:178-401`). Adicionalmente, `App.tsx:99-102` (`handleInspectRoomInMap`) apenas define `selectedRoomCode` sem disparar `focusNode` em `MapPage.tsx` / `CampusMap2D.tsx`. Assim, uma sala criada no CRUD (ex.: Sala `714`) é salva no PostgreSQL, mas não é desenhada no SVG e `focusNode('714')` falha silenciosamente.
- **Objetivo esperado:** Corrigir integralmente os itens `#05` (`4.1`, `4.2` no Frontend) e `#06` (`4.3`) no fuso horário oficial `America/Sao_Paulo` (`RN12`), garantindo:
  - Cálculo dinâmico de `dayOfWeek` (`0`–`6`) em `America/Sao_Paulo` a partir de `simulatedAt` (ou relógio atual quando `simulatedAt` for `undefined`);
  - Propagação ponta a ponta de `referenceAt` (`simulatedAt`) e `?at=` em todas as mutações e consultas operacionais (`api.ts`, `OperationsAdminPage.tsx`, `MapPage.tsx`, `App.tsx`);
  - Renderização determinística (sem colisão visual no bloco) e foco (`focusNode`, rota e card `#room-card`) para qualquer nova sala cadastrada via CRUD fora de `RAW_SPATIAL_DEFINITIONS`, mantendo `spatialNodes.spec.ts` e novas suítes regressivas verdes.
- **Perfis impactados:** `ADMIN` (operações, impedimentos, liberações e cadastro de novas salas no mapa) · `PROFESSOR` · `STUDENT` (localização de salas via busca e botão `"Localizar Sala ... no Mapa"` na Agenda).

---

## 2. Regras de Domínio e Diretrizes Aplicáveis
- **Regras de Negócio (`DOMAIN.md`):**
  - `RN01`, `RN02`, `RN03`, `RN04`: Operações preservam a grade oficial e operam na janela temporal do instante de referência avaliado;
  - `RN05`, `RN07`, `RN11`: Precedência de impedimentos (`BLOCKED` / `UNUSABLE`) e retorno imediato a `FREE` ou `OCCUPIED` ao liberar o impedimento no instante avaliado;
  - `RN06`: Inativação lógica preservada (`INACTIVE` `#6b7280`) inclusive para salas criadas via CRUD;
  - `RN08`, `RN09`: Ações administrativas registradas com rastreabilidade temporal consistente;
  - `RN12`: Conversão explícita para `America/Sao_Paulo` (`UTC-3`) evitando virada de dia UTC nas aulas noturnas (`19:15–20:55` e `21:10–22:50`);
  - `D10` / `D11`: Convenção de 3 dígitos das salas (`X` = Bloco, `Y` = Andar, `Z` = Sala) associando novas salas do Bloco `1`–`7` ao respectivo bloco no mapa SVG.
- **Regras de Arquitetura (`AGENTS.md`):**
  - Escopo estrito `[FRONTEND]` (`frontend/**`); proibida alteração em `backend/**` (contratos de API da Spec 006 já estão prontos);
  - Separação estrita entre utilitários/dados espaciais e componentes visuais;
  - Limite máximo de `200 linhas` físicas por arquivo de componente, view ou submódulo novo/refatorado (arquivos legados `> 200` linhas — `OperationsAdminPage.tsx`, `App.tsx`, `api.ts`, `mapConfig.ts`, `useMapPanZoom.ts` — agendados para a **Spec 009** recebem apenas edições cirúrgicas sem inflamento estrutural, enquanto `MapPage.tsx`, `CampusMap2D.tsx`, `MapBlocksLayer.tsx`, `MapFloatingHeader.tsx`, `buildSpatialNodes.ts` e todos os novos módulos/testes permanecem `<= 200` linhas físicas);
  - Responsividade mobile (`360x800`, toque `r=28` em `MapRoomNode` / sem depender de `hover` exclusivo) e desktop (`1366x768`);
  - Proibição de novas dependências em `frontend/package.json`.

---

## 3. Escopo e Fora de Escopo

### Dentro do escopo
- **`#05` (`4.1` e `4.2` no Frontend):**
  - Extrair utilitário puro `frontend/src/utils/timezone.ts` (`<= 200` linhas) para resolução de `dayOfWeek`, `dateISO`, `timeHHmm` e campos sincronizados do simulador/operações (`resolveSimulatorFieldsSP`) em `America/Sao_Paulo` (suportando virada UTC após `21:00` e meia-noite `h23`);
  - Atualizar `frontend/src/services/api.ts` para aceitar e enviar `dayOfWeek?` e `referenceAt?` em `registerOperationalChange`, `?at=`/`?referenceAt=` em `fetchActiveOperations`, e `referenceAt?` em `releaseImpedimentRequest` e `revokeOperationRequest`;
  - Atualizar `frontend/src/pages/OperationsAdminPage.tsx` para calcular `dayOfWeek` dinâmico em `America/Sao_Paulo` a partir de `simulatedAt` (com seletor de dia sincronizado), passar `{ at: simulatedAt }` em `fetchActiveOperations` e enviar `dayOfWeek` + `referenceAt: simulatedAt` em todas as mutações (`registerOperationalChange`, `releaseImpedimentRequest`, `revokeOperationRequest`);
  - Atualizar `frontend/src/pages/MapPage.tsx` (`handleReleaseImpediment`) para enviar `simulatedAt` em `releaseImpedimentRequest`, `frontend/src/components/map/MapFloatingHeader.tsx` para sincronizar inputs do simulador com `simulatedAt` em `America/Sao_Paulo`, e `frontend/src/App.tsx` para manter propagação consistente de `simulatedAt` e solicitação de foco de sala (`focusRequest`).
- **`#06` (`4.3` no Frontend):**
  - Extrair âncoras geométricas dos blocos (`CAMPUS_BLOCK_ANCHORS`) e algoritmo de posicionamento sem sobreposição (`buildDynamicSpatialLandmark`) em `frontend/src/constants/spatial/blockAnchors.ts` e `frontend/src/constants/spatial/dynamicSpatialPlacement.ts` (`<= 200` linhas cada), enriquecendo `CAMPUS_BLOCKS_CONFIG` em `frontend/src/constants/mapConfig.ts` com `blockCode` e `blockFilterKey` sem dependência circular;
  - Atualizar `frontend/src/constants/spatial/buildSpatialNodes.ts` para incorporar qualquer ambiente da API fora de `RAW_SPATIAL_DEFINITIONS` (pertencente aos Blocos `1`–`7` ou a blocos inéditos criados via CRUD);
  - Atualizar `frontend/src/components/map/MapBlocksLayer.tsx`, `frontend/src/components/CampusMap2D.tsx` e `frontend/src/components/map/useMapPanZoom.ts` para renderizar nós dinâmicos nos respectivos blocos SVG, aceitar foco por `code` ou `id` (inclusive aguardando refetch pendente) e integrar o salto `"Localizar Sala ... no Mapa"` vindo de `AgendaPage.tsx` via `App.tsx` -> `MapPage.tsx`;
  - Atualizar `frontend/src/constants/spatial/__tests__/spatialNodes.spec.ts` e criar testes unitários/regressivos em `Vitest`.

### Fora do escopo (NÃO alterar)
- Qualquer arquivo em `backend/**` (`backend/src/**`, `backend/prisma/**`, `backend/tests/**`);
- Decomposição estrutural de `OperationsAdminPage.tsx`, `AgendaPage.tsx`, `AuthContext.tsx`, `App.tsx`, `api.ts`, `mapConfig.ts` e `useMapPanZoom.ts` em submódulos `<= 200` linhas (pertence à **Spec 009** — `#09` a `#12`);
- Remoção do `getDefaultInitialTimestamp()` em `App.tsx:19-42` e remoção de campos `@deprecated` (`statusLabel`, `hexColor`, `formattedNotice`), explicitamente agendadas para a **Spec 009** (`#12`);
- Ajustes de responsividade da Onda 3 (`100dvh`, teclado virtual, *Bottom Sheet* HUD, bounding box de rotas, supressão de tooltip em touch — pertencem à **Spec 010**, `#13` a `#15`);
- Persistência/leitura de `mapPosition` SVG no banco de dados e substituição de `OFFICIAL_CLASS_GROUPS` (pertencem à **Spec 011**, `#16` a `#19`).

---

## 4. Política de Dados Reais (Zero Fake Data)
- Todos os cenários e testes utilizam exclusivamente entidades reais do seed oficial em `backend/prisma/seed/`:
  - **Usuários:** `coord.es@unifio.edu.br` (`ADMIN`), `carlos.mendes@unifio.edu.br` (`PROFESSOR`), `aluno.es@unifio.edu.br` (`STUDENT`);
  - **Blocos e Salas do Seed:** `Bloco 1` (`102`, `104`), `Bloco 2` (`208`, `210`), `Bloco 3` (`305`), `Bloco 7` (`705`, `709`, `711`, `712`, `713`, `725`, `730`);
  - **Turmas, Disciplinas e Horários:** `2º Termo A` (`ES-REQ`, `ES-PI2`, `ES-LPC`, Sala `709`), `6º Termo A` (`ES-VVS` na Segunda, `ES-CCS` na Terça, `ES-GCE` / `ES-PI6` na Quarta, Sala `208` -> `210`), `6º Termo B` (`ES-CCS` na Segunda, `ES-VVS` na Terça, Sala `725`), `8º Termo` (`ES-TG` na Segunda, `ES-PI8` na Terça, Sala `102`), faixas `19:15-20:55` e `21:10-22:50`;
  - **Cenário de CRUD novo ambiente (`4.3`):** `Sala 714` (`code: '714'`, `name: 'Sala Nova 714 | Central 07'`, `Bloco 7 - Central 07`, `1º Andar`), conforme padrão já documentado em `TECH_DEBT.md` §4.3, `EnvironmentsCrudTab.tsx:87,115` e `spatialNodes.spec.ts:164`.

---

## 5. Critérios de Aceitação (Verificáveis)

- **CA-01 — Cálculo Dinâmico de `dayOfWeek` em `America/Sao_Paulo` na `OperationsAdminPage` (`#05` / `4.1`):**
  - **Dado** a `Sala 208` com aulas do `6º Termo A` distintas por dia (`ES-VVS` na Segunda `1`, `ES-CCS` na Terça `2`, `ES-GCE`/`ES-PI6` na Quarta `3`) e um administrador (`coord.es@unifio.edu.br`) usando o simulador no fuso `America/Sao_Paulo`
  - **Quando** `simulatedAt` estiver em Terça-feira noturna após `21:00` (`2026-11-17T21:15:00-03:00` ou equivalente UTC `2026-11-18T00:15:00.000Z`), Quarta-feira (`2026-11-18T19:30:00-03:00`) ou Domingo (`2026-11-15T14:00:00-03:00`), ou em tempo real (`simulatedAt === undefined`)
  - **Então** `OperationsAdminPage.tsx` deve calcular `dayOfWeek` no fuso `America/Sao_Paulo` (`2` na Terça `21:15 -03:00` mesmo sendo `00:15Z` de Quarta; `3` na Quarta; `0` no Domingo), consultar `GET /api/v1/schedules/agenda?dayOfWeek=<dia>&at=<simulatedAt>` exibindo apenas as aulas daquele dia no seletor de programação, e enviar `dayOfWeek` + `referenceAt: simulatedAt` ao chamar `POST /api/v1/operations/register` (inclusive nos viewports `360x800` e `1366x768`).

- **CA-02 — Propagação de `simulatedAt` (`referenceAt` / `?at=`) nas Operações Administrativas (`#05` / `4.2`):**
  - **Dado** o simulador temporal apontando para um instante `simulatedAt` distinto do relógio real no fuso `America/Sao_Paulo` (ex.: `2026-11-18T19:30:00-03:00` ou `2 horas atrás`) e o `Lab. Inf. 713` inicialmente `FREE`
  - **Quando** o administrador registrar impedimento/transferência em `OperationsAdminPage.tsx`, consultar a lista lateral de operações/impedimentos ativos e posteriormente clicar em `"Liberar Sala + Retornar Aulas"`, `"Apenas Liberar Sala"` ou revogar alteração
  - **Então** `fetchActiveOperations` deve consultar `GET /api/v1/operations/active?at=<simulatedAt>`, `registerOperationalChange` deve enviar `referenceAt: simulatedAt`, `releaseImpedimentRequest` deve enviar `{ revertAssociatedTransfers, referenceAt: simulatedAt }` e `revokeOperationRequest` deve enviar `{ referenceAt: simulatedAt }`, fazendo a sala refletir imediatamente `BLOCKED` após o registro e `FREE`/`OCCUPIED` após a liberação dentro do mesmo `simulatedAt` (e mantendo compatibilidade quando `simulatedAt` for `undefined`).

- **CA-03 — Liberação Direta no Card do Mapa Sincronizada com o Simulador (`#05` / `4.2`):**
  - **Dado** a `Sala 208` com impedimento ativo `BLOCKED` no timestamp simulado `simulatedAt` em `America/Sao_Paulo` e exibida no `#room-card` (`MapRoomDetailsCard` / `MapRoomChangesAccordion`) nos viewports `360x800` e `1366x768`
  - **Quando** o administrador clicar no botão `"Liberar e Reverter Aula"` no card da sala dentro de `MapPage.tsx`
  - **Então** `MapPage.tsx` deve invocar `releaseImpedimentRequest(impedimentId, revertTransfers, simulatedAt)`, invalidar as queries `['occupancy']`, `['agenda']`, `['audit-history']` e `['active-operations']`, e o mapa deve atualizar a bolinha da `Sala 208` para `OCCUPIED` (Azul) ou `FREE` (Verde) imediatamente sem precisar sair do modo simulado.

- **CA-04 — Renderização no SVG e Inclusão de Salas Criadas via CRUD em `buildSpatialNodes` e `MapBlocksLayer` (`#06` / `4.3`):**
  - **Dado** uma nova sala cadastrada via CRUD no PostgreSQL fora de `RAW_SPATIAL_DEFINITIONS` (ex.: `Sala 714` — `Sala Nova 714 | Central 07` no `Bloco 7`, `1º Andar`, ou nova sala no `Bloco 1`/`2`/`3` ou em um bloco inédito fora de `CAMPUS_BLOCKS_CONFIG`)
  - **Quando** `GET /api/v1/environments/occupancy` retornar essa sala em `environments[]` e `buildSpatialNodes(environments)` + `CampusMap2D` / `MapBlocksLayer` renderizarem o mapa nos viewports `360x800` e `1366x768`
  - **Então** `buildSpatialNodes` deve gerar um `SpatialLandmarkInfo` completo com `code: '714'`, `shortLabel: '714'`, `blockFilterKey: 'Bloco 7'`, `targetX`/`targetY` finitos calculados via `toWorldCoords`, distância mínima sem sobreposição com as 7 salas oficiais do Bloco 7 (`705`, `709`, `711`, `712`, `713`, `725`, `730`) e `routeWaypoints` válidos; `MapBlocksLayer` deve desenhar o nó `#room-714` clicável (`r=28` toque) dentro do grupo SVG do `Bloco 7` (e em grupo fallback caso pertença a bloco não mapeado); e o teste atualizado em `spatialNodes.spec.ts` deve validar esse comportamento.

- **CA-05 — Foco da Câmera (`focusNode`), Busca, Rota e Card de Detalhes para Novas Salas (`#06` / `4.3`):**
  - **Dado** a `Sala 714` renderizada no mapa a partir dos dados da API (e opcionalmente alocada na grade de Quarta-feira `19:15–20:55`) nos viewports `360x800` e `1366x768`
  - **Quando** o usuário clicar na bolinha `#room-714`, selecioná-la na busca instantânea (`MapSearchDropdown`), acionar `"Como Chegar"` (`traceRouteToNode('714')`), ou clicar em `"Localizar Sala 714 no Mapa"` na tela `AgendaPage.tsx` (disparando `App.handleInspectRoomInMap('714')` -> `MapPage` -> `focusNode('714')`)
  - **Então** `CampusMap2D` / `useMapPanZoom.focusNode('714')` (aceitando `code` ou `id` e aguardando eventual refetch em curso) deve centralizar a câmera nas coordenadas `(targetX, targetY)` de `714`, abrir `#room-card` com os dados reais da sala (nome, setor, capacidade, status e docente/turma) e traçar o caminho SVG animado `#svg-route-path` desde a portaria (`[1465, 1170]`) até `(targetX, targetY)` sem erros ou retornos `undefined`.
