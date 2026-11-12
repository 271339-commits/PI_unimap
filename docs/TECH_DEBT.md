# Auditoria de Dívida Técnica (`TECH_DEBT.md`)

> **Escopo deste Documento:** Levantamento técnico sobre a base de código atual do **UNIFIO Occupancy System**, estruturado em quatro frentes:
> 1. **Arquivos grandes demais (`> 250 linhas`)** ou que misturam regra de negócio com interface/infraestrutura;
> 2. **Pontos frágeis de responsividade** (*mobile vs. desktop*) no mapa e no layout;
> 3. **Dados *hardcoded* (fixos no código)** que precisarão vir de uma API/Banco de dados real da faculdade;
> 4. **Onde o código pode estar quebrando** (bugs latentes, falhas lógicas de domínio e riscos em *runtime*).

---

## 1. Arquivos Acima de 250 Linhas e Mistura de Responsabilidades

> **Nota sobre refatorações concluídas (Débitos Eliminados):**
> - ✅ **`CampusMap2D.tsx` (de 2.396 para 197 linhas) e `MapPage.tsx` (de 1.270 para 188 linhas):** Desmembrados em subcomponentes e hooks modulares dentro de `frontend/src/components/map/`, respeitando o limite de 200 linhas.
> - ✅ **Débito #1 Eliminado — `frontend/src/pages/HistoryAndCrudPage.tsx` (de 954 para 167 linhas):** Modularizado em `frontend/src/components/history-crud/` (`useHistoryAndCrud.ts` com 190 linhas, `EnvironmentsCrudTab.tsx` com 184 linhas, `AcademicCatalogForms.tsx` com 171 linhas, `OfficialScheduleAllocationForm.tsx` com 148 linhas, `AuditTimelineTab.tsx` com 129 linhas, `historyCrudConstants.ts` com 77 linhas e `AcademicCrudTab.tsx` com 46 linhas).
> - ✅ **Débito #2 Eliminado — `frontend/src/constants/spatialDefinitions.ts` (de 815 para 10 linhas):** Desmembrado em `frontend/src/constants/spatial/`, isolando estritamente:
>   - **Tipagens e Geometria 2D (`spatialTypes.ts`, 66 linhas):** Contratos `SpatialLandmarkInfo`, `RawSpatialRoomDef` e cálculo trigonométrico `toWorldCoords`.
>   - **Catálogo Geoespacial Estático por Setor (`< 200 linhas` cada):** `centralBlocksRooms.ts` (172 linhas), `campusContextRooms.ts` (167 linhas), `block7Rooms.ts` (148 linhas) e agregador `rawSpatialCatalog.ts` (10 linhas).
>   - **Adaptador de Domínio e Formatação de UI (`buildSpatialNodes.ts`, 153 linhas):** Funções `resolveLiveRoomPresentation`, `buildLiveSpatialLandmark`, `buildFallbackSpatialLandmark` e `buildSpatialNodes`.

A tabela abaixo lista os **13 arquivos de código** remanescentes no repositório que ainda ultrapassam **250 linhas**, ordenados por tamanho total:

