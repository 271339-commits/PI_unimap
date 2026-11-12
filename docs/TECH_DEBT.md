# Auditoria de Dívida Técnica (`TECH_DEBT.md`)

> **Escopo deste Documento:** Mapeamento técnico e auditoria crítica sobre o estado atual do repositório do **UNIFIO Occupancy System**, dividido em quatro seções principais:
> 1. **Arquivos excessivamente longos (`> 250 linhas`)** ou com mistura de regras de negócio com apresentação/infraestrutura;
> 2. **Pontos de vulnerabilidade na responsividade** (*mobile vs. desktop*) no mapa, controles e painéis flutuantes;
> 3. **Dados *hardcoded* (estáticos no código)** que devem ser migrados para a API e o banco de dados oficial da UNIFIO;
> 4. **Locais onde o código pode falhar ou quebrar** (inconsistências de estado, fuso horário, erros não tratados e falhas lógicas).

---

## 1. Arquivos Acima de 250 Linhas e Mistura de Responsabilidades

> **Regra de Ouro do Repositório (`AGENTS.md`):** *"Nenhum arquivo de componente ou view deve ultrapassar 200 linhas. Se crescer além disso, extraia subcomponentes."*

A tabela a seguir consolida os **12 arquivos de código** que atualmente excedem o teto de **250 linhas** no repositório:

| # | Arquivo | Linhas | Camada | Tipo | Severidade | Diagnóstico Arquitetural |
| :- | :--- | :---: | :--- | :--- | :---: | :--- |
| 1 | `backend/src/services/OccupancyEngineService.ts` | **629** | Backend | Service | 🔴 Alta | Concentra o motor dinâmico de 6 níveis, busca textual em memória, formatação de avisos textuais de UI, cores hexadecimais e validação de alocações. |
| 2 | `backend/prisma/seed.ts` | **624** | Backend | Seed/Data | 🟡 Média | Script procedural com cadastro manual de blocos, andares, 12 salas, 1 curso, turmas, 17 docentes e 70 alocações de horários. |
| 3 | `frontend/src/pages/OperationsAdminPage.tsx` | **601** | Frontend | View/Page | 🔴 Alta | **Violação crítica da Regra de 200 Linhas.** Monólito misturando formulário com wizard de 6 etapas, chamadas diretas à API, liberação de bloqueios e regras de priorização de salas. |
| 4 | `backend/src/services/OperationService.ts` | **452** | Backend | Service | 🟠 Média-Alta | Acopla resolução de escopo de horários, transação direta com Prisma (ignorando a camada `repositories/`), montagem de descrições de log e disparo WebSocket. |
| 5 | `frontend/src/constants/mapConfig.ts` | **394** | Frontend | Constantes | 🟡 Média | Concentra parâmetros de câmera, chips de filtro, presets temporais e mais de 200 linhas de caminhos e vetores SVG brutos do terreno e dos blocos. |
| 6 | `frontend/src/pages/AgendaPage.tsx` | **359** | Frontend | View/Page | 🟠 Média | **Violação da Regra de 200 Linhas.** Agrupa em um único arquivo: barra de filtros, avisos operacionais, agrupamento por horário (`groupedBySlot`) e cards de aula. |
| 7 | `backend/src/services/CrudService.ts` | **324** | Backend | Service | 🟠 Média | Serviço genérico para 8 entidades distintas, injetando `prisma` diretamente e contornando a camada de repositórios. |
| 8 | `frontend/src/context/AuthContext.tsx` | **324** | Frontend | Context/UI | 🟠 Média | **Violação da Regra de 200 Linhas.** Mistura o estado global de autenticação com 190 linhas de JSX do elemento modal `<dialog>`, credenciais de teste e seleção de turmas. |
| 9 | `frontend/src/types/api.ts` | **317** | Frontend | Types | 🟢 Baixa | Duplicação manual de DTOs do backend (ausência de biblioteca de tipos compartilhada no monorepo). |
| 10 | `frontend/src/components/map/useMapPanZoom.ts` | **312** | Frontend | Hook | 🟡 Média | Centraliza a matemática de matrizes 2D, pan, zoom, pinch touch, timers de transição e manipulações imperativas no SVG. |
| 11 | `backend/src/services/ScheduleService.ts` | **306** | Backend | Service | 🟡 Média | Combina a montagem do Read Model da agenda acadêmica (com formatação de banners de UI) e a escrita/desativação de horários. |
| 12 | `frontend/src/App.tsx` | **270** | Frontend | Root | 🟠 Média | **Violação da Regra de 200 Linhas.** Agrupa a lógica de fallback do simulador temporal, o ciclo de vida do cliente Socket.IO e a casca dos modais de overlay. |

