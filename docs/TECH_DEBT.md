# Auditoria de Dívida Técnica (`TECH_DEBT.md`)

> **Escopo deste Documento:** Mapeamento técnico e auditoria crítica verificada sobre o estado atual do repositório do **UNIFIO Occupancy System** (atualizada pós-Spec 001, Spec 002, Spec 003, Spec 004 e Spec 005), dividido em cinco seções principais:
> 1. **Arquivos excessivamente longos (`> 200 linhas`, conforme `AGENTS.md`)** ou com mistura de regras de negócio com apresentação/infraestrutura;
> 2. **Pontos de vulnerabilidade na responsividade** (*mobile vs. desktop*) no mapa, controles e painéis flutuantes;
> 3. **Dados *hardcoded* (estáticos no código)** que devem ser migrados para a API e o banco de dados oficial da UNIFIO;
> 4. **Locais onde o código pode falhar ou quebrar** (inconsistências de estado, fuso horário, erros não tratados e falhas lógicas);
> 5. **Fila Ordenada de Execução (`#01` a `#19`) e Roadmap de Specs (`Spec 006` a `Spec 011`)**.

---

## 1. Arquivos Acima de 200 Linhas e Mistura de Responsabilidades

> **Regra de Ouro do Repositório (`AGENTS.md`):** *"Nenhum arquivo de componente ou view deve ultrapassar 200 linhas. Se crescer além disso, extraia subcomponentes."*

### Itens Resolvidos Recentemente
- **✅ RESOLVIDO (Spec 004) — `backend/prisma/seed.ts`:** Reduzido de **671 linhas físicas (624 não-vazias)** para **20 linhas físicas (17 não-vazias)**, atuando como *entrypoint* enxuto para 6 submódulos declarativos e motor de execução (`<= 198` linhas físicas) em `backend/prisma/seed/`:
  - `seedRunner.ts`: `198` físicas / `174` não-vazias
  - `schedulesCatalog.ts`: `161` físicas / `157` não-vazias
  - `types.ts`: `132` físicas / `118` não-vazias
  - `infrastructureCatalog.ts`: `121` físicas / `116` não-vazias
  - `academicCatalog.ts`: `80` físicas / `76` não-vazias
  - `index.ts`: `5` físicas / `5` não-vazias
- **✅ RESOLVIDO (Spec 002) — `backend/src/services/OccupancyEngineService.ts`:** Reduzido de **709 linhas físicas (629 não-vazias)** para **85 linhas físicas (77 não-vazias)**, atuando como *Facade* para 6 submódulos coesos e abaixo do limite de 200 linhas em `backend/src/services/occupancy/`:
  - `occupancyChangeResolvers.ts`: `197` físicas / `179` não-vazias
  - `occupancyPrecedenceEvaluator.ts`: `147` físicas / `134` não-vazias
  - `occupancyAllocationValidator.ts`: `113` físicas / `100` não-vazias
  - `occupancySearchFilter.ts`: `97` físicas / `83` não-vazias
  - `occupancyPresentation.ts`: `50` físicas / `46` não-vazias
  - `index.ts`: `27` físicas / `23` não-vazias

### Arquivos Ativos Acima de 200 Linhas (Auditoria Completa `.ts` / `.tsx`)
A tabela a seguir consolida os **11 arquivos de código ativos** que atualmente excedem o teto de **200 linhas** no repositório (`backend/src`, `backend/prisma` e `frontend/src`):

| # | Arquivo | Linhas Físicas | Linhas Não-Vazias | Camada | Tipo | Severidade | Diagnóstico Arquitetural |
| :- | :--- | :---: | :---: | :--- | :--- | :---: | :--- |
| 1 | `frontend/src/pages/OperationsAdminPage.tsx` | **640** | **601** | Frontend | View/Page | 🔴 Alta | **Violação crítica da Regra de 200 Linhas.** Monólito misturando formulário com wizard de 6 etapas, chamadas diretas à API, liberação de bloqueios e regras de priorização de salas. |
| 2 | `backend/src/services/OperationService.ts` | **508** | **452** | Backend | Service | 🟠 Média-Alta | Acopla resolução de escopo de horários, transação direta com Prisma (ignorando a camada `repositories/`), montagem de descrições de log e disparo WebSocket. |
| 3 | `frontend/src/constants/mapConfig.ts` | **414** | **394** | Frontend | Constantes | 🟡 Média | Concentra parâmetros de câmera, chips de filtro, presets temporais e caminhos/vetores SVG brutos do terreno e dos blocos. |
| 4 | `frontend/src/pages/AgendaPage.tsx` | **382** | **359** | Frontend | View/Page | 🟠 Média | **Violação da Regra de 200 Linhas.** Agrupa em um único arquivo: barra de filtros, avisos operacionais, agrupamento por horário (`groupedBySlot`) e cards de aula. |
| 5 | `backend/src/services/CrudService.ts` | **362** | **324** | Backend | Service | 🟠 Média | Serviço genérico para múltiplas entidades distintas, injetando `prisma` diretamente e contornando a camada de repositórios. |
| 6 | `frontend/src/context/AuthContext.tsx` | **349** | **324** | Frontend | Context/UI | 🟠 Média | **Violação da Regra de 200 Linhas.** Mistura o estado global de autenticação com JSX do elemento modal `<dialog>`, credenciais de teste e seleção de turmas. |
| 7 | `frontend/src/components/map/useMapPanZoom.ts` | **342** | **312** | Frontend | Hook | 🟡 Média | Centraliza a matemática de matrizes 2D, pan, zoom, pinch touch, timers de transição e manipulações imperativas no SVG. |
| 8 | `frontend/src/types/api.ts` | **338** | **317** | Frontend | Types | 🟢 Baixa | Duplicação manual de DTOs do backend (ausência de pacote de contratos compartilhado ou modularização por domínio). |
| 9 | `backend/src/services/ScheduleService.ts` | **337** | **306** | Backend | Service | 🟡 Média | Combina a montagem do Read Model da agenda acadêmica (com formatação de banners de UI) e a escrita/desativação de horários acessando `prisma` diretamente. |
| 10 | `frontend/src/App.tsx` | **295** | **270** | Frontend | Root | 🟠 Média | **Violação da Regra de 200 Linhas.** Agrupa a lógica de fallback do simulador temporal, o ciclo de vida do cliente Socket.IO e a casca dos modais de overlay. |
| 11 | `frontend/src/services/api.ts` | **263** | **236** | Frontend | Service/HTTP | 🟢 Baixa | Concentra cliente Axios, interceptores de token e funções de todos os domínios (`auth`, `occupancy`, `agenda`, `operations`, `audit`, `crud`). |