| # | Arquivo | Linhas (Total / Úteis) | Camada | Severidade | Diagnóstico Resumido |
| :- | :--- | :--- | :--- | :---: | :--- |
| 1 | `backend/src/services/OccupancyEngineService.ts` | **709** (629) | Backend (Service) | 🔴 Alta | Acumula máquina de estados de ocupação (6 níveis), filtro textual em memória, cálculo de próxima aula, validador de alocação e cores hexadecimais/frases de UI. |
| 2 | `backend/prisma/seed.ts` | **671** (624) | Backend (Data) | 🟡 Média-Baixa | Script monolítico procedural com toda a carga institucional, grade horária de 9 termos e cenário operacional ativo. |
| 3 | `frontend/src/pages/OperationsAdminPage.tsx` | **640** (601) | Frontend (Page) | 🔴 Alta | Mistura formulário de 6 etapas, listagem/liberação de impedimentos, revogação de transferências e heurísticas de seleção de sala. |
| 4 | `backend/src/services/OperationService.ts` | **508** (452) | Backend (Service) | 🟠 Média-Alta | Acopla resolução de escopo de horários, transação Prisma direta (furando repositórios), formatação de texto de log e disparo WebSocket. |
| 5 | `frontend/src/constants/mapConfig.ts` | **414** (394) | Frontend (Constants) | 🟡 Média | Agrupa configurações de câmera, chips de filtro, presets de simulação e vetores geométricos SVG de todos os blocos e vias do campus. |
| 6 | `frontend/src/pages/AgendaPage.tsx` | **382** (359) | Frontend (Page) | 🟠 Média | Combina barra de filtros, banners de alerta operacional, agrupamento por slot (`groupedBySlot`) e cards de aula em um único componente. |
| 7 | `backend/src/services/CrudService.ts` | **362** (324) | Backend (Service) | 🟠 Média | Serviço "faz-tudo" para 8 entidades diferentes, acessando `prisma.*` diretamente sem passar pela camada `repositories/`. |
| 8 | `frontend/src/context/AuthContext.tsx` | **349** (324) | Frontend (Context/UI) | 🟠 Média | Acopla provedor global de autenticação/sessão com 195 linhas de marcação JSX do modal `<dialog>` de login e botões de preenchimento rápido. |
| 9 | `frontend/src/components/map/useMapPanZoom.ts` | **342** (312) | Frontend (Hook) | 🟡 Média-Baixa | Concentra toda a matemática imperativa de matriz 2D, *pan*, *zoom*, *pinch-to-zoom* e efeitos de filtro de blocos. |
| 10 | `frontend/src/types/api.ts` | **338** (317) | Frontend (Types) | 🟢 Baixa | Duplicação manual das interfaces de `backend/src/types/occupancy.types.ts` (ausência de pacote compartilhado no monorepo). |
| 11 | `backend/src/services/ScheduleService.ts` | **337** (306) | Backend (Service) | 🟡 Média-Baixa | Mistura montagem de *Read Model* de agenda (com textos de alerta de UI) e operações de escrita (`createSchedule`, `deactivateSchedule`). |
| 12 | `frontend/src/App.tsx` | **295** (270) | Frontend (Root) | 🟠 Média | Mistura regra de simulação automática de turno (`getDefaultInitialTimestamp`), ciclo de vida do Socket.IO e shell do modal de *overlays*. |
| 13 | `frontend/src/services/api.ts` | **263** (236) | Frontend (Service) | 🟡 Baixa | Centraliza configuração do Axios, persistência de JWT no `localStorage`, parser de erros e todas as 18 chamadas REST em um único arquivo. |

---

### 1.1. Detalhamento da Mistura entre Regra de Negócio e Interface

1. **Regras de Negócio e Formatação de Domínio no Frontend (`constants/spatial/buildSpatialNodes.ts`, `useMapSearchAndGuide.ts`, `App.tsx`):**
   - **Construção de Textos de Domínio em `buildSpatialNodes` (`frontend/src/constants/spatial/buildSpatialNodes.ts`, linhas 15–62):** Embora agora desacoplada do catálogo geoespacial estático via `resolveLiveRoomPresentation`, ainda decide no cliente como priorizar e formatar aulas transferidas, bloqueios e próximas aulas (`"Transferida p/ Sala..."`, `"Livre agora • Próx: ..."`).
   - **Cálculo da Aula do Aluno no Cliente (`useMapSearchAndGuide.ts`, linhas 116–159):** O objeto `studentSmartGuide` varre `allEvaluatedEnvironments` no navegador tentando adivinhar qual é a aula atual ou próxima da turma `studentClassGroup`. Isso deveria vir pronto de um endpoint dedicado do backend (ex: `GET /api/v1/students/my-current-lesson?classGroup=...`).
   - **Duplicação da Busca Textual (`useMapSearchAndGuide.ts`, linhas 68–105):** O filtro `searchDropdownResults` reimplementa no frontend exatamente a mesma regra de busca textual já existente em `OccupancyEngineService.evaluateAllEnvironments` (`backend/src/services/OccupancyEngineService.ts`, linhas 46–80).
   - **Simulador Forçado no Cliente (`App.tsx`, linhas 19–42):** A função `getDefaultInitialTimestamp()` verifica se o relógio atual está fora da janela `19:15–22:50` e, caso positivo, força silenciosamente o estado `simulatedAt` para `YYYY-MM-DDT19:30:00-03:00`, mascarando o estado real das salas durante o dia.

