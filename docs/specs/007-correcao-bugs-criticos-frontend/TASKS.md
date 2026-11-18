# TASKS 007 — Correção dos Bugs de Frontend (Dia Dinâmico, Simulador Temporal e Nós Criados no CRUD)

- **Spec:** [SPEC.md](./SPEC.md)
- **Plano:** [PLAN.md](./PLAN.md)
- **Status Global:** EM EXECUÇÃO

---

## Fila de Execução (Loop Engineering)

### [x] T01 — [FRONTEND] Criar Utilitário de Fuso `America/Sao_Paulo` em `utils/timezone.ts` e Reaproveitar em `useMapSearchAndGuide.ts` (`#05` / `4.1`, `4.2`)
- **Depende de:** Nenhuma
- **CAs atendidos:** CA-01, CA-02
- **Arquivos permitidos:**
  - `frontend/src/utils/timezone.ts`
  - `frontend/src/utils/__tests__/timezone.spec.ts`
  - `frontend/src/components/map/useMapSearchAndGuide.ts`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Criar `frontend/src/utils/timezone.ts` (`<= 200` linhas físicas) usando `Intl.DateTimeFormat` nativo com `timeZone: 'America/Sao_Paulo'` e `hourCycle: 'h23'` (normalizando strings ISO ingênuas sem offset com `-03:00` e tratando `input === 0` sem fallback indevido para `new Date()`), exportando funções puras testáveis em Node:
     - `extractSaoPauloParts(input?: Date | string | number)` -> `{ dateISO, timeHHmm, dayOfWeek, dayOfWeekLabel }`;
     - `getSaoPauloDayOfWeek(input?: Date | string | number): number` (fallback seguro para dia atual em `America/Sao_Paulo` se `input` for `undefined`/vazio/inválido);
     - `getTodayDateStringSP(): string`;
     - `resolveSimulatorFieldsSP(simulatedAt?: string): { simDate: string; simTime: string; dayOfWeek: number } | null` (helper puro seguro para sincronizar inputs do simulador e dia de operações sem lançar exceção quando `simulatedAt` for `undefined`/vazio/inválido);
     - `WEEKDAY_OPTIONS_PT` (`0` Domingo a `6` Sábado).
  2. Em `frontend/src/components/map/useMapSearchAndGuide.ts` (`<= 200` linhas físicas):
     - Delegar `getTodayDateStringSP` para `../../utils/timezone`, mantendo `export { getTodayDateStringSP }` para retrocompatibilidade com `components/map/index.ts` e `MapFloatingHeader.tsx`;
     - Em `selectedNode` (`line 163`), aceitar `n.code === selectedRoomCode || n.id === selectedRoomCode`.
  3. Criar `frontend/src/utils/__tests__/timezone.spec.ts` (`<= 200` linhas físicas) validando `extractSaoPauloParts`, `getSaoPauloDayOfWeek` e `resolveSimulatorFieldsSP` em `2026-11-17T21:15:00-03:00` e `2026-11-18T00:15:00.000Z` (`dayOfWeek: 2`, `dateISO: '2026-11-17'`, `timeHHmm: '21:15'`), Quarta (`2026-11-18T19:30:00-03:00` -> `3`), Domingo (`2026-11-15T14:00:00-03:00` -> `0`), meia-noite (`'00:00'`), ISO ingênua e retorno seguro com `undefined`/inválido.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; npm test`
- **Mensagem de Commit sugerida:** `feat(frontend): cria utilitario de fuso horario America/Sao_Paulo para operacoes e mapa`

---

### [x] T02 — [FRONTEND] Propagar `dayOfWeek`, `referenceAt` e `?at=` nas Funções de `services/api.ts` (`#05` / `4.1`, `4.2`)
- **Depende de:** Nenhuma
- **CAs atendidos:** CA-01, CA-02, CA-03
- **Arquivos permitidos:**
  - `frontend/src/services/api.ts`
  - `frontend/src/pages/OperationsAdminPage.tsx` *(exclusivamente linha `69`)*
  - `frontend/src/services/__tests__/operationsApi.spec.ts`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Em `frontend/src/services/api.ts` (edição cirúrgica preservando 100% de retrocompatibilidade das chamadas atuais):
     - Adicionar `dayOfWeek?: number;` e `referenceAt?: string;` ao parâmetro `payload` de `registerOperationalChange`;
     - Atualizar `fetchActiveOperations(params?: { at?: string; referenceAt?: string })` para enviar `{ params }` em `apiClient.get<ActiveOperationsResponse>('/operations/active', ...)` quando `params?.at` ou `params?.referenceAt` estiver definido (omitindo `{ params }` quando vazio/`undefined`);
     - Atualizar `releaseImpedimentRequest(impedimentId: string, revertAssociatedTransfers = false, referenceAt?: string)` para incluir `referenceAt` no payload quando definido;
     - Atualizar `revokeOperationRequest(changeId: string, referenceAt?: string)` para enviar `{ referenceAt }` no body apenas quando definido.
  2. Em `frontend/src/pages/OperationsAdminPage.tsx` (**alteração estritamente limitada à linha `69`**, preservando o restante do arquivo para a `T03`):
     - Encapsular `queryFn: fetchActiveOperations` como `queryFn: () => fetchActiveOperations()`, evitando erro `TS2559` entre `QueryFunctionContext` (`@tanstack/react-query` v5) e o tipo `{ at?: string; referenceAt?: string }`, e impedindo envio acidental de `{ client, queryKey, signal, meta }` em `?` antes da `T03`.
  3. Criar `frontend/src/services/__tests__/operationsApi.spec.ts` (`<= 200` linhas físicas) usando `vi.spyOn(apiClient, ...)` (`afterEach(() => vi.restoreAllMocks())`) validando rotas, params `?at=` e payloads enviados com e sem `referenceAt`/`dayOfWeek`.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; npm test`
- **Mensagem de Commit sugerida:** `fix(frontend): suporta dayOfWeek, referenceAt e parametro at em services/api.ts`

---

### [x] T03 — [FRONTEND] Usar `dayOfWeek` Dinâmico (`America/Sao_Paulo`) e `simulatedAt` em `OperationsAdminPage.tsx` (`#05` / `4.1`, `4.2`)
- **Depende de:** T01, T02
- **CAs atendidos:** CA-01, CA-02
- **Arquivos permitidos:**
  - `frontend/src/pages/OperationsAdminPage.tsx`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Em `frontend/src/pages/OperationsAdminPage.tsx` (edição cirúrgica no arquivo legado `> 200` linhas agendado para decomposição na Spec 009 `#09`):
     - Importar `getSaoPauloDayOfWeek` e `WEEKDAY_OPTIONS_PT` de `../utils/timezone`;
     - Substituir `dayOfWeek: 1` fixo (`lines 62-65`) por estado `selectedDayOfWeek` inicializado com `getSaoPauloDayOfWeek(simulatedAt)` e sincronizado via `useEffect` sempre que `simulatedAt` mudar;
     - Atualizar a query `agendaData` para `queryKey: ['agenda', selectedDayOfWeek, '', '', '', simulatedAt]` e `fetchSchedulesAgenda({ dayOfWeek: selectedDayOfWeek, at: simulatedAt })`;
     - Atualizar a query `activeOps` (`lines 67-71`) para `queryKey: ['active-operations', simulatedAt]` e `queryFn: () => fetchActiveOperations({ at: simulatedAt })`;
     - Exibir seletor compacto do dia da semana (`WEEKDAY_OPTIONS_PT`, `0`–`6`) junto da seção `2. Programação Afetada na Sala de Origem` (resetando `selectedScheduleId` apenas ao alterar o dia manualmente no seletor);
     - Enviar `dayOfWeek: selectedDayOfWeek` e `referenceAt: simulatedAt` em `registerOperationalChange` (`lines 154-166`), e repassar `simulatedAt` em `releaseImpedimentRequest(id, revert, simulatedAt)` (`line 189`) e `revokeOperationRequest(id, simulatedAt)` (`line 206`).
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; npm test`
- **Mensagem de Commit sugerida:** `fix(frontend): envia dayOfWeek dinamico em America/Sao_Paulo e referenceAt em OperationsAdminPage`

---

### [x] T04 — [FRONTEND] Propagar `simulatedAt` na Liberação do Mapa, Sincronizar Simulador e Focar Sala Vinda da Agenda (`#05` / `4.2`, `#06` / `4.3`)
- **Depende de:** T01, T02
- **CAs atendidos:** CA-02, CA-03, CA-05
- **Arquivos permitidos:**
  - `frontend/src/pages/MapPage.tsx`
  - `frontend/src/components/map/MapFloatingHeader.tsx`
  - `frontend/src/App.tsx`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Em `frontend/src/pages/MapPage.tsx` (atualmente `188` linhas — manter estritamente `<= 200` linhas físicas, compactando imports/destructuring das linhas `6-14` e `29-38` para folga):
     - Em `handleReleaseImpediment` (`line 85`), chamar `releaseImpedimentRequest(impedimentId, revertTransfers, simulatedAt)`;
     - Aceitar prop opcional `focusRequest?: { code: string; nonce: number } | null` e executar `useEffect` que limpa `activeRouteTargetCode`/`releaseFeedback` e aciona `mapRef.current?.focusNode(focusRequest.code)` quando `focusRequest` mudar.
  2. Em `frontend/src/components/map/MapFloatingHeader.tsx` (atualmente `191` linhas — manter estritamente `<= 200` linhas físicas):
     - Importar `resolveSimulatorFieldsSP` de `../../utils/timezone` e sincronizar `simDate` e `simTime` via `useEffect` sempre que `simulatedAt` mudar e retornar valores válidos;
     - Compactar o destructuring de `props` (`lines 30-48`) para garantir folga segura `<= 200` linhas físicas após adicionar o import e o `useEffect`.
  3. Em `frontend/src/App.tsx` (edição cirúrgica preservando `getDefaultInitialTimestamp()` até a Spec 009 `#12`):
     - Adicionar estado `focusRequest` atualizado em `handleInspectRoomInMap(roomCode)` junto de `setSelectedRoomCode(roomCode)` e `setActiveOverlay(null)`, repassando `focusRequest={focusRequest}` para `<MapPage ... />`.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; npm test; npm run build`
- **Mensagem de Commit sugerida:** `fix(frontend): propaga simulatedAt na liberacao do mapa e aciona focusNode ao voltar da Agenda`

---

### [ ] T05 — [FRONTEND] Criar Âncoras de Blocos (`blockAnchors.ts`) e Posicionamento Dinâmico Sem Colisão (`dynamicSpatialPlacement.ts`) (`#06` / `4.3` — Parte 1)
- **Depende de:** Nenhuma
- **CAs atendidos:** CA-04, CA-05
- **Arquivos permitidos:**
  - `frontend/src/constants/spatial/blockAnchors.ts`
  - `frontend/src/constants/spatial/dynamicSpatialPlacement.ts`
  - `frontend/src/constants/mapConfig.ts`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Criar `frontend/src/constants/spatial/blockAnchors.ts` (`<= 200` linhas físicas, sem importar `mapConfig.ts` ou `buildSpatialNodes.ts`) definindo `CAMPUS_BLOCK_ANCHORS` com `id`, `blockCode` (`'1'`..`'7'` ou `null` para `'giovanelli'`/`'lasp'`), `blockFilterKey`, `origin: [number, number, number]`, `safeBounds: { minX, maxX, minY, maxY }`, `defaultWalkTime` e `defaultRouteWaypoints`.
  2. Em `frontend/src/constants/mapConfig.ts`, importar `CAMPUS_BLOCK_ANCHORS`, estender `CampusBlockSvgConfig` com `blockCode: string | null` e `blockFilterKey: string` e preenchê-los em cada bloco de `CAMPUS_BLOCKS_CONFIG`.
  3. Criar `frontend/src/constants/spatial/dynamicSpatialPlacement.ts` (`<= 200` linhas físicas) preservando o **grafo acíclico de módulos**:
     - **PROIBIDO importar `buildSpatialNodes.ts` ou `mapConfig.ts` dentro de `dynamicSpatialPlacement.ts`!** Importar apenas de `./blockAnchors`, `./spatialTypes` e `../../types/api`;
     - Exportar `interface DynamicRoomPresentation { subjectName: string; professorName: string; classGroupName: string; scheduleLabel: string }` e implementar `buildDynamicSpatialLandmark(...)` recebendo `presentation: DynamicRoomPresentation` já calculado por parâmetro (calculado pelo caller `buildSpatialNodes.ts` via `resolveLiveRoomPresentation(env)` na `T06`);
     - Localizar a âncora por `env.block.code` (`'1'`..`'7'`), calcular `[lx, ly]` livre dentro de `safeBounds` com distância euclidiana `>= 38`px de `occupiedLocalCenters` (com expansão em grade externa caso o interior do bloco lote) e registrar o ponto ocupado;
     - Para blocos não mapeados em `CAMPUS_BLOCK_ANCHORS` (ex.: `Bloco 8`), alocar coordenadas determinísticas na área de expansão do campus definindo `blockFilterKey: 'Bloco ' + env.block.code`, `blockOrigin` e `localCenter` consistentes para que `toWorldCoords(...blockOrigin, ...localCenter)` corresponda exatamente às coordenadas globais `(targetX, targetY)` usadas por `MapBlocksLayer`, `focusNode`, `#svg-route-path` e `MapHoverTooltip`, além de gerar `routeWaypoints` desde `[1465, 1170]`;
     - Definir `shortLabel: env.code`, `capacityLabel: (env.capacity ?? 40) + ' lugares'` (template string `${env.capacity ?? 40} lugares`) e anexar `evaluatedEnv: env`.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; npm test`
- **Mensagem de Commit sugerida:** `feat(frontend): adiciona ancoras de blocos e posicionamento dinamico aciclico sem colisao`

---

### [ ] T06 — [FRONTEND] Integrar Nós Dinâmicos em `buildSpatialNodes.ts` e Atualizar `spatialNodes.spec.ts` (`#06` / `4.3` — Parte 2)
- **Depende de:** T05
- **CAs atendidos:** CA-04, CA-05
- **Arquivos permitidos:**
  - `frontend/src/constants/spatial/buildSpatialNodes.ts`
  - `frontend/src/constants/spatial/index.ts`
  - `frontend/src/constants/spatial/__tests__/spatialNodes.spec.ts`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Em `frontend/src/constants/spatial/buildSpatialNodes.ts` (`<= 200` linhas físicas):
     - Importar `buildDynamicSpatialLandmark` de `./dynamicSpatialPlacement` (mantendo o grafo estritamente acíclico, pois `dynamicSpatialPlacement.ts` **não** importa `buildSpatialNodes.ts`);
     - Registrar códigos mapeados em `RAW_SPATIAL_DEFINITIONS` (`handledCodes`) e os `localCenter` ocupados por `blockFilterKey`;
     - Após mapear `RAW_SPATIAL_DEFINITIONS`, ordenar por `code` os ambientes de `environments` ausentes de `handledCodes`, calcular `const presentation = resolveLiveRoomPresentation(env)` localmente e repassar `presentation` para `buildDynamicSpatialLandmark(...)`, anexando os nós gerados ao retorno (também tratando `liveEnv.capacity ?? 40` em `buildLiveSpatialLandmark`);
     - Re-exportar `CAMPUS_BLOCK_ANCHORS`, `buildDynamicSpatialLandmark` e `type DynamicRoomPresentation` em `frontend/src/constants/spatial/index.ts`.
  2. Em `frontend/src/constants/spatial/__tests__/spatialNodes.spec.ts` (`<= 200` linhas físicas):
     - Atualizar a fixture `extraRoom714` (`line 164`) para informar explicitamente `block: { id: 'blk-7', code: '7', name: 'Bloco 7 - Central 07' }` e `floor: { id: 'flr-7-1', level: 1, name: '1º Andar (Central 07)' }` (sobrescrevendo o padrão `Bloco 2` de `makeEnvDto` nas linhas `13-14`, sem o qual `buildDynamicSpatialLandmark` alocaria `714` no `Bloco 2`);
     - Atualizar as asserções (`lines 167, 182-184`) para confirmar que `nodes` inclui `714` (`RAW_SPATIAL_DEFINITIONS.length + 1`), com `blockFilterKey: 'Bloco 7'`, coordenadas finitas via `toWorldCoords` e distância `>= 38px` sem sobreposição às salas `705`–`730`.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; npm test; npm run build`
- **Mensagem de Commit sugerida:** `fix(frontend): integra salas dinamicas do CRUD em buildSpatialNodes sem ciclos ESM`

---

### [ ] T07 — [FRONTEND] Renderizar e Focar Novas Salas do CRUD em `MapBlocksLayer`, `CampusMap2D` e `useMapPanZoom` (`#06` / `4.3` — Parte 3)
- **Depende de:** T06
- **CAs atendidos:** CA-04, CA-05
- **Arquivos permitidos:**
  - `frontend/src/components/map/MapBlocksLayer.tsx`
  - `frontend/src/components/CampusMap2D.tsx`
  - `frontend/src/components/map/useMapPanZoom.ts`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Em `frontend/src/components/map/MapBlocksLayer.tsx` (`<= 200` linhas físicas, compactando atributos repetitivos se necessário):
     - Dentro de `CAMPUS_BLOCKS_CONFIG.map(...)`, renderizar além de `block.roomCodes` os nós dinâmicos presentes em `nodeByCode` cujo `node.blockFilterKey === block.blockFilterKey` e que não constem em `block.roomCodes` ou `block.annex?.roomCodes` (evitando duplicar `b3-anfiteatro`);
     - Para nós de blocos inéditos fora de `CAMPUS_BLOCKS_CONFIG`, renderizar `<g id="group-dynamic-blocks">` envolvendo cada nó em `<g transform="translate(bx, by) rotate(deg)">` (usando `node.blockOrigin`) antes de `<MapRoomNode />`, garantindo que `MapRoomNode.tsx:28-36` (`translate(lx, ly)`) alinhe exatamente com `(targetX, targetY)` de `focusNode`, `#svg-route-path` e `MapHoverTooltip` (evitando desenho em `(0, 0)`), e marcar `isSelected={selectedRoomCode === node.code || selectedRoomCode === node.id}`.
  2. Em `frontend/src/components/CampusMap2D.tsx` (`<= 200` linhas físicas) e `frontend/src/components/map/useMapPanZoom.ts` (edição cirúrgica):
     - Atualizar `focusNode` (`useMapPanZoom.ts:71-90`) e `traceRouteToNode` (`useMapPanZoom.ts:124-142`) no hook, e atualizar `routeTargetNode` (`CampusMap2D.tsx:122-124`) no componente para resolver `nodeByCode.get(codeOrId) ?? spatialNodes.find((n) => n.id === codeOrId)`, preservando `nodeByCode` indexado apenas por `code` e compactando o bloco de exportação em `CampusMap2D.tsx:16-20` para manter `<= 200` linhas;
     - Em `useMapPanZoom.ts`: guardar `pendingFocusRef` se `focusNode` for chamado antes do término do refetch de `environments`; no `useEffect` de `activeFilter` (`useMapPanZoom.ts:164-186`), ignorar `recenterCampus()` e enquadramento automático enquanto houver `pendingFocusRef.current` pendente (`!pendingFocusRef.current`), e declarar o `useEffect` consumidor de `pendingFocusRef.current` **após** o efeito de `activeFilter`, impedindo o reset da câmera logo após o refetch de `environments` (limpando `pendingFocusRef.current` ao focar, no `recenterCampus` imperativo ou ao iniciar arrasto).
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; npm test; npm run build`
- **Mensagem de Commit sugerida:** `fix(frontend): renderiza e permite foco/rota para novas salas do CRUD no SVG do mapa`

---

### [ ] T08 — [FRONTEND] Adicionar Suítes Regressivas Complementares da Spec 007 e Auditar Limite de Linhas e Build (`#05`, `#06`)
- **Depende de:** T03, T04, T07
- **CAs atendidos:** CA-01, CA-02, CA-03, CA-04, CA-05
- **Arquivos permitidos:**
  - `frontend/src/constants/spatial/__tests__/dynamicSpatialNodes.spec.ts`
  - `frontend/src/services/__tests__/operationsSync.spec.ts`
