# Auditoria de Dívida Técnica (`TECH_DEBT.md`)

> **Escopo deste Documento:** Levantamento técnico elaborado sob a ótica de *Staff Software Engineering* sobre a base de código atual do **UNIFIO Occupancy System**, mapeando: (1) arquivos superdimensionados (`> 250 linhas`) e violações de separação de responsabilidades, (2) fragilidades de responsividade (*mobile vs. desktop*) e (3) dados *hardcoded* que precisam ser migrados para o banco de dados ou integrados ao ERP acadêmico da instituição.

---

## 1. Arquivos Acima de 250 Linhas e Mistura de Responsabilidades

A tabela abaixo lista todos os arquivos de código da aplicação que ultrapassam o limite saudável de **250 linhas**, ordenados por tamanho total, seguidos pelo diagnóstico detalhado do acoplamento entre **Regras de Negócio** e **Interface/Infraestrutura**.

| # | Arquivo | Linhas (Total / Úteis) | Camada | Severidade | Diagnóstico Resumido |
| :- | :--- | :--- | :--- | :---: | :--- |
| 1 | `frontend/src/components/CampusMap2D.tsx` | **2.396** (2.282) | Frontend (UI/SVG) | 🔴 Crítica | *God Component*: mistura banco geoespacial estático, adaptador de domínio, motor de gestos/câmera 2D, desenho SVG do campus e tooltip de hover. |
| 2 | `frontend/src/pages/MapPage.tsx` | **1.270** (1.196) | Frontend (Page) | 🔴 Alta | Concentra 5 regiões de HUD flutuante + busca em memória + regra de negócio do guia do aluno + mutação administrativa. |
| 3 | `frontend/src/pages/HistoryAndCrudPage.tsx` | **954** (898) | Frontend (Page) | 🔴 Alta | Agrupa 3 telas distintas (Timeline de Auditoria, CRUD de Ambientes e 4 formulários de CRUD Acadêmico) com 16 estados locais. |
| 4 | `backend/src/services/OccupancyEngineService.ts` | **709** (629) | Backend (Service) | 🟠 Média-Alta | Acumula máquina de estados de ocupação, filtro textual em memória, cálculo de próxima aula, validador de alocação e formatação de strings/cores de UI. |
| 5 | `backend/prisma/seed.ts` | **671** (624) | Backend (Data) | 🟡 Média-Baixa | Script monolítico procedural com toda a carga institucional, grade horária de 9 termos e cenário operacional ativo. |
| 6 | `frontend/src/pages/OperationsAdminPage.tsx` | **640** (601) | Frontend (Page) | 🟠 Média-Alta | Mistura formulário de 6 etapas, listagem/liberação de impedimentos, revogação de transferências e heurísticas de seleção de sala. |
| 7 | `backend/src/services/OperationService.ts` | **508** (452) | Backend (Service) | 🟠 Média | Acopla resolução de escopo de horários, transação Prisma direta (furando repositórios), formatação de texto de log e disparo WebSocket. |
| 8 | `frontend/src/pages/AgendaPage.tsx` | **382** (359) | Frontend (Page) | 🟡 Média-Baixa | Combina barra de filtros, banners de alerta operacional, agrupamento por slot (`groupedBySlot`) e cards de aula em um único componente. |
| 9 | `backend/src/services/CrudService.ts` | **362** (324) | Backend (Service) | 🟠 Média | Serviço "faz-tudo" para 8 entidades diferentes, acessando `prisma.*` diretamente sem passar pela camada `repositories/`. |
| 10 | `frontend/src/context/AuthContext.tsx` | **349** (324) | Frontend (Context) | 🟠 Média | Acopla provedor global de autenticação/sessão com 195 linhas de marcação JSX do modal `<dialog>` de login e botões de preenchimento rápido. |
| 11 | `frontend/src/types/api.ts` | **338** (317) | Frontend (Types) | 🟢 Baixa | Duplicação manual das interfaces de `backend/src/types/occupancy.types.ts` (ausência de pacote compartilhado no monorepo). |
| 12 | `backend/src/services/ScheduleService.ts` | **337** (306) | Backend (Service) | 🟡 Média-Baixa | Mistura montagem de *Read Model* de agenda (com textos de alerta de UI) e operações de escrita (`createSchedule`, `deactivateSchedule`). |
| 13 | `frontend/src/App.tsx` | **295** (270) | Frontend (Root) | 🟠 Média | Mistura regra de simulação automática de turno (`getDefaultInitialTimestamp`), ciclo de vida do Socket.IO e shell do modal de *overlays*. |
| 14 | `frontend/src/services/api.ts` | **263** (236) | Frontend (Service) | 🟡 Baixa | Centraliza configuração do Axios, persistência de JWT no `localStorage`, parser de erros e todas as 18 chamadas REST em um único arquivo. |