2. **Quebra da Arquitetura em Camadas no Backend (`Services` vs. `Repositories` vs. `UI`):**
   - `CrudService.ts`, `OperationService.ts` e `ScheduleService.ts` importam `prisma` diretamente de `../config/prisma` e executam queries e transações complexas (`prisma.impediment.findMany`, `prisma.operationalChange.create`, etc.) ignorando a camada `repositories/`.
   - O `OccupancyEngineService.ts` retorna cores hexadecimais de interface (`#22c55e`, `#3b82f6`, `#eab308`, `#6b7280`, `#ef4444`) e frases formatadas para a UI (`formattedNotice`), acoplando o motor de domínio ao tema visual do frontend.

---

## 2. Pontos Frágeis de Responsividade (Mobile vs. Desktop)

A interface principal (`MapPage.tsx` + subcomponentes em `src/components/map/`) utiliza múltiplos painéis `fixed` sobrepostos ao canvas em tela cheia. Em telas pequenas (`< 768px`) e dispositivos *touch*, existem **7 pontos críticos de fragilidade**:

### 2.1. Uso de `100vh` (`h-screen`) em vez de `100dvh` (`MapPage.tsx` e `App.tsx`)
- Em `MapPage.tsx` (linha 99) e `App.tsx` (linha 114), o container raiz utiliza `w-screen h-screen overflow-hidden` (`100vh`).
- **Impacto Mobile:** Nos navegadores mobile (Safari iOS e Chrome Android), `100vh` inclui a altura atrás da barra de endereços/navegação retrátil do sistema. Como resultado, os elementos ancorados na base (`#room-card` em `bottom-4` e o toast de tempo real em `bottom-4`) sofrem corte parcial ou ficam ocultos sob a barra do navegador até que o usuário tente rolar a página (o que é bloqueado por `overflow-hidden`). Deve-se utilizar `h-[100dvh]`.

### 2.2. Colisão e Sobreposição de Painéis Flutuantes em Telas Mobile (`MapPage.tsx`)
Não há orquestração de *layout* (como *Bottom Sheet* unificado ou exclusão mútua) entre os elementos `fixed` no mobile:
- **Barra Superior (`MapFloatingHeader.tsx`, linha 77):** `fixed top-3.5 inset-x-0 z-40` (~110px de altura).
- **Card Inteligente do Aluno (`MapStudentGuideCard.tsx`, linha 30):** `fixed top-28 right-4 z-30 w-80 max-w-[calc(100vw-2rem)]` (~200px de altura quando aberto).
- **Card de Detalhes da Sala (`MapRoomDetailsCard.tsx`, linha 39):** `fixed bottom-4 left-4 w-[calc(100%-2rem)] md:w-96 z-40` com `max-h-[78vh]`.
- **Impacto Mobile:** Em um smartphone (ex: `375x667` ou `390x844`), quando o usuário seleciona uma sala:
  1. O `#room-card` sobe ocupando até `78vh` e **passa por cima** do `MapStudentGuideCard` (`z-30`) e dos botões de zoom (`MapZoomControls.tsx`, `z-30` em `bottom-24 right-4`), tornando os controles de zoom inacessíveis e obstruindo quase 100% do mapa.
  2. O toast de atualização em tempo real (`App.tsx`, linha 120, `fixed bottom-4 z-50`) renderiza exatamente em cima dos botões de ação ("Como Chegar") do `#room-card`.

### 2.3. Tooltip de Hover "Preso" em Dispositivos Touch (`CampusMap2D.tsx` + `MapRoomNode.tsx`)
- Em `MapRoomNode.tsx` (linhas 38–39), cada bolinha de sala usa `onMouseEnter={() => onMouseEnter(node.code)}` e `onMouseLeave`.
- **Impacto Mobile:** Em navegadores mobile, tocar em uma bolinha dispara o evento sintético `mouseenter` seguido de `click`, mas **não dispara `mouseleave`**. Como resultado, o `MapHoverTooltip` (`role="tooltip"`, `z-50`, `w-72`) fica **preso na tela simultaneamente com o `#room-card` (`z-40`)**, poluindo a visão até que o usuário toque/arraste o mapa (`onTouchStart` limpa `setHoveredInfo(null)`).
- Além disso, a coordenada `screenX / screenY` do tooltip é calculada no instante do `onMouseEnter` (`CampusMap2D.tsx`, linha 111), antes da animação de `focusNode(code)` (`0.55s`) mover o mapa — fazendo o tooltip apontar para uma coordenada antiga onde a bolinha não está mais.