---

### 1.1. Detalhamento do Acoplamento entre Regra de Negócio e Apresentação

1. **Lógica de Negócio e Domínio Presentes no Frontend:**
   - **Formatação de Status de Ocupação (`buildSpatialNodes.ts`):** O frontend decide regras textuais sobre aulas transferidas e bloqueadas (`"Transferida p/ Sala..."`, `"Livre agora • Próx: ..."`), que deveriam vir pré-computadas do motor de ocupação.
   - **Cálculo da Aula Atual do Estudante (`useMapSearchAndGuide.ts`):** O objeto `studentSmartGuide` itera no navegador sobre toda a lista de salas avaliadas para deduzir qual é a aula da turma selecionada (`HAPPENING_NOW` ou `UPCOMING_TODAY`), em vez de consumir um endpoint dedicado do backend.
   - **Duplicação da Busca Textual (`useMapSearchAndGuide.ts` vs. `OccupancyEngineService.ts`):** A busca por termos de sala/disciplina/professor é implementada tanto no cliente (`searchDropdownResults`) quanto no servidor (`evaluateAllEnvironments`), gerando duplicidade de regras.
   - **Forçamento de Horário Simulado (`App.tsx`):** A função `getDefaultInitialTimestamp()` altera automaticamente o relógio para `19:30` caso o usuário acesse fora do horário noturno, mascarando a leitura real do estado das salas durante o dia.

2. **Acoplamento Inverso no Backend (Backend Conhecendo UI):**
   - **Cores Hexadecimais no Serviço (`OccupancyEngineService.ts`):** O backend devolve cores de CSS (`#22c55e`, `#3b82f6`, `#eab308`, `#ef4444`, `#6b7280`) e frases de exibição (`formattedNotice`), acoplando regras de apresentação ao domínio.
   - **Furo de Camadas Arquiteturais (`CrudService.ts`, `OperationService.ts`, `ScheduleService.ts`):** Acesso direto ao `prisma.*` sem transitar pela camada `repositories/`, impedindo a criação de testes unitários isolados com mocks de banco.

---

## 2. Pontos Frágeis de Responsividade (Mobile vs. Desktop)

A aplicação utiliza um layout de **mapa em tela cheia com elementos flutuantes ancorados (`fixed`)**. Em telas menores que `768px` e em dispositivos com suporte a toque, foram identificadas **7 fragilidades críticas**:

### 2.1. Uso de `100vh` (`h-screen`) em vez de `100dvh` (`MapPage.tsx` e `App.tsx`)
- **Localização:** `MapPage.tsx` (linha 99) e `App.tsx` (linha 114).
- **Problema:** Em navegadores mobile (Chrome Android, Safari iOS), a unidade `100vh` inclui a área ocupada pelas barras de navegação e endereço retráteis do sistema operacional.
- **Impacto:** O card inferior `#room-card` (`bottom-4`) e o toast de notificação em tempo real (`bottom-4`) sofrem corte parcial ou ficam inacessíveis sob a barra do navegador.
- **Solução recomendada:** Substituir `h-screen` por `h-[100dvh]`.