---

### 1.1. Detalhamento do Acoplamento entre Regra de Negócio e Apresentação

1. **Lógica de Negócio e Domínio Presentes no Frontend:**
   - **Formatação de Status e Avisos (`buildSpatialNodes.ts` e `MapRoomChangesAccordion.tsx`):** Embora a apresentação visual no backend já tenha sido isolada em `occupancyPresentation.ts` (Spec 002), `frontend/src/constants/spatial/buildSpatialNodes.ts` (linhas 83–84) e `frontend/src/components/map/MapRoomChangesAccordion.tsx` (linhas 49–50) ainda leem `statusLabel`, `hexColor` e `formattedNotice` marcados como `@deprecated` no DTO do servidor, e `buildSpatialNodes.ts` mantém apresentação textual/fallback local.
   - **Cálculo da Aula Atual do Estudante (`useMapSearchAndGuide.ts`):** O objeto `studentSmartGuide` itera no navegador sobre toda a lista de salas avaliadas para deduzir qual é a aula da turma selecionada (`HAPPENING_NOW` ou `UPCOMING_TODAY`), em vez de consumir um endpoint dedicado do backend.
   - **Duplicação da Busca Textual (`useMapSearchAndGuide.ts` vs. `occupancySearchFilter.ts`):** A busca textual no backend foi isolada em `backend/src/services/occupancy/occupancySearchFilter.ts` (Spec 002), mas continua duplicada em memória no cliente em `frontend/src/components/map/useMapSearchAndGuide.ts` (linhas 68–105).
   - **Forçamento de Horário Simulado (`App.tsx`):** A função `getDefaultInitialTimestamp()` (`frontend/src/App.tsx`, linhas 19–42) altera automaticamente o relógio para `19:30` caso o usuário acesse fora do horário noturno (`19:15`–`22:50`), mascarando a leitura real do estado das salas durante o dia.

2. **Acoplamento Inverso no Backend (Backend Conhecendo UI e Furo de Camadas):**
   - **Campos Visuais Legados no DTO (`occupancyPresentation.ts` e `occupancy.types.ts`):** Na Spec 002, cores hexadecimais (`#22c55e`, `#3b82f6`, `#eab308`, `#ef4444`, `#6b7280`) e frases `formattedNotice` foram extraídas de `OccupancyEngineService.ts` para `backend/src/services/occupancy/occupancyPresentation.ts` e marcadas como `@deprecated` em `backend/src/types/occupancy.types.ts` (linhas 70–71 e 113–118), mantidas temporariamente por retrocompatibilidade HTTP até a migração do frontend.
   - **Furo de Camadas Arquiteturais (`CrudService.ts`, `OperationService.ts`, `ScheduleService.ts`):** Acesso direto ao `prisma.*` sem transitar pela camada `repositories/`, dificultando a criação de testes unitários isolados com mocks de banco.

---

## 2. Pontos Frágeis de Responsividade (Mobile vs. Desktop)

A aplicação utiliza um layout de **mapa em tela cheia com elementos flutuantes ancorados (`fixed`)**. Em telas menores que `768px` e em dispositivos com suporte a toque, foram identificadas **7 fragilidades críticas**:

### 2.1. Uso de `100vh` (`h-screen`) em vez de `100dvh` (`MapPage.tsx` e `App.tsx`)
- **Localização:** `frontend/src/pages/MapPage.tsx` (linha 99) e `frontend/src/App.tsx` (linha 114: `className="relative w-screen h-screen overflow-hidden..."`).
- **Problema:** Em navegadores mobile (Chrome Android, Safari iOS), a unidade `100vh` inclui a área ocupada pelas barras de navegação e endereço retráteis do sistema operacional.
- **Impacto:** O card inferior `#room-card` (`bottom-4`) e o toast de notificação em tempo real (`bottom-4`) sofrem corte parcial ou ficam inacessíveis sob a barra do navegador.
- **Solução recomendada:** Substituir `h-screen` por `h-[100dvh]`.

### 2.2. Colisão e Oclusão de Elementos Flutuantes em Telas Mobile
- **Localização:** `frontend/src/components/map/MapFloatingHeader.tsx` (linha 77: `fixed top-3.5`), `frontend/src/components/map/MapStudentGuideCard.tsx` (linha 30: `fixed top-28 right-4`), `frontend/src/components/map/MapRoomDetailsCard.tsx` (linhas 39 e 46: `fixed bottom-4... max-h-[78vh]`) e `frontend/src/components/map/MapZoomControls.tsx` (linha 15: `fixed right-4 md:right-6 bottom-24`).
- **Problema:** Múltiplos contêineres `fixed` disputam a mesma área de visualização em telas de `360px` a `420px` de largura:
  - Cabeçalho superior: fixado no topo (`top-3.5`);
  - Guia do Estudante: fixado em `top-28 right-4` com largura `w-80`;
  - Card de Detalhes da Sala: ocupa até `78vh` na base (`bottom-4`);
  - Controles de zoom: posicionados em `bottom-24 right-4`.