### 2.4. Reset Indevido da Câmera ao Abrir o Teclado Virtual no Celular (`useMapPanZoom.ts`)
- Nas linhas 157–162 de `useMapPanZoom.ts`:
  ```ts
  const handleResize = () => recenterCampus();
  window.addEventListener('resize', handleResize);
  ```
- **Impacto Mobile:** Nos navegadores Android/iOS, focar no `<input type="search">` da barra superior abre o teclado virtual do sistema operacional, o que reduz `window.innerHeight` e dispara o evento `resize`. Isso executa `recenterCampus()` imediatamente, **perdendo o zoom e a posição onde o usuário estava navegando no mapa**.

### 2.5. Legenda de Cores Oculta em Smartphones e Tablets (`MapStatusLegend.tsx`)
- Na linha 6 de `MapStatusLegend.tsx`, a legenda de status (`Em Aula / Ocupado`, `Disponível / Livre`, `Impedido / Transferido`, `Inutilizável`) possui a classe `hidden lg:flex`.
- **Impacto Mobile/Tablet:** Em qualquer tela menor que `1024px` (todos os celulares e tablets em modo retrato), o usuário não possui nenhuma legenda explicando o significado das cores das bolinhas no mapa.

### 2.6. Alvos de Toque Compactos e Navegação Oculta nos Modais (`MapFloatingHeader.tsx` e `App.tsx`)
- Na barra superior (`MapFloatingHeader.tsx` + `MapHeaderQuickActions.tsx`), o input de busca divide espaço na mesma linha com 5 botões (`Simulador`, `Agenda`, `Operações`, `Histórico`, `Entrar/Sair`). Em telas `< 640px`, os rótulos somem (`hidden sm:inline`), restando apenas ícones compactos (`px-2.5 py-2.5`, ~36px, abaixo do mínimo recomendado de `44x44px`), e o botão `📍 UNIFIO` de recentralização desaparece (`hidden sm:flex`).
- No cabeçalho dos modais (`App.tsx`, linha 214), a barra rápida para alternar entre `Agenda`, `Operações` e `Histórico & CRUD` usa `hidden md:flex`. No celular, o usuário é obrigado a fechar o modal atual, voltar ao mapa e clicar em outro ícone do topo.

### 2.7. Enquadramento de Rotas com Escala Fixa (`useMapPanZoom.ts`)
- Na função `traceRouteToNode` (`useMapPanZoom.ts`, linhas 124–142), a câmera aplica uma escala estática (`scale = screenW < 768 ? 0.5 : 0.72`) centralizada na média simples entre a Portaria (`1465, 1170`) e a sala de destino.
- **Impacto Mobile:** Em telas estreitas na vertical (ex: `360px` de largura), rotas longas no eixo horizontal/diagonal (como Portaria `[1465, 1170]` até o Bloco 6 `[465, 1245]` ou LASP `[830, 265]`) ultrapassam a largura da tela em `scale = 0.5`, cortando o início ou o fim do trajeto animado.

---

## 3. Dados "Hardcoded" que Precisarão Vir de uma API / Banco de Dados Real

Para que o sistema opere como uma plataforma institucional da UNIFIO integrada ao banco de dados e ao ERP acadêmico da faculdade, os seguintes dados fixos no código precisam ser dinamizados:

### 3.1. Geometria do Mapa, Coordenadas de Salas e Ambientes Não-Acadêmicos
- **Onde está fixo:** `frontend/src/constants/spatial/` (`centralBlocksRooms.ts`, `campusContextRooms.ts`, `block7Rooms.ts` agregados em `RAW_SPATIAL_DEFINITIONS`) e `frontend/src/constants/mapConfig.ts` (`CAMPUS_BLOCKS_CONFIG`, linhas 178–401).
- **O problema:**
  1. Embora a tabela `environments` no PostgreSQL (`backend/prisma/schema.prisma`, linha 88) possua a coluna `mapPosition Json?`, **o frontend ignora completamente `env.mapPosition`**.
  2. **11 pontos do campus** (`b1-sec`, `b3-anfiteatro`, `b3-apoio`, `b4-biblio`, `b4-402`, `b5-lab`, `b5-502`, `giovanelli`, `b6-odonto`, `b6-602`, `lasp`) estão chumbados no catálogo estático (`centralBlocksRooms.ts` e `campusContextRooms.ts`) com `isAcademicBackendRoom: false`, status fixo (`OCCUPIED` ou `FREE`), horários e docentes fictícios no código TypeScript, sem registro no banco de dados.