---

### 1.1. Detalhamento do Acoplamento: Regra de Negócio vs. Interface

1. **`CampusMap2D.tsx` (2.396 linhas) — Violação Severa de Responsabilidade Única (SRP):**
   - **Linhas 104–744 (`RAW_SPATIAL_DEFINITIONS`):** 640 linhas de dados geoespaciais estáticos e textos de *fallback* embutidos diretamente no componente visual.
   - **Linhas 746–850 (`buildSpatialNodes`):** Regra de negócio e *ViewModel* que decide como exibir aulas transferidas, bloqueios e próximas aulas (`"Transferida p/ Sala..."`, `"Livre agora • Próx: ..."`).
   - **Linhas 871–1189:** Motor matemático imperativo de matriz de transformação 2D (*pan*, *zoom*, *pinch-to-zoom* com dois dedos).
   - **Linhas 1439–2288:** Mais de 800 linhas de vetores SVG estáticos (estradas, árvores, rotatórias, blocos 1 a 7).
   - **Recomendação Arquitetural:** Extrair os dados do mapa para o banco/JSON externo, mover o controle de câmera para um custom hook (`useSvgPanZoom`), extrair cada bloco/Bolinha para subcomponentes (`<MapBlockGroup />`, `<RoomNodeBolinha />`, `<RoomHoverTooltip />`) e manter o adaptador de domínio isolado.

2. **Regras de Negócio Vazadas para o Frontend (`MapPage.tsx`, `OperationsAdminPage.tsx`, `App.tsx`):**
   - **Cálculo da Aula do Aluno no Cliente (`MapPage.tsx`, linhas 192–237):** O objeto `studentSmartGuide` varre `allEvaluatedEnvironments` no navegador tentando adivinhar qual é a aula atual ou próxima da turma `studentClassGroup`. Se uma turma tiver duas salas ou se o aluno quiser saber sua próxima aula em outro dia, a lógica falha. Isso deveria vir pronto de um endpoint dedicado do backend (ex: `GET /api/v1/students/my-current-lesson?classGroup=...`).
   - **Reimplementação da Busca Textual no Cliente (`MapPage.tsx`, linhas 143–180):** O filtro `searchDropdownResults` reimplementa no frontend exatamente a mesma regra de busca textual já existente em `OccupancyEngineService.evaluateAllEnvironments` (linhas 46–80 do backend).
   - **Bug de Regra de Negócio no Formulário de Operações (`OperationsAdminPage.tsx`, linhas 62–65):** Para listar as aulas da sala de origem no passo `"2. Programação Afetada na Sala de Origem"`, o componente faz `fetchSchedulesAgenda({ dayOfWeek: 1, at: simulatedAt })` — fixando `dayOfWeek: 1` (Segunda-feira). Quando a coordenação abre a tela na Terça, Quarta, Quinta ou Sexta-feira, o `<select>` exibe as aulas de Segunda-feira daquela sala.
   - **Simulador Forçado no Cliente (`App.tsx`, linhas 19–42):** A função `getDefaultInitialTimestamp()` verifica se o relógio atual está fora da janela `19:15–22:50` e, caso positivo, força silenciosamente o estado `simulatedAt` para `YYYY-MM-DDT19:30:00-03:00`. Isso mascara o estado real das salas durante o dia ("Modo Agora" inicia desligado sem aviso claro ao usuário).

3. **Quebra da Arquitetura em Camadas no Backend (`Services` vs. `Repositories` vs. `UI`):**
   - Em `SPEC_UNIFIO.md`, a diretriz #2 exige separação estrita entre `Controllers`, `Services` e `Repositories`. Contudo, `CrudService.ts`, `OperationService.ts` e `ScheduleService.ts` importam `prisma` diretamente de `../config/prisma` e executam queries e transações complexas (`prisma.impediment.findMany`, `prisma.operationalChange.create`, etc.) ignorando a camada `repositories/`.
   - O `OccupancyEngineService.ts` retorna cores hexadecimais de interface (`#22c55e`, `#3b82f6`, `#eab308`, `#6b7280`, `#ef4444`) e frases formatadas para a UI (`formattedNotice`), acoplando o motor de domínio ao tema visual do frontend.