- **Impacto:** Ao selecionar uma sala, o `#room-card` sobrepõe quase 80% da tela, cobrindo os botões de zoom e colidindo com o Guia do Estudante e o toast do Socket.IO.
- **Solução recomendada:** Implementar um padrão de *Bottom Sheet* retrátil ou ocultar/reposicionar automaticamente os demais cards flutuantes quando o painel de detalhes estiver ativo.

### 2.3. Tooltip de Hover Retido em Dispositivos Touch
- **Localização:** `frontend/src/components/CampusMap2D.tsx` (linhas 106–120 e 185–191) e `frontend/src/components/map/MapRoomNode.tsx` (linhas 38–39).
- **Problema:** Em navegadores touch, o toque dispara `onMouseEnter` (`handleBolinhaMouseEnter`), mas **não dispara `onMouseLeave`**.
- **Impacto:** O `MapHoverTooltip` permanece fixado na tela simultaneamente com o `#room-card`, apontando frequentemente para coordenadas defasadas após a animação de recentralização da câmera (`focusNode`).
- **Solução recomendada:** Desativar o hover em dispositivos com `@media (pointer: coarse)` ou desabilitar `hoveredInfo` quando um toque é detectado.

### 2.4. Redefinição Involuntária da Câmera ao Abrir o Teclado Virtual
- **Localização:** `frontend/src/components/map/useMapPanZoom.ts` (linhas 157–162).
- **Problema:** O hook possui o listener:
  ```ts
  const handleResize = () => recenterCampus();
  window.addEventListener('resize', handleResize);
  ```
- **Impacto:** No smartphone, focar no campo de busca abre o teclado virtual, redimensionando a altura da janela e disparando `resize`. A câmera executa `recenterCampus()` imediatamente, anulando a navegação de zoom e pan que o usuário havia realizado no mapa.
- **Solução recomendada:** Comparar apenas variações significativas na largura (`window.innerWidth`) antes de disparar o recentralizador.

### 2.5. Legenda de Cores Oculta em Dispositivos Móveis
- **Localização:** `frontend/src/components/map/MapStatusLegend.tsx` (linha 6).
- **Problema:** O componente possui a classe CSS `hidden lg:flex`.
- **Impacto:** Em celulares e tablets (telas `< 1024px`), o usuário não tem acesso visual ao significado das cores das salas (verde, azul, amarelo, vermelho, cinza).
- **Solução recomendada:** Adicionar um botão flutuante compacto (`>= 44x44px`) de ajuda/legenda para expansão sob demanda no mobile.

### 2.6. Alvos de Toque Reduzidos e Navegação Oculta nos Modais
- **Localização:** `frontend/src/components/map/MapFloatingHeader.tsx` (linha 85: `hidden sm:flex`), `frontend/src/components/map/MapHeaderQuickActions.tsx` (linhas 38–122) e `frontend/src/App.tsx` (linha 214: `hidden md:flex`).
- **Problema:** Em telas `< 640px`, os botões de ação do topo ocultam os textos e mantêm área clicável compacta (`px-2.5 py-2.5` abaixo de `44x44px`). Além disso, a alternância rápida de abas no modal de overlay (`App.tsx:214` para `Agenda | Operações | Histórico & CRUD`) usa `hidden md:flex`, forçando o usuário mobile a fechar o modal e reabrir outro pelo topo.
- **Solução recomendada:** Garantir área mínima de toque `min-h-[44px] min-w-[44px]` nos botões do cabeçalho e exibir seletor de abas acessível em telas `< 768px` nos modais.

### 2.7. Enquadramento de Rotas com Fator de Escala Fixo
- **Localização:** `frontend/src/components/map/useMapPanZoom.ts` (linhas 124–142).
- **Problema:** A função `traceRouteToNode` utiliza um valor de escala constante (`MAP_CAMERA_CONFIG.routeScale.mobile = 0.5`, `desktop = 0.72`) centralizado no ponto médio entre a Portaria e a sala.
- **Impacto:** Em telas estreitas verticais (ex: `360x800`), rotas diagonais longas (como Portaria até o Bloco 6 ou LASP) têm seus extremos cortados para fora dos limites visíveis do SVG.
- **Solução recomendada:** Calcular o *bounding box* real entre a Portaria e os waypoints/destino para ajustar dinamicamente escala e translação à viewport atual.

---

## 3. Dados *Hardcoded* que Devem Vir de uma API / Banco de Dados Real

Para que o sistema passe de protótipo/MVP para produção integrado aos sistemas institucionais da UNIFIO, os seguintes dados devem ser dinamizados:

### 3.1. Coordenadas Espaciais, Blocos e Ambientes Não-Acadêmicos
- **Onde está fixo:** `frontend/src/constants/spatial/` (`centralBlocksRooms.ts`, `campusContextRooms.ts`, `block7Rooms.ts`, `rawSpatialCatalog.ts`), `frontend/src/constants/mapConfig.ts` (`CAMPUS_BLOCKS_CONFIG`) e `backend/src/services/CrudService.ts` (linha 162).
- **Problema:**
  1. A coluna `Environment.mapPosition` (`Json?`) existe no PostgreSQL, mas é ignorada pelo frontend; além disso, `CrudService.ts:162` grava um placeholder estático `{ x: 1, y: 1, width: 1, height: 1 }` quando `mapPosition` não é informada.
  2. **11 pontos físicos do campus** (`b1-sec`, `b3-anfiteatro`, `b3-apoio`, `b4-biblio`, `b4-402`, `b5-lab`, `b5-502`, `giovanelli`, `b6-odonto`, `b6-602`, `lasp`) estão definidos no código estático com dados simulados (`isAcademicBackendRoom: false`), sem registros correspondentes no banco de dados.
- **Ação necessária:** Salvar os parâmetros de posicionamento SVG (`originX`, `originY`, `rotationDeg`, `localX`, `localY`, waypoints de rota) diretamente no banco de dados, expô-los via API e consumi-los dinamicamente no mapa.