### 2.2. Colisão e Oclusão de Elementos Flutuantes em Telas Mobile
- **Localização:** `MapFloatingHeader.tsx`, `MapStudentGuideCard.tsx`, `MapRoomDetailsCard.tsx` e `MapZoomControls.tsx`.
- **Problema:** Múltiplos contêineres `fixed` disputam a mesma área de visualização em telas de `375px` a `420px` de largura:
  - Cabeçalho superior: ocupa ~110px no topo;
  - Guia do Estudante: ocupa ~200px na lateral superior direita;
  - Card de Detalhes da Sala: ocupa até `78vh` na base;
  - Controles de zoom: posicionados em `bottom-24 right-4`.
- **Impacto:** Ao selecionar uma sala, o `#room-card` sobrepõe quase 80% da tela, cobrindo os botões de zoom e colidindo com o Guia do Estudante e o toast do Socket.IO.
- **Solução recomendada:** Implementar um padrão de *Bottom Sheet* retrátil ou ocultar automaticamente os demais cards flutuantes quando o painel de detalhes estiver ativo.

### 2.3. Tooltip de Hover Retido em Dispositivos Touch
- **Localização:** `CampusMap2D.tsx` e `MapRoomNode.tsx`.
- **Problema:** Em navegadores touch, o toque dispara o evento `mouseenter`, mas **não dispara `mouseleave`**.
- **Impacto:** O `MapHoverTooltip` (card de 288px) permanece fixado na tela simultaneamente com o `#room-card`, apontando frequentemente para coordenadas defasadas após a animação de recentralização da câmera (`focusNode`).
- **Solução recomendada:** Desativar o hover em dispositivos com `@media (pointer: coarse)` ou desabilitar `hoveredInfo` quando um toque é detectado.

### 2.4. Redefinição Involuntária da Câmera ao Abrir o Teclado Virtual
- **Localização:** `useMapPanZoom.ts` (linhas 157–162).
- **Problema:** O hook possui o listener:
  ```ts
  const handleResize = () => recenterCampus();
  window.addEventListener('resize', handleResize);
  ```
- **Impacto:** No smartphone, focar no campo de busca abre o teclado virtual, redimensionando a janela e disparando `resize`. A câmera executa `recenterCampus()` imediatamente, anulando a navegação de zoom e pan que o usuário havia realizado no mapa.
- **Solução recomendada:** Comparar apenas variações significativas na largura (`window.innerWidth`) antes de disparar o recentralizador.

### 2.5. Legenda de Cores Oculta em Dispositivos Móveis
- **Localização:** `MapStatusLegend.tsx` (linha 6).
- **Problema:** O componente possui a classe CSS `hidden lg:flex`.
- **Impacto:** Em celulares e tablets (telas `< 1024px`), o usuário não tem acesso visual ao significado das cores das salas (verde, azul, amarelo, vermelho, cinza).
- **Solução recomendada:** Adicionar um botão flutuante compacto de ajuda/legenda (ícone `HelpCircle` ou `Info`) para expansão sob demanda no mobile.

### 2.6. Alvos de Toque Reduzidos e Navegação Oculta nos Modais
- **Localização:** `MapFloatingHeader.tsx`, `MapHeaderQuickActions.tsx` e `App.tsx`.
- **Problema:** Em telas `< 640px`, os botões de ação do topo ocultam os textos e mantêm dimensões de ~36px (inferiores ao mínimo recomendado de 44x44px). Além disso, a alternância rápida de abas no modal de overlay (`App.tsx`) usa `hidden md:flex`, forçando o usuário mobile a fechar o modal e reabrir outro pelo topo.

### 2.7. Enquadramento de Rotas com Fator de Escala Fixo
- **Localização:** `useMapPanZoom.ts` (linhas 124–142).
- **Problema:** A função `traceRouteToNode` utiliza um valor de escala constante (`scale = screenW < 768 ? 0.5 : 0.72`) centralizado no ponto médio entre a Portaria e a sala.
- **Impacto:** Em telas estreitas verticais (ex: `360x740`), rotas diagonais longas (como Portaria até o Bloco 6 ou LASP) têm seus extremos cortados para fora dos limites visíveis do SVG.