- **Como deve funcionar:** Os blocos (`Block`) e ambientes (`Environment.mapPosition`) devem persistir suas coordenadas SVG (`originX`, `originY`, `rotationDeg`, `localX`, `localY`, `walkTime`, `routeWaypoints`) no banco de dados e entregá-las via API.

### 3.2. Lista de Turmas (`OFFICIAL_CLASS_GROUPS`) e Credenciais de Demonstração no Login
- **Onde está fixo:** `frontend/src/context/AuthContext.tsx` (linhas 21–31, 53–60, 189–236, 262) e consumido em `frontend/src/components/map/MapFilterBar.tsx` (linha 3).
- **O problema:**
  1. A constante `OFFICIAL_CLASS_GROUPS` lista manualmente 9 turmas (`'2º Termo A'` a `'8º Termo'`). Tanto o seletor de turma do cabeçalho quanto o modal de login consomem essa constante estática em vez de consultar `GET /api/v1/academic/catalog` (`catalog.classGroups`).
  2. O `AuthContext` inicializa os *inputs* de login preenchidos com `aluno.es@unifio.edu.br` e a senha em texto plano `Unifio@2026`, além de exibir 3 botões de preenchimento rápido de credenciais e condicionar a exibição do seletor de turma no modal ao literal `email === 'aluno.es@unifio.edu.br'`.

### 3.3. Turnos Letivos, Horários de Transição e Janelas de Calendário Acadêmico
- **Onde está fixo:**
  - `backend/src/websocket/shiftScheduler.ts` (linhas 13–33): `SHIFT_TRANSITION_TIMES` possui apenas 4 horários noturnos fixos (`19:15`, `20:55`, `21:10`, `22:50`).
  - `frontend/src/components/history-crud/historyCrudConstants.ts` (linhas 62–76) e `OfficialScheduleAllocationForm.tsx`: O formulário de alocação de aulas (`Schedule`) restringe o `<select>` de horários apenas a `'19:15-20:55'` e `'21:10-22:50'` e os dias de Segunda a Sexta (`1..5`).
  - `frontend/src/constants/mapConfig.ts` (linhas 26–51): Os chips de blocos (`FILTER_CHIPS` de `Bloco 1` a `Bloco 7`) e os botões de *preset* do simulador (`SIMULATION_PRESETS`: `19:30`, `21:00`, `21:30`, `23:00`) estão fixos no código.
  - `backend/src/services/ScheduleService.ts` (linhas 231–236): As datas de vigência padrão da grade oficial estão chumbadas no ano de 2026 (`2026-01-01` a `2026-12-31`).

### 3.4. Valores Padrão e Fallbacks em Operações Administrativas e Configuração
- **Onde está fixo:**
  - `frontend/src/pages/OperationsAdminPage.tsx`: Inicializa o campo `reason` com `'Manutenção no projetor'` (linha 51) e prioriza as salas `'208'`, `'709'` e `'210'` nos `useEffect` de inicialização (linhas 88–90 e 113).
  - `backend/src/services/OperationService.ts` (linhas 40–43): Quando `startsAt` e `endsAt` não são enviados pelo frontend, assume uma validade arbitrária de **7 dias corridos** (`now + 7 * 24 * 60 * 60 * 1000`).
  - `backend/src/config/env.ts` (linhas 7–12): Contém *fallbacks* de credenciais de banco (`unifio_secret_2026`) e segredo JWT (`unifio_occupancy_jwt_super_secret_key_2026`) diretamente no código-fonte.

### 3.5. Carga Institucional Estática (`backend/prisma/seed.ts`) vs. Integração ERP UNIFIO
- **Onde está fixo:** `backend/prisma/seed.ts` (linhas 73–594).
- **O problema:** Os 4 blocos acadêmicos, 7 andares, 12 ambientes, 1 curso, 9 turmas, 17 professores, 22 disciplinas e ~70 alocações de horário de Engenharia de Software foram transcritos manualmente para o arquivo `seed.ts`, devendo futuramente ser sincronizados com o ERP Acadêmico da UNIFIO.