### 3.2. Lista de Turmas Oficiais (`OFFICIAL_CLASS_GROUPS`) e Credenciais de Demonstração
- **Onde está fixo:** `frontend/src/context/AuthContext.tsx` (linhas 21–31, 53–54 e 188–236), `frontend/src/components/map/MapFilterBar.tsx` (linhas 3 e 38) e `backend/prisma/seed/academicCatalog.ts` (linhas 8 e 13–23).
- **Problema:**
  1. A constante `OFFICIAL_CLASS_GROUPS` (`AuthContext.tsx:21-31`), consumida também em `MapFilterBar.tsx:3,38`, duplica estaticamente as **9 turmas oficiais** declaradas em `backend/prisma/seed/academicCatalog.ts:13-23` (`'2º Termo A'` a `'8º Termo'`), ignorando a listagem dinâmica já disponível em `GET /api/v1/academic/catalog` (`✅ RESOLVIDO (Spec 004)`: o comentário defasado que citava *"8 Turmas Oficiais"* foi corrigido para *"9 Turmas Oficiais"* em `backend/prisma/seed/academicCatalog.ts:8`).
  2. O `AuthContext.tsx` mantém valores padrão pré-preenchidos (`aluno.es@unifio.edu.br` / `Unifio@2026` nas linhas 53–54) e atalhos rápidos com credenciais expostas no código do cliente (`aluno.es@unifio.edu.br`, `carlos.mendes@unifio.edu.br`, `coord.es@unifio.edu.br` nas linhas 188–236).

### 3.3. Horários de Turno Letivo e Presets de Simulação
- **Onde está fixo:** `backend/src/websocket/shiftScheduler.ts` (linhas 13–30), `frontend/src/components/history-crud/historyCrudConstants.ts` (linhas 5 e 58–64) e `frontend/src/constants/mapConfig.ts`.
- **Problema:** Os horários de transição (`19:15`, `20:55`, `21:10`, `22:50`), os slots de grade permitidos (`'19:15-20:55' | '21:10-22:50'`) e os botões do simulador estão fixos para o período noturno, desconsiderando eventuais cursos matutinos, vespertinos ou horários especiais.

### 3.4. Prazos Padrão e Segredos de Ambiente
- **Onde está fixo:**
  - `backend/src/services/OperationService.ts` (linha 43): Assume prazo arbitrário de **7 dias corridos** quando `endsAt` não é fornecido;
  - `backend/src/services/ScheduleService.ts` (linhas 233–236): Vigência das grades fixada estaticamente no ano de 2026 (`2026-01-01` a `2026-12-31`);
  - `backend/src/config/env.ts` (linhas 8–11): Contém fallbacks de `DATABASE_URL` e `JWT_SECRET` diretamente no arquivo.

### 3.5. Carga Inicial de Dados (`seed.ts`) vs. Sincronização Acadêmica — ✅ PARCIALMENTE RESOLVIDO (Spec 004)
- **Onde está fixo:** `backend/prisma/seed.ts` (`20` linhas físicas / `17` não-vazias) e catálogos declarativos em `backend/prisma/seed/*.ts` (`<= 198` linhas físicas cada).
- **Status e Escopo Remanescente:** A decomposição procedural e a abstração declarativa por chaves naturais do antigo monolito `backend/prisma/seed.ts` (`671` físicas / `624` não-vazias) foram concluídas na **Spec 004** (`✅ PARCIALMENTE RESOLVIDO (Spec 004 — Modularização e Abstração Declarativa Concluídas: 671 -> 20 linhas físicas)`). Permanece pendente apenas a futura substituição da carga estática por conectores/rotinas de sincronização automatizada com o ERP institucional da UNIFIO.

---

## 4. Onde o Código Pode Estar Quebrando (Bugs Latentes e Riscos em Runtime)

Mapeamento de comportamentos anômalos, inconsistências de concorrência ou falhas funcionais presentes na implementação (todos cobertos por testes diagnósticos automatizados criados na Spec 001 em `backend/tests/integration/techDebt.bugs.spec.ts` e `frontend/src/constants/spatial/__tests__/spatialNodes.spec.ts`):

### 4.1. Quebra na Seleção de Aulas em Dias Diferentes de Segunda-Feira
- **Localização:** `frontend/src/pages/OperationsAdminPage.tsx` (linhas 62–65) e `backend/src/services/OperationService.ts` (linhas 57–74).
- **Mecanismo da falha:**
  1. No seletor de programação afetada (`OperationsAdminPage.tsx:64`), a requisição foi fixada com `dayOfWeek: 1` (Segunda-feira). Se o coordenador operar em uma Terça ou Quarta-feira, selecionará o `scheduleId` de Segunda-feira.
  2. Caso utilize a opção `"Todas as aulas programadas desta sala no turno"` (`scheduleId: undefined`), quando não encontra aulas no dia `startsAt` (`daySchedules.length === 0`), o `OperationService.ts:68-73` faz fallback buscando **todas as aulas ativas da sala de Segunda a Sexta**. Se a sala de destino possuir qualquer aula agendada em qualquer outro dia da semana, a operação falha com erro `409 Conflict (DESTINATION_CONFLICT)`.