- **Arquivos proibidos:** `backend/**`, `frontend/package.json`
- **O que fazer:**
  1. Criar `frontend/src/constants/spatial/__tests__/dynamicSpatialNodes.spec.ts` (`<= 200` linhas físicas) testando:
     - Múltiplas salas dinâmicas no mesmo bloco (`714`, `715`, `716` no `Bloco 7`; `212` no `Bloco 2`; `106` no `Bloco 1`; `308` no `Bloco 3`) com distância `>= 38`px entre centros locais e `routeWaypoints` válidos desde `[1465, 1170]`;
     - Sala em bloco inédito fora de `CAMPUS_BLOCKS_CONFIG` (ex.: `Bloco 8`, Sala `801`) validando alinhamento `toWorldCoords(...blockOrigin, ...localCenter)` == `(targetX, targetY)`, `blockFilterKey: 'Bloco 8'` e rota válida;
     - Apresentação de sala dinâmica ocupada, impedida e com `capacity: null` (fallback `40 lugares`).
  2. Criar `frontend/src/services/__tests__/operationsSync.spec.ts` (`<= 200` linhas físicas) alinhado explicitamente ao ambiente `Vitest` (`environment: 'node'`, sem `jsdom` nem `@testing-library/react`, conforme `AGENTS.md` Regra 4):
     - Testar a integração pura entre `utils/timezone.ts` (`getSaoPauloDayOfWeek`, `extractSaoPauloParts`, `resolveSimulatorFieldsSP`) e `services/api.ts` (com `vi.spyOn(apiClient, ...)` e `afterEach(() => vi.restoreAllMocks())`) nos cenários de `America/Sao_Paulo` (Terça `21:15 -03:00` / `00:15Z` -> `dayOfWeek: 2`, Quarta `19:30 -03:00` -> `3`, Domingo `14:00 -03:00` -> `0`, e `undefined`), validando envio de `dayOfWeek`, `?at=` e `referenceAt` em `fetchSchedulesAgenda`, `fetchActiveOperations`, `registerOperationalChange`, `releaseImpedimentRequest` e `revokeOperationRequest`;
     - Validar consistência estrutural de `CAMPUS_BLOCKS_CONFIG` (`mapConfig.ts`) vs `CAMPUS_BLOCK_ANCHORS` (`blockAnchors.ts`: `blockCode` e `blockFilterKey`). *(A integração visual nos componentes React `OperationsAdminPage.tsx`, `MapPage.tsx`, `MapFloatingHeader.tsx` e `App.tsx` permanece validada por `tsc --noEmit`, `vite build` e roteiro manual em browser para `CA-01`–`CA-03`.)*
  3. Executar `cd frontend; npx tsc --noEmit; npm test; npm run build` e auditar via PowerShell `(Get-Content ...).Count` confirmando que todos os arquivos novos e não-legados modificados permanecem estritamente `<= 200` linhas físicas.
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; npm test; npm run build`
- **Mensagem de Commit sugerida:** `test(frontend): adiciona suites regressivas para bugs 4.1, 4.2 e 4.3 da Spec 007`