---

## 4. Onde o Código Pode Estar Quebrando (Bugs Latentes e Riscos em Runtime)

Abaixo estão mapeados os pontos exatos onde a lógica atual apresenta quebras funcionais, inconsistências de estado ou falhas em *runtime*:

### 4.1. Quebra na Seleção e Transferência de Aulas Fora de Segunda-Feira (`OperationsAdminPage.tsx` + `OperationService.ts`)
- **Localização:** `frontend/src/pages/OperationsAdminPage.tsx` (linhas 62–65) e `backend/src/services/OperationService.ts` (linhas 57–74).
- **Causa:** No passo `"2. Programação Afetada na Sala de Origem"`, o frontend busca as aulas da sala com `fetchSchedulesAgenda({ dayOfWeek: 1, at: simulatedAt })` — fixando `dayOfWeek: 1` (Segunda-feira).
- **Como quebra:**
  1. Se a coordenação abrir a tela na Terça, Quarta, Quinta ou Sexta-feira e escolher uma aula específica no `<select>`, estará enviando um `scheduleId` de **Segunda-feira**. A aula real do dia atual naquela sala **não será transferida**, continuando como `OCCUPIED` ou sem alerta de transferência para os alunos de hoje.
  2. Se a coordenação deixar selecionada a opção padrão (`"Todas as aulas programadas desta sala no turno"` -> `scheduleId: undefined`) e naquele dia/horário do servidor (`now`) a sala de origem não tiver aulas (ex: cadastrando no fim de semana), o fallback em `OperationService.ts` (linhas 68–72) busca **todas as aulas daquela sala em todos os dias da semana** (`Segunda a Sexta`) e tenta transferir todas de uma só vez para a mesma sala de destino. Caso a sala de destino esteja ocupada em qualquer horário de qualquer outro dia da semana, a operação inteira **quebra com erro `409 Conflict (DESTINATION_CONFLICT)`**.

### 4.2. Descompasso entre o Simulador Temporal (`simulatedAt`) e o Relógio Real do Backend (`new Date()`)
- **Localização:** `frontend/src/App.tsx` (linhas 19–42), `frontend/src/pages/OperationsAdminPage.tsx` (linhas 154–166) e `backend/src/services/OperationService.ts` (linhas 39–43, 321, 453).
- **Causa:** O frontend inicia automaticamente em modo simulado (`YYYY-MM-DDT19:30:00-03:00` quando acessado durante o dia) e permite simular qualquer data/hora, mas as mutações administrativas (`registerOperationalChange`, `releaseImpediment`, `listActiveOperationsAndImpediments`) **não recebem o timestamp simulado** e usam `new Date()` (relógio real do servidor).
- **Como quebra:**
  1. **Liberação de Impedimento parece não funcionar no modo simulado:** Quando o Admin clica em `"Liberar e Reverter Aula"` às `14:00` (ou às `23:30`) enquanto o mapa simula `19:30` de hoje (ou uma data passada), `releaseImpediment` grava `releasedAt = new Date()`. Se o horário real `releasedAt` for posterior ao `simulatedAt` avaliado no mapa (ex: liberou às `23:30` mas o simulador está em `19:30` do mesmo dia), a checagem `if (imp.releasedAt !== null && imp.releasedAt <= timestamp)` em `OccupancyEngineService.ts` (linha 293) avalia `23:30 <= 19:30` como `false` — **fazendo a sala continuar vermelha/amarela (`UNUSABLE`/`BLOCKED`) no mapa mesmo após a mensagem `"Ambiente liberado com sucesso!"`**.
  2. **Operações criadas durante simulação de outra data não aparecem:** Se o usuário simular uma data fora da janela `[now - 1min, now + 7 dias]` e registrar uma transferência, ela é gravada com `startsAt = now`, não surtindo efeito na data simulada na tela.