### 4.2. Dessincronia entre o Simulador Temporal e o Relógio Real do Backend
- **Localização:** `frontend/src/App.tsx` (linhas 19–42), `backend/src/services/OperationService.ts` (linhas 39–43, 321, 346, 412 e 453), `backend/src/repositories/environment.repository.ts` (linhas 10–13) e `backend/src/services/occupancy/occupancyChangeResolvers.ts` (linha 21).
- **Mecanismo da falha:** O mapa consulta dados com base no timestamp do simulador (`simulatedAt`), enquanto as rotinas de escrita (`registerOperationalChange`, `releaseImpediment`, `revokeOperationalChange`) e listagem (`listActiveOperationsAndImpediments`) utilizam `new Date()` (relógio real do servidor). Além disso, o repositório (`environment.repository.ts:10-13`) filtra `impediments: { where: { releasedAt: null } }` no carregamento do banco, embora `occupancyChangeResolvers.ts:21` avalie `(imp.releasedAt === null || imp.releasedAt > ts)`.
- **Sintoma:** Ao clicar em `"Liberar e Reverter"` em horário fora da aula (ex: 14:00) enquanto o mapa simula `19:30` daquele mesmo dia, a gravação define `releasedAt = 14:00`. Ao avaliar o modelo para `19:30` ou para instantes anteriores (`releasedAt > simulatedAt`), a dessincronia entre `new Date()` e `simulatedAt` (e o filtro fixo `releasedAt: null` no repositório) gera leituras incoerentes de estado bloqueado/liberado e de vigência das operações no simulador.

### 4.3. Ambientes Criados no CRUD Não Aparecem no Mapa e Quebram o Foco
- **Localização:** `frontend/src/constants/spatial/buildSpatialNodes.ts` (linhas 133–153) e `CAMPUS_BLOCKS_CONFIG` (`frontend/src/constants/mapConfig.ts`).
- **Mecanismo da falha:** O gerador de nós espaciais (`buildSpatialNodes`) itera unicamente sobre `RAW_SPATIAL_DEFINITIONS`.
- **Sintoma:** Ao cadastrar uma nova sala no CRUD (ex: Sala `714`), ela é salva no PostgreSQL, mas não é desenhada no mapa SVG. Clicar em `"Localizar no Mapa"` na tela de Agenda chama `focusNode('714')`, que resulta em `undefined`, não movendo a câmera e mantendo o card `#room-card` fechado.

### 4.4. Bloqueio Temporário Impede Cadastro de Grade Semestral
- **Localização:** `backend/src/services/ScheduleService.ts` (linhas 231–245) e `backend/src/services/occupancy/occupancyAllocationValidator.ts` (linhas 38–54).
- **Mecanismo da falha:** O método `evaluateEnvironmentAllocationAvailability` (chamado por `validateEnvironmentAvailabilityForAllocation`) verifica se existe qualquer `Impediment` ativo que colida com o intervalo de vigência inteiro da grade (`[2026-01-01, 2026-12-31]`).
- **Sintoma:** Se uma sala estiver em manutenção pontual de 2 dias hoje, nenhum coordenador conseguirá cadastrar uma grade oficial para o semestre inteiro naquela sala, recebendo erro `409 Conflict (SCHEDULE_CONFLICT)`.

### 4.5. Inativação de Bloco Ignorada pelo Motor de Ocupação
- **Localização:** `backend/src/services/occupancy/occupancyPrecedenceEvaluator.ts` (linha 79), `backend/src/services/occupancy/occupancyAllocationValidator.ts` (linha 29), `backend/src/services/CrudService.ts` (linhas 53–75), `backend/src/controllers/CrudController.ts` e `backend/src/routes/index.ts`.
- **Mecanismo da falha:** Tanto a avaliação de precedência (`occupancyPrecedenceEvaluator.ts:79`) quanto a validação de alocação (`occupancyAllocationValidator.ts:29`) checam apenas `!env.isActive`, sem verificar `!env.floor.block.isActive`. Além disso, embora `crudService.toggleBlockActive` exista em `CrudService.ts:53-75`, não há handler em `CrudController.ts` nem rota `PATCH /api/v1/blocks/:id/active` registrada em `routes/index.ts`.
- **Sintoma:** Ao desativar um bloco inteiro administrativamente, não há endpoint HTTP exposto para o toggle e suas salas continuam sendo exibidas como livres ou ocupadas no mapa.

### 4.6. Tratamento Incompleto de Erros do Prisma Causando Falhas 500
- **Localização:** `backend/src/middlewares/error.middleware.ts` (linhas 34–58).
- **Mecanismo da falha:** O middleware intercepta apenas o código `P2002` (unicidade -> `409`). Códigos comuns como `P2025` (registro não encontrado em update) ou `P2003` (falha de chave estrangeira) caem no handler genérico `500 INTERNAL_SERVER_ERROR`, vazando mensagens internas da infraestrutura na resposta da API.

---

## 5. Fila Ordenada de Execução e Roadmap de Specs (`#01` a `#19`)

Esta fila consolida e prioriza todos os débitos pendentes das Seções 1 a 4 seguindo estritamente as diretrizes do repositório:
1. **Prioridade Inviolável (`AGENTS.md`):** **1º Bugs em Runtime (Seção 4)** -> **2º Arquivos `> 200` Linhas e Acoplamento (Seção 1)** -> **3º Responsividade Mobile-First e Touch UI (Seção 2)** -> **4º Dinamização de Dados Hardcoded e Produção (Seção 3)**.
2. **Isolamento de Camadas (`worktrees-backend-frontend`):** Nenhum item atômico (`#01` a `#19`) mistura `backend/**` e `frontend/**`. Itens híbridos (como `4.1`/`4.2`, `3.1` e `3.3`) foram fatiados em entradas independentes `[BACKEND]` e `[FRONTEND]` com pré-requisitos explícitos.
3. **Invariantes Obrigatórias:** Todas as verificações temporais respeitam o fuso oficial **`America/Sao_Paulo`** (`RN12`) e todas as validações visuais mobile/desktop cobrem os viewports **`360x800`** e **`1366x768`**.

### Onda 1 — Correção de Bugs em Runtime e Falhas Lógicas (Seção 4: `#01` a `#06`)