---

## 3. Dados *Hardcoded* que Devem Vir de uma API / Banco de Dados Real

Para que o sistema passe de protótipo/MVP para produção integrado aos sistemas institucionais da UNIFIO, os seguintes dados devem ser dinamizados:

### 3.1. Coordenadas Espaciais, Blocos e Ambientes Não-Acadêmicos
- **Onde está fixo:** `frontend/src/constants/spatial/` (`RAW_SPATIAL_DEFINITIONS`) e `frontend/src/constants/mapConfig.ts` (`CAMPUS_BLOCKS_CONFIG`).
- **Problema:**
  1. A coluna `Environment.mapPosition` (`Json?`) existe no PostgreSQL, mas é ignorada pelo frontend.
  2. **11 pontos físicos do campus** (`b1-sec`, `b3-anfiteatro`, `b3-apoio`, `b4-biblio`, `b4-402`, `b5-lab`, `b5-502`, `giovanelli`, `b6-odonto`, `b6-602`, `lasp`) estão definidos no código estático com dados simulados (`isAcademicBackendRoom: false`), sem registros correspondentes no banco de dados.
- **Ação necessária:** Salvar os parâmetros de posicionamento SVG (`originX`, `originY`, `rotationDeg`, `localX`, `localY`, waypoints de rota) diretamente no banco de dados e expô-los via API.

### 3.2. Lista de Turmas Oficiais (`OFFICIAL_CLASS_GROUPS`) e Credenciais de Demonstração
- **Onde está fixo:** `frontend/src/context/AuthContext.tsx` e `frontend/src/components/map/MapFilterBar.tsx`.
- **Problema:**
  1. A constante `OFFICIAL_CLASS_GROUPS` lista manualmente 9 turmas estáticas (`'2º Termo A'` a `'8º Termo'`), ignorando a listagem dinâmica já disponível em `GET /api/v1/academic/catalog`.
  2. O `AuthContext` mantém valores padrão pré-preenchidos (`aluno.es@unifio.edu.br` / `Unifio@2026`) e atalhos rápidos com credenciais expostas no código do cliente.

### 3.3. Horários de Turno Letivo e Presets de Simulação
- **Onde está fixo:** `backend/src/websocket/shiftScheduler.ts`, `historyCrudConstants.ts` e `mapConfig.ts`.
- **Problema:** Os horários de transição (`19:15`, `20:55`, `21:10`, `22:50`), os slots de grade permitidos e os botões do simulador estão fixos para o período noturno, desconsiderando eventuais cursos matutinos, vespertinos ou horários especiais.

### 3.4. Prazos Padrão e Segredos de Ambiente
- **Onde está fixo:**
  - `backend/src/services/OperationService.ts`: Assume prazo arbitrário de **7 dias corridos** quando não fornecido;
  - `backend/src/services/ScheduleService.ts`: Vigência das grades fixada estaticamente no ano de 2026 (`2026-01-01` a `2026-12-31`);
  - `backend/src/config/env.ts`: Contém fallbacks de senhas e JWT Secrets diretamente no arquivo.

### 3.5. Carga Inicial de Dados (`seed.ts`) vs. Sincronização Acadêmica
- **Onde está fixo:** `backend/prisma/seed.ts`.
- **Problema:** Toda a estrutura de cursos, disciplinas, professores e alocações de Engenharia de Software foi inserida manualmente, dependendo futuramente de conectores ou rotinas de sincronização com o ERP da UNIFIO.

---

## 4. Onde o Código Pode Estar Quebrando (Bugs Latentes e Riscos em Runtime)

Mapeamento de comportamentos anômalos, inconsistências de concorrência ou falhas funcionais presentes na implementação:

### 4.1. Quebra na Seleção de Aulas em Dias Diferentes de Segunda-Feira
- **Localização:** `frontend/src/pages/OperationsAdminPage.tsx` (linhas 62–65) e `backend/src/services/OperationService.ts` (linhas 57–74).
- **Mecanismo da falha:**
  1. No seletor de programação afetada, a requisição foi fixada com `dayOfWeek: 1` (Segunda-feira). Se o coordenador operar em uma Terça ou Quarta-feira, selecionará o `scheduleId` de Segunda-feira.
  2. Caso utilize a opção `"Todas as aulas programadas desta sala no turno"` (`scheduleId: undefined`), o serviço busca **todas as aulas da sala de Segunda a Sexta**. Se a sala de destino possuir qualquer aula agendada em qualquer outro dia da semana, a operação falha com erro `409 Conflict (DESTINATION_CONFLICT)`.

### 4.2. Dessincronia entre o Simulador Temporal e o Relógio Real do Backend
- **Localização:** `App.tsx` (linhas 19–42) e `OperationService.ts` (linhas 39–43, 321, 453).
- **Mecanismo da falha:** O mapa consulta dados com base no timestamp do simulador (`simulatedAt`), enquanto as rotinas de escrita (`releaseImpediment`, `registerOperationalChange`) utilizam `new Date()` (relógio real do servidor).
- **Sintoma:** Ao clicar em `"Liberar e Reverter"` em horário fora da aula (ex: 14:00) enquanto o mapa simula `19:30` daquele mesmo dia, a gravação define `releasedAt = 14:00`. Como a condição de liberação no motor checa `releasedAt <= simulatedAt`, a sala **continua aparecendo como impedida ou inutilizável no mapa**, dando a impressão de que a liberação falhou.

### 4.3. Ambientes Criados no CRUD Não Aparecem no Mapa e Quebram o Foco
- **Localização:** `buildSpatialNodes.ts` e `CAMPUS_BLOCKS_CONFIG` (`mapConfig.ts`).
- **Mecanismo da falha:** O gerador de nós espaciais itera unicamente sobre `RAW_SPATIAL_DEFINITIONS`.
- **Sintoma:** Ao cadastrar uma nova sala no CRUD (ex: Sala 714), ela é salva no PostgreSQL, mas não é desenhada no mapa SVG. Clicar em `"Localizar no Mapa"` na tela de Agenda chama `focusNode('714')`, que resulta em `undefined`, não movendo a câmera e mantendo o card `#room-card` fechado.

### 4.4. Bloqueio Temporário Impede Cadastro de Grade Semestral
- **Localização:** `ScheduleService.ts` (linha 235) e `OccupancyEngineService.ts` (linha 630).
- **Mecanismo da falha:** O método `validateEnvironmentAvailabilityForAllocation` verifica se existe qualquer `Impediment` que colida com o intervalo de vigência da aula (`[2026-01-01, 2026-12-31]`).
- **Sintoma:** Se uma sala estiver em manutenção pontual de 2 dias hoje, nenhum coordenador conseguirá cadastrar uma grade oficial para o semestre inteiro naquela sala, recebendo erro `409 Conflict`.

### 4.5. Inativação de Bloco Ignorada pelo Motor de Ocupação
- **Localização:** `backend/src/services/OccupancyEngineService.ts` (linha 156).
- **Mecanismo da falha:** O motor valida somente `!env.isActive`, sem verificar `floor.block.isActive`. Além disso, a rota de toggle de bloco não está mapeada no router da API.
- **Sintoma:** Ao desativar um bloco inteiro administrativamente, suas salas continuam sendo exibidas como livres ou ocupadas no mapa.

### 4.6. Tratamento Incompleto de Erros do Prisma Causando Falhas 500
- **Localização:** `backend/src/middlewares/error.middleware.ts` (linhas 34–57).
- **Mecanismo da falha:** O middleware intercepta apenas o código `P2002` (unicidade). Códigos comuns como `P2025` (registro não encontrado em update) ou `P2003` (falha de chave estrangeira) caem no handler genérico `500 INTERNAL_SERVER_ERROR`, vazando mensagens internas da infraestrutura na resposta da API.