### 4.3. Salas Cadastradas via CRUD Quebram o Foco no Mapa e Não São Renderizadas (`EnvironmentsCrudTab.tsx` -> `buildSpatialNodes.ts`)
- **Localização:** `frontend/src/constants/spatial/buildSpatialNodes.ts` (linhas 131–152), `frontend/src/constants/mapConfig.ts` (linhas 178–401) e `frontend/src/pages/AgendaPage.tsx` (linha 363).
- **Causa:** `buildSpatialNodes(environments)` itera exclusivamente sobre `RAW_SPATIAL_DEFINITIONS` (as 23 salas fixas), e `MapBlocksLayer.tsx` renderiza apenas os códigos listados em `CAMPUS_BLOCKS_CONFIG[].roomCodes`.
- **Como quebra:**
  1. Quando o Admin cria uma nova sala pelo formulário `"Cadastrar Novo Ambiente"` (ex: Sala `714`), ela é persistida no PostgreSQL e passa a aparecer nos `<select>` de `OperationsAdminPage` e `HistoryAndCrudPage`, **mas jamais aparece no Mapa 2D**.
  2. Se uma aula for alocada ou transferida para a Sala `714`, clicar em `"Localizar Sala 714 no Mapa"` na `AgendaPage` ou `"Focar Sala 714"` no `MapStudentGuideCard` chama `focusNode('714')` e `setSelectedRoomCode('714')`. Como `nodeByCode.get('714')` retorna `undefined`, **a câmera não se move e o card de detalhes `#room-card` não abre (`selectedNode` fica `null`)**.

### 4.4. Bloqueio Temporário de Hoje Impede Cadastro de Grade Semestral em Qualquer Dia da Semana (`ScheduleService.ts` + `OccupancyEngineService.ts`)
- **Localização:** `backend/src/services/ScheduleService.ts` (linhas 231–245) e `backend/src/services/OccupancyEngineService.ts` (linhas 627–643).
- **Causa:** Ao cadastrar uma aula oficial na grade (`createSchedule`), `ScheduleService` define `validFrom = 2026-01-01` e `validUntil = 2026-12-31` e chama `validateEnvironmentAvailabilityForAllocation`. Na linha 630 de `OccupancyEngineService.ts`, o validador verifica se existe **qualquer `Impediment` não liberado cuja janela `[startsAt, endsAt]` se sobreponha a `[2026-01-01, 2026-12-31]`**.
- **Como quebra:** Se a Sala `208` estiver com um bloqueio temporário de manutenção hoje (ex: `"Manutenção no projetor"` por 7 dias), o administrador fica **impedido de cadastrar qualquer horário oficial (`Schedule`) na Sala `208` para o semestre inteiro**, recebendo erro `409 Conflict ("A sala 208 está IMPEDIDA no período informado")`.

### 4.5. Inativação de Bloco (`Block.isActive = false`) Ignorada pelo Motor de Ocupação (`OccupancyEngineService.ts`)
- **Localização:** `backend/src/services/CrudService.ts` (linhas 53–75), `backend/src/repositories/environment.repository.ts` (linhas 94–112) e `backend/src/services/OccupancyEngineService.ts` (linha 156).
- **Causa:** Embora exista `Block.isActive` no banco e o método `CrudService.toggleBlockActive`, o repositório de ambientes não verifica `floor.block.isActive` e o Nível 1 de precedência do motor checa apenas `if (!env.isActive)`. Além disso, `toggleBlockActive` sequer foi conectado a uma rota em `backend/src/routes/index.ts`.
- **Como quebra:** Caso um bloco seja inativado no banco, todas as salas daquele bloco continuam sendo avaliadas como `FREE` ou `OCCUPIED` e aceitando transferências normalmente.

### 4.6. Tratamento Incompleto de Erros do Prisma Causando `500 Internal Server Error` (`error.middleware.ts`)
- **Localização:** `backend/src/middlewares/error.middleware.ts` (linhas 34–57).
- **Causa:** O *middleware* de erro captura apenas `err.code === 'P2002'` (violação de chave única).
- **Como quebra:** Qualquer operação com ID inexistente em `update` (`P2025` — ex: `toggleEnvironmentActive` com ID inválido) ou violação de chave estrangeira (`P2003` — ex: `floorId`, `lessonId` ou `courseId` inválido) não é convertida para `404 Not Found` ou `400 Bad Request`: ela cai no bloco genérico `500 INTERNAL_SERVER_ERROR` e expõe a *stack message* crua do Prisma na resposta JSON da API.