| Posição | Camada | Ref. `TECH_DEBT` | Severidade | Descrição & Arquivos Alvo Verificados | Pré-requisitos | Checker de Verificação | Spec Sugerida |
| :---: | :--- | :---: | :---: | :--- | :--- | :--- | :---: |
| **`#01`** | `[BACKEND]` | `4.6` | 🔴 Alta | Mapear Prisma `P2025` (`404 RECORD_NOT_FOUND`) e `P2003` (`400 FOREIGN_KEY_VIOLATION` / `409`) evitando vazamento `500` em `backend/src/middlewares/error.middleware.ts` (`34–58`) e atualizar teste em `backend/tests/integration/techDebt.bugs.spec.ts`. | Nenhum | `cd backend; npx tsc --noEmit; npm test` (validar resposta `404`/`400` para `P2025`/`P2003` no `techDebt.bugs.spec.ts`) | **Spec 006** |
| **`#02`** | `[BACKEND]` | `4.5` | 🔴 Alta | Considerar `!env.floor.block.isActive` em `backend/src/services/occupancy/occupancyPrecedenceEvaluator.ts:79` e `occupancyAllocationValidator.ts:29`, além de expor `PATCH /api/v1/blocks/:id/active` em `backend/src/controllers/CrudController.ts` e `backend/src/routes/index.ts` acionando `CrudService.ts:53–75`. | `#01` | `cd backend; npx tsc --noEmit; npm test` (validar status `INACTIVE` no `techDebt.bugs.spec.ts` com `at` em `America/Sao_Paulo`) | **Spec 006** |
| **`#03`** | `[BACKEND]` | `4.4` | 🔴 Alta | Impedir que bloqueios pontuais bloqueiem cadastro de grade semestral em `backend/src/services/ScheduleService.ts:231–245` e `backend/src/services/occupancy/occupancyAllocationValidator.ts:38–54` (diferenciando conflito recorrente de manutenção pontual e preservando `RN05`/`RN07`/`RN10`). | `#01` | `cd backend; npx tsc --noEmit; npm test` (validar criação da grade `201` em `techDebt.bugs.spec.ts` sob impedimento de 2 dias) | **Spec 006** |
| **`#04`** | `[BACKEND]` | `4.1`, `4.2` | 🔴 Crítica | Corrigir escopo de dia em `backend/src/services/OperationService.ts:57–74` (remover fallback para todos os dias da semana) e suportar `referenceAt` / janela de `releasedAt` consistente em `OperationService.ts:39–43,321,346,412,453`, `OperationController.ts`, `backend/src/repositories/environment.repository.ts:10–13` e `backend/src/services/occupancy/occupancyChangeResolvers.ts:21`. | `#01` | `cd backend; npx tsc --noEmit; npm test` (validar `America/Sao_Paulo` em `techDebt.bugs.spec.ts` sem `DESTINATION_CONFLICT` indevido e sem dessincronia `simulatedAt` vs. `releasedAt`) | **Spec 006** |
| **`#05`** | `[FRONTEND]` | `4.1`, `4.2` | 🔴 Crítica | Enviar `dayOfWeek` dinâmico (calculado em `America/Sao_Paulo` a partir de `simulatedAt` ou data selecionada) em `frontend/src/pages/OperationsAdminPage.tsx:62–65` e propagar `referenceAt` (`simulatedAt`) nas mutações de `frontend/src/services/api.ts`, `frontend/src/App.tsx` e `frontend/src/pages/MapPage.tsx`. | `#04` | `cd frontend; npx tsc --noEmit; npm test; npm run build` (testar seleção de aulas em Terça/Quarta e liberação no simulador `America/Sao_Paulo`) | **Spec 007** |
| **`#06`** | `[FRONTEND]` | `4.3` | 🟠 Média-Alta | Garantir renderização e foco (`focusNode`) para novas salas criadas via CRUD fora de `RAW_SPATIAL_DEFINITIONS` em `frontend/src/constants/spatial/buildSpatialNodes.ts:133–153`, `frontend/src/constants/mapConfig.ts` (`CAMPUS_BLOCKS_CONFIG`) e `frontend/src/components/CampusMap2D.tsx`. | Nenhum | `cd frontend; npx tsc --noEmit; npm test; npm run build` (validar criação/foco de sala nova ex: `714` em `spatialNodes.spec.ts`) | **Spec 007** |

### Onda 2 — Arquivos `> 200` Linhas e Desacoplamento Arquitetural (Seção 1: `#07` a `#12`)