---

## 2. Pontos Frágeis de Responsividade (Mobile vs. Desktop)

A interface principal (`MapPage.tsx` + `CampusMap2D.tsx`) utiliza múltiplos painéis `fixed` sobrepostos ao canvas `100vw x 100vh`. Em telas pequenas (`< 768px`) e dispositivos *touch*, existem **6 pontos críticos de fragilidade**:

### 2.1. Colisão e Sobreposição de Painéis Flutuantes em Telas Mobile (`MapPage.tsx`)
Não há orquestração de *layout* (como *Bottom Sheet* unificado ou exclusão mútua) entre os elementos `fixed` no mobile:
- **Barra Superior (`<header>`, linha 337):** Posicionada em `fixed top-3.5 inset-x-0 z-40` (~110px de altura).
- **Card Inteligente do Aluno (`<aside>`, linha 765):** Posicionado em `fixed top-28 right-4 z-30 w-80 max-w-[calc(100vw-2rem)]` (~200px de altura quando aberto).
- **Card de Detalhes da Sala (`#room-card`, linha 961):** Posicionado em `fixed bottom-4 left-4 w-[calc(100%-2rem)] md:w-96 z-40` com `max-h-[78vh]`.
- **Impacto Mobile:** Em um smartphone (ex: `375x667` ou `390x844`), quando o usuário seleciona uma sala:
  1. O `#room-card` sobe ocupando até `78vh` e **passa por cima** do `studentSmartGuide` (`z-30`) e dos botões de zoom (`z-30` em `bottom-24 right-4`), tornando os controles de zoom inacessíveis e obstruindo quase 100% do mapa.
  2. O toast de atualização em tempo real (`App.tsx`, linha 120, `fixed bottom-4 z-50`) renderiza exatamente em cima dos botões de ação ("Como Chegar") do `#room-card`.

### 2.2. Tooltip de Hover "Preso" em Dispositivos Touch (`CampusMap2D.tsx`)
- Nas linhas 1259–1262, cada bolinha de sala usa `onMouseEnter={() => handleBolinhaMouseEnter(code)}` e `onMouseLeave`.
- **Impacto Mobile:** Em navegadores mobile (iOS Safari / Chrome Android), tocar em uma bolinha dispara o evento sintético `mouseenter` seguido de `click`, mas **não dispara `mouseleave`**. Como resultado, o card flutuante de *hover* (`role="tooltip"`, `z-50`, `w-72`, linhas 2293–2390) fica **preso na tela simultaneamente com o `#room-card` (`z-40`)**, poluindo a visão até que o usuário arraste o mapa.
- Além disso, a posição `screenX / screenY` do tooltip é calculada no instante do `onMouseEnter` (linha 1222), antes da animação de `focusNode(code)` (`0.55s`) mover o mapa — fazendo o tooltip apontar para uma coordenada antiga onde a bolinha não está mais.

### 2.3. Reset Indevido da Câmera ao Abrir o Teclado Virtual no Celular (`CampusMap2D.tsx`)
- Nas linhas 1010–1015:
  ```ts
  const handleResize = () => recenterCampus();
  window.addEventListener('resize', handleResize);
  ```
- **Impacto Mobile:** Nos navegadores mobile, focar no `<input type="search">` da barra superior abre o teclado virtual do sistema operacional, o que reduz `window.innerHeight` e dispara o evento `resize`. Isso executa `recenterCampus()` imediatamente, **perdendo o zoom e a posição onde o usuário estava navegando no mapa**.

### 2.4. Legenda de Cores Oculta em Smartphones e Tablets (`MapPage.tsx`)
- Na linha 1250, a legenda de status (`Em Aula / Ocupado`, `Disponível / Livre`, `Impedido / Transferido`, `Inutilizável`) possui a classe `hidden lg:flex`.
- **Impacto Mobile/Tablet:** Em qualquer tela menor que `1024px` (todos os celulares e tablets em modo retrato), o usuário não possui nenhuma legenda explicando o significado das cores das bolinhas no mapa.

### 2.5. Alvos de Toque Pequenos e Navegação Oculta nos Modais (`MapPage.tsx` e `App.tsx`)
- Na barra superior (`MapPage.tsx`, linhas 407–503), o input de busca divide espaço na mesma linha (`flex items-center gap-2`) com 5 botões (`Simulador`, `Agenda`, `Operações`, `Histórico`, `Entrar/Sair`). Em telas `< 640px`, os rótulos somem (`hidden sm:inline`), restando apenas ícones compactos (`px-2.5 py-2.5`, ~36px) sem descrição textual visível, e o botão `📍 UNIFIO` de recentralização desaparece (`hidden sm:flex`).
- No cabeçalho dos modais (`App.tsx`, linha 214), a barra rápida para alternar entre `Agenda`, `Operações` e `Histórico & CRUD` usa `hidden md:flex`. No celular, o usuário é obrigado a fechar o modal atual, voltar ao mapa e clicar em outro ícone do topo.

### 2.6. Enquadramento de Rotas com Escala Fixa (`CampusMap2D.tsx`)
- Na função `traceRouteToNode` (linhas 979–994), a câmera aplica uma escala estática (`scale = screenW < 768 ? 0.5 : 0.72`) centralizada na média simples entre a Portaria (`1465, 1170`) e a sala de destino.
- **Impacto Mobile:** Em telas estreitas na vertical (ex: `360px` de largura), rotas longas no eixo horizontal/diagonal (como Portaria `[1465, 1170]` até o Bloco 6 `[465, 1245]` ou LASP `[830, 265]`) ultrapassam a largura da tela em `scale = 0.5`, cortando o início ou o fim do trajeto animado.

---

## 3. Dados "Hardcoded" que Precisarão Vir de uma API / Banco de Dados Real

Para que o sistema deixe de ser um MVP focado exclusivamente na grade estática de Engenharia de Software e opere como uma plataforma institucional da UNIFIO integrada ao sistema acadêmico da faculdade, os seguintes dados fixos no código precisam ser dinamizados:

### 3.1. Geometria do Mapa, Coordenadas de Salas e Ambientes Não-Acadêmicos
- **Onde está fixo:** `frontend/src/components/CampusMap2D.tsx` (`RAW_SPATIAL_DEFINITIONS`, linhas 104–744, e grupos SVG nas linhas 1810–2272).
- **O problema real:**
  1. Embora a tabela `environments` no PostgreSQL (`backend/prisma/schema.prisma`, linha 88) possua a coluna `mapPosition Json?`, **o frontend ignora completamente `env.mapPosition`**.
  2. Se um administrador cadastrar uma nova sala pela tela de CRUD (`HistoryAndCrudPage.tsx`, ex: Sala `714`), ela é salva no PostgreSQL e retornada pela API `/api/v1/environments/occupancy`, **mas jamais é renderizada no Mapa 2D**, pois `buildSpatialNodes` itera exclusivamente sobre a constante hardcoded `RAW_SPATIAL_DEFINITIONS`.
  3. **11 pontos do campus** (`b1-sec`, `b3-anfiteatro`, `b3-apoio`, `b4-biblio`, `b4-402`, `b5-lab`, `b5-502`, `giovanelli`, `b6-odonto`, `b6-602`, `lasp`) estão chumbados no array `RAW_SPATIAL_DEFINITIONS` com `isAcademicBackendRoom: false`, status fixo (`OCCUPIED` ou `FREE`), horários e docentes fictícios no código TypeScript, sem registro no banco de dados.
- **Como deve funcionar em produção:**
  - Os blocos (`Block`) devem persistir suas coordenadas/dimensões SVG (`originX`, `originY`, `rotationDeg`, `width`, `height`, `theme`) no banco de dados.
  - Cada ambiente (`Environment`) deve armazenar em `mapPosition` suas coordenadas locais (`localX`, `localY`), tempo estimado de caminhada (`walkTime`) e *waypoints* de rota (`routeWaypoints`), permitindo que qualquer sala criada no CRUD apareça imediatamente no mapa.

### 3.2. Lista de Turmas (`OFFICIAL_CLASS_GROUPS`) e Credenciais de Demonstração no Login
- **Onde está fixo:** `frontend/src/context/AuthContext.tsx` (linhas 21–31, 53–60, 189–236, 262).
- **O problema real:**
  1. A constante `OFFICIAL_CLASS_GROUPS` lista manualmente 9 turmas (`'2º Termo A'` a `'8º Termo'`). Tanto o seletor de turma do cabeçalho (`MapPage.tsx`, linha 654) quanto o modal de login consomem essa constante estática em vez de consultar os dados de `GET /api/v1/academic/catalog` (`catalog.classGroups`). Novas turmas criadas via `POST /api/v1/class-groups` não aparecem para os alunos.
  2. O `AuthContext` inicializa os *inputs* de login preenchidos com `aluno.es@unifio.edu.br` e a senha em texto plano `Unifio@2026`, além de exibir 3 botões de preenchimento rápido de credenciais e condicionar a exibição do seletor de turma no modal ao e-mail literal `email === 'aluno.es@unifio.edu.br'`.