| Posição | Camada | Ref. `TECH_DEBT` | Severidade | Descrição & Arquivos Alvo Verificados | Pré-requisitos | Checker de Verificação | Spec Sugerida |
| :---: | :--- | :---: | :---: | :--- | :--- | :--- | :---: |
| **`#07`** | `[BACKEND]` | `1.#2`, `1.1` | 🟠 Média-Alta | Modularizar `backend/src/services/OperationService.ts` (`508` físicas / `452` não-vazias) em sub-serviços `<= 200` linhas e mover queries diretas `prisma.*` para repositórios dedicados (`backend/src/repositories/operation.repository.ts`, `impediment.repository.ts`). | `#04` | `cd backend; npx tsc --noEmit; npm test` + auditoria PowerShell confirmando cada arquivo resultante `<= 200` linhas | **Spec 008** |
| **`#08`** | `[BACKEND]` | `1.#5`, `1.#9`, `1.1` | 🟠 Média | Modularizar `backend/src/services/CrudService.ts` (`362` / `324`) e `backend/src/services/ScheduleService.ts` (`337` / `306`) em módulos `<= 200` linhas e isolar todo acesso `prisma.*` em `backend/src/repositories/`. | `#02`, `#03` | `cd backend; npx tsc --noEmit; npm test` + auditoria PowerShell confirmando `<= 200` linhas por arquivo | **Spec 008** |
| **`#09`** | `[FRONTEND]` | `1.#1` | 🔴 Alta | Decompor `frontend/src/pages/OperationsAdminPage.tsx` (`640` físicas / `601` não-vazias) em subcomponentes de etapas/formulário e hooks dedicados abaixo de `200` linhas (`AGENTS.md`). | `#05` | `cd frontend; npx tsc --noEmit; npm test; npm run build` + `(Get-Content ...).Count <= 200` em todos os arquivos tocados | **Spec 009** |
| **`#10`** | `[FRONTEND]` | `1.#4`, `1.#6` | 🟠 Média | Decompor `frontend/src/pages/AgendaPage.tsx` (`382` / `359`) e `frontend/src/context/AuthContext.tsx` (`349` / `324`, separando o `<dialog>` de login em componente próprio) em módulos `<= 200` linhas. | Nenhum | `cd frontend; npx tsc --noEmit; npm test; npm run build` + contagem `<= 200` linhas por arquivo | **Spec 009** |
| **`#11`** | `[FRONTEND]` | `1.#3`, `1.#7`, `1.#8`, `1.#10`, `1.#11` | 🟡 Média | Fatiar `frontend/src/App.tsx` (`295` / `270`), `frontend/src/components/map/useMapPanZoom.ts` (`342` / `312`), `frontend/src/constants/mapConfig.ts` (`414` / `394`), `frontend/src/types/api.ts` (`338` / `317`) e `frontend/src/services/api.ts` (`263` / `236`) em módulos coesos `<= 200` linhas. | `#05`, `#06` | `cd frontend; npx tsc --noEmit; npm test; npm run build` + contagem `<= 200` linhas por arquivo | **Spec 009** |
| **`#12`** | `[FRONTEND]` | `1.1` | 🟡 Média | Centralizar apresentação visual (derivada de `status` sem ler `@deprecated` `statusLabel`, `hexColor` e `formattedNotice`) e consolidar busca/guia do estudante (`useMapSearchAndGuide.ts:68–105`, `buildSpatialNodes.ts:83–84`, `MapRoomChangesAccordion.tsx:49–50`, `App.tsx:19–42`). | `#09`, `#11` | `cd frontend; npx tsc --noEmit; npm test; npm run build` (validar zero uso de campos `@deprecated` no cliente e comportamento consistente em `America/Sao_Paulo`) | **Spec 009** |

### Onda 3 — Responsividade Mobile-First e Touch UI (Seção 2: `#13` a `#15`)

| Posição | Camada | Ref. `TECH_DEBT` | Severidade | Descrição & Arquivos Alvo Verificados | Pré-requisitos | Checker de Verificação | Spec Sugerida |
| :---: | :--- | :---: | :---: | :--- | :--- | :--- | :---: |
| **`#13`** | `[FRONTEND]` | `2.1`, `2.4` | 🔴 Alta | Migrar `h-screen` para `h-[100dvh]` em `frontend/src/pages/MapPage.tsx:99` e `frontend/src/App.tsx:114`; blindar `useMapPanZoom.ts:157–162` para só executar `recenterCampus()` em mudanças relevantes de largura (`window.innerWidth`), evitando reset ao abrir teclado virtual. | `#11` | `cd frontend; npx tsc --noEmit; npm test; npm run build` + verificação em viewport `360x800` (com resize vertical simulando teclado) e `1366x768` | **Spec 010** |
| **`#14`** | `[FRONTEND]` | `2.3`, `2.7` | 🟠 Média | Suprimir `MapHoverTooltip` em dispositivos touch (`pointer: coarse` / evento touch) em `frontend/src/components/CampusMap2D.tsx:106–120,185–191` e `MapRoomNode.tsx:38–39`; calcular *bounding box* real da rota em `traceRouteToNode` (`useMapPanZoom.ts:124–142`) em vez de escala fixa. | `#11`, `#13` | `cd frontend; npx tsc --noEmit; npm test; npm run build` + teste unitário de enquadramento de rota em `360x800` e `1366x768` | **Spec 010** |
| **`#15`** | `[FRONTEND]` | `2.2`, `2.5`, `2.6` | 🔴 Alta | Eliminar colisões de HUD `fixed` (padrão *Bottom Sheet* / auto-ocultação) entre `MapFloatingHeader.tsx:77`, `MapStudentGuideCard.tsx:30`, `MapRoomDetailsCard.tsx:39,46` e `MapZoomControls.tsx:15`; expor legenda sob demanda no mobile em `MapStatusLegend.tsx:6`; garantir alvos `>= 44x44px` e abas mobile em `MapFloatingHeader.tsx:85`, `MapHeaderQuickActions.tsx:38–122` e `App.tsx:214`. | `#10`, `#13` | `cd frontend; npx tsc --noEmit; npm test; npm run build` + auditoria de layout `360x800` e `1366x768` + contagem `<= 200` linhas por componente | **Spec 010** |

### Onda 4 — Dinamização de Dados Hardcoded e Produção (Seção 3: `#16` a `#19`)