- **Como deve funcionar em produção:**
  - As turmas e cursos devem ser carregados dinamicamente da API (`/api/v1/academic/catalog`), vinculados à matrícula do aluno autenticado via SSO/Portal Acadêmico da UNIFIO, removendo senhas hardcoded do bundle de produção.

### 3.3. Turnos Letivos, Horários de Transição e Janelas de Calendário Acadêmico
- **Onde está fixo:**
  - `backend/src/websocket/shiftScheduler.ts` (linhas 13–33): `SHIFT_TRANSITION_TIMES` possui apenas 4 horários noturnos fixos (`19:15`, `20:55`, `21:10`, `22:50`).
  - `frontend/src/pages/HistoryAndCrudPage.tsx` (linhas 60–62, 747–758): O formulário de alocação de aulas (`Schedule`) restringe o `<select>` de horários apenas a `'19:15-20:55'` e `'21:10-22:50'` e os dias da semana de Segunda a Sexta (`1..5`).
  - `frontend/src/pages/MapPage.tsx` (linhas 553–598 e 292–308): Os botões de *preset* do simulador (`19:30`, `21:00`, `21:30`, `23:00`) e os chips de blocos (`FILTER_CHIPS` de `Bloco 1` a `Bloco 7`) estão fixos no código.
  - `backend/src/services/ScheduleService.ts` (linhas 231–236): As datas de vigência padrão da grade oficial estão chumbadas no ano de 2026 (`2026-01-01` a `2026-12-31`).
- **Como deve funcionar em produção:**
  - Deve existir uma entidade/tabela de **Período Letivo (`AcademicPeriod`)** e **Faixas de Horário por Turno (`TimeSlot` — Matutino, Vespertino, Noturno, Sábado)** no banco de dados, alimentando tanto o `shiftScheduler` no backend quanto os seletores e *chips* no frontend.

### 3.4. Valores Padrão e Fallbacks em Operações Administrativas e Configuração
- **Onde está fixo:**
  - `frontend/src/pages/OperationsAdminPage.tsx`: Inicializa o campo `reason` com `'Manutenção no projetor'` (linha 51) e prioriza as salas `'208'`, `'709'` e `'210'` nos `useEffect` de inicialização (linhas 88–90 e 114). Além disso, o formulário não expõe campos para `startsAt` e `endsAt`.
  - `backend/src/services/OperationService.ts` (linhas 40–43): Quando `startsAt` e `endsAt` não são enviados pelo frontend, assume uma validade arbitrária de **7 dias corridos** (`now + 7 * 24 * 60 * 60 * 1000`), fazendo com que uma transferência pontual de uma noite afete a sala durante toda a semana seguinte caso não seja revogada manualmente.
  - `backend/src/config/env.ts` (linhas 7–12): Contém *fallbacks* de credenciais de banco (`unifio_secret_2026`) e segredo JWT (`unifio_occupancy_jwt_super_secret_key_2026`) diretamente no código-fonte. Em produção, a ausência de `DATABASE_URL` ou `JWT_SECRET` deve abortar a inicialização (*fail-fast* via Zod).

### 3.5. Carga Institucional Estática (`backend/prisma/seed.ts`) vs. Integração ERP UNIFIO
- **Onde está fixo:** `backend/prisma/seed.ts` (linhas 73–594).
- **O problema real:** Os 4 blocos acadêmicos, 7 andares, 12 ambientes, 1 curso, 9 turmas, 17 professores, 22 disciplinas e ~70 alocações de horário do curso de Engenharia de Software foram transcritos manualmente do PDF semestral da faculdade para o arquivo `seed.ts`.
- **Como deve funcionar em produção:** O backend precisa de um serviço/adaptador de sincronização (`AcademicErpSyncService`) ou *webhooks*/importador estruturado para consumir o catálogo de cursos, docentes, turmas, matrículas e grade semestral diretamente do ERP Acadêmico da UNIFIO.