| Posição | Camada | Ref. `TECH_DEBT` | Severidade | Descrição & Arquivos Alvo Verificados | Pré-requisitos | Checker de Verificação | Spec Sugerida |
| :---: | :--- | :---: | :---: | :--- | :--- | :--- | :---: |
| **`#16`** | `[FRONTEND]` | `3.2`, `3.3` (Frontend) | 🟠 Média | Substituir `OFFICIAL_CLASS_GROUPS` (`AuthContext.tsx:21–31`, `MapFilterBar.tsx:3,38`) por consumo dinâmico de `GET /api/v1/academic/catalog`, restringir credenciais de demo (`AuthContext.tsx:53–54,188–236`) a `import.meta.env.DEV` e parametrizar presets/slots em `historyCrudConstants.ts` / `mapConfig.ts`. | `#10`, `#11` | `cd frontend; npx tsc --noEmit; npm test; npm run build` (validar build de produção sem credenciais expostas e turmas carregadas da API) | **Spec 011** |
| **`#17`** | `[BACKEND]` | `3.3` (Backend), `3.4` | 🟠 Média-Alta | Parametrizar transições de turno em `backend/src/websocket/shiftScheduler.ts:13–30`, vigências/prazos padrão em `OperationService.ts:43` / `ScheduleService.ts:233–236` (fuso `America/Sao_Paulo`) e exigir variáveis obrigatórias em produção sem fallbacks inseguros em `backend/src/config/env.ts:8–11`. | `#07`, `#08` | `cd backend; npx tsc --noEmit; npm test` (validar falhas controladas em `NODE_ENV=production` sem `JWT_SECRET` e datas dinâmicas em `America/Sao_Paulo`) | **Spec 011** |
| **`#18`** | `[BACKEND]` | `3.1`, `3.5` (parcial) | 🟡 Média | **✅ PARCIAL (Spec 004: `seed.ts` modularizado `671 -> 20` linhas em `backend/prisma/seed/*` `<= 198` linhas e comentário das 9 turmas corrigido em `academicCatalog.ts:8`).** Escopo remanescente: persistir coordenadas SVG reais (`mapPosition` + waypoints) e os **11 pontos físicos** (`b1-sec` a `lasp`) no PostgreSQL, removendo o placeholder `{ x: 1, y: 1, width: 1, height: 1 }` em `CrudService.ts:162`. | `#08` | `cd backend; npx tsc --noEmit; npm run prisma:seed; npm test` + auditoria PowerShell confirmando arquivos do seed `<= 200` linhas | **Spec 011** |
| **`#19`** | `[FRONTEND]` | `3.1` (Frontend) | 🟡 Média | Consumir `mapPosition` e pontos físicos diretamente da API em `frontend/src/constants/spatial/buildSpatialNodes.ts` e mapa vetorial, eliminando coordenadas estáticas simuladas no cliente. | `#06`, `#11`, `#18` | `cd frontend; npx tsc --noEmit; npm test; npm run build` (validar `spatialNodes.spec.ts` em `360x800` e `1366x768` com coordenadas vindas da API) | **Spec 011** |

---

### Histórico de Specs Concluídas (`Spec 001` a `Spec 005`)

| Spec | Título / Foco Entregue | Impacto Registrado no `TECH_DEBT.md` | Status |
| :--- | :--- | :--- | :---: |
| **Spec 001** | Suíte Completa de Testes Automatizados (`vitest` + `supertest`) | Implantou harness de verificação backend/frontend e testes diagnósticos para os bugs `4.1`–`4.6`. | ✅ CONCLUÍDA |
| **Spec 002** | Abstração e Modularização do `OccupancyEngineService` | Reduziu `OccupancyEngineService.ts` de `709 -> 85` linhas físicas em 6 submódulos `<= 197` linhas (`backend/src/services/occupancy/*`). | ✅ CONCLUÍDA |
| **Spec 003** | Auditoria Profunda do `TECH_DEBT.md` e Fila Ordenada | Alinhou a auditoria ao teto real de `200` linhas (`AGENTS.md`) e criou a Fila Ordenada `#01`–`#19`. | ✅ CONCLUÍDA |
| **Spec 004** | Abstração Declarativa e Modularização do `backend/prisma/seed.ts` | Reduziu `seed.ts` de `671 -> 20` linhas em 6 submódulos `<= 198` linhas (`backend/prisma/seed/*`), corrigiu comentário das 9 turmas (`3.2`) e concluiu a parte estrutural de `3.5` / `#18`. | ✅ CONCLUÍDA |
| **Spec 005** | Incremento do `loop-executor` e SDD para Baixa no `TECH_DEBT.md` | Adicionou **Passo 6 — CLOSE** no `loop-executor`, `Débitos Alvo` no SDD, deu baixa retroativa na Spec 004 e realinhou o roadmap (`Spec 006`–`Spec 011`). | ✅ CONCLUÍDA |

---

### Mapa de Agrupamento Sugerido para as Próximas Specs (`Spec 006` a `Spec 011`)

| Spec Futura | Onda | Camada / Worktree | Itens da Fila | Foco Principal | Dependência de Execução |
| :--- | :---: | :--- | :---: | :--- | :--- |
| **Spec 006** | Onda 1 | `[BACKEND]` | `#01`, `#02`, `#03`, `#04` | Correção de todos os bugs críticos de backend da Seção 4 (`4.1`, `4.2`, `4.4`, `4.5`, `4.6`) | Nenhuma (início imediato) |
| **Spec 007** | Onda 1 | `[FRONTEND]` | `#05`, `#06` | Correção dos bugs de frontend da Seção 4 (`4.1`, `4.2`, `4.3`: dia dinâmico, `simulatedAt` e nós novos) | `#05` depende da Spec 006 (`#04`); `#06` pode rodar em paralelo |
| **Spec 008** | Onda 2 | `[BACKEND]` | `#07`, `#08` | Decomposição de `OperationService`, `CrudService` e `ScheduleService` (`<= 200` linhas) + camada `repositories/` | Após Spec 006 |
| **Spec 009** | Onda 2 | `[FRONTEND]` | `#09`, `#10`, `#11`, `#12` | Decomposição dos arquivos `> 200` linhas no frontend + consolidação de apresentação/busca (`1.1`) | Após Spec 007 |
| **Spec 010** | Onda 3 | `[FRONTEND]` | `#13`, `#14`, `#15` | Responsividade Mobile-First (`100dvh`, teclado virtual, touch tooltip, bounding box de rotas, HUD mobile e alvos `>= 44px`) | Após Spec 009 |
| **Spec 011** | Onda 4 | `[BACKEND]` + `[FRONTEND]` (fatiados) | `#16` `[FE]`, `#17` `[BE]`, `#18` `[BE]` (remanescente), `#19` `[FE]` | Dinamização de turmas/turnos/vigências/env e persistência + consumo de coordenadas espaciais (`mapPosition` e 11 pontos físicos) do banco | `#17`/`#18` após Spec 008; `#16` após Spec 009; `#19` após `#18` |
