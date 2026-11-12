# Arquitetura do Sistema — UNIFIO Occupancy System

> **Escopo deste Documento:** Auditoria e especificação arquitetural completa do repositório (`MVP de Gerenciamento e Visualização da Ocupação de Ambientes Acadêmicos — UNIFIO`), detalhando:
> 1. A **stack tecnológica exata** utilizada hoje (infraestrutura, containerização, banco, backend e frontend);
> 2. A **organização atual de pastas e árvore de componentes** após as modularizações das camadas de mapa e CRUD;
> 3. O **funcionamento da renderização espacial 2D** (blocos, salas, modais/painéis de detalhes) e o **fluxo de dados ponta a ponta**.

---

## 1. Stack Tecnológica Atual

O sistema adota uma arquitetura **monorepo modular** composta por dois pacotes principais (`/backend` e `/frontend`), orquestrados em contêineres Docker isolados com proxy reverso Nginx e banco de dados PostgreSQL.

### 1.1. Infraestrutura, Containerização e Banco de Dados

| Camada | Tecnologia / Versão | Configuração e Papel no Sistema |
| :--- | :--- | :--- |
| **Banco Relacional** | **PostgreSQL 16** (`postgres:16-alpine`) | Persistência transacional configurada no `docker-compose.yml` (`unifio-mapa-db`). Porta `5432` exposta exclusivamente na rede interna (`unifio-internal`). Timezone nativo `TZ: America/Sao_Paulo` com volume persistente `postgres_data`. |
| **ORM & Migrations** | **Prisma ORM** (`^6.5.0`) | Mapeamento objeto-relacional (`backend/prisma/schema.prisma` com 12 models relacionais e 5 enums), geração de tipos estáticos (`@prisma/client`) e script de carga inicial institucional (`backend/prisma/seed.ts`). |
| **Containerização** | **Docker & Docker Compose** (Multi-Stage) | `Dockerfile` estruturado em 4 estágios (`frontend-build`, `backend-build`, `api` e `web`). `docker-compose.yml` orquestra três serviços: `unifio-mapa-web` (porta `8080:80`), `unifio-mapa-api` (porta interna `3333`) e `unifio-mapa-db`. |
| **Proxy Reverso & Web Server** | **Nginx Stable Alpine** (`nginx:stable-alpine`) | Em `nginx.conf`: serve a SPA React com roteamento interno (`try_files $uri $uri/ /index.html`), compressão Gzip (nível 6), cache imutável de 1 ano para `/assets/*`, cache de 30 dias para mídia e faz proxy reverso de `/api/` e `/socket.io/` para `http://unifio-mapa-api:3333`. |
| **Topologia de Redes** | **Docker Networks** (`proxy-network` + `unifio-internal`) | `unifio-internal` (bridge privada para API e DB) e `proxy-network` (rede externa para integração com Nginx Proxy Manager / Cloudflare Tunnels). |

### 1.2. Backend (`/backend`)

| Categoria | Pacote / Versão | Utilização Atual |
| :--- | :--- | :--- |
| **Runtime & Linguagem** | **Node.js 22** + **TypeScript** (`^5.7.3`) | Compilação `ES2022` / `CommonJS` com `strict: true` (`backend/tsconfig.json`). Em desenvolvimento roda via `tsx watch` (`^4.19.3`); em produção executa código compilado em `dist/src/server.js`. |
| **Framework HTTP** | **Express** (`^4.21.2`) + **CORS** (`^2.8.5`) | API REST sob o prefixo `/api/v1` (`backend/src/app.ts` e `backend/src/routes/index.ts`) com tratamento centralizado de exceções (`error.middleware.ts`). |
| **Tempo Real (WebSockets)** | **Socket.IO** (`^4.8.1`) | Integrado ao `http.Server` nativo em `backend/src/websocket/socket.ts`, emitindo os eventos `occupancy:connected` e `occupancy:updated`. |
| **Agendador Temporal** | **Polling Nativo (`setInterval`)** | Em `backend/src/websocket/shiftScheduler.ts`: monitora a cada `15s` o relógio no fuso `America/Sao_Paulo` para acionar as viradas automáticas de turno (`19:15`, `20:55`, `21:10`, `22:50`), persistindo `AuditHistory` (`AUTOMATIC_ENGINE`) e disparando broadcast via WebSocket. |
| **Validação de Contratos** | **Zod** (`^3.24.2`) | Validação de esquemas e *payloads* nos controladores (`AuthController`, `CrudController`, `OperationController`, `ScheduleController`). |
| **Autenticação & Segurança** | **jsonwebtoken** (`^9.0.2`) + **bcryptjs** (`^2.4.3`) | Autenticação *stateless* via Bearer JWT (`exp: 12h`), hash de senhas (*salt rounds = 10*) e filtros de rota `authenticate` e `requireAdmin`. |

### 1.3. Frontend (`/frontend`)

| Categoria | Pacote / Versão | Utilização Atual |
| :--- | :--- | :--- |
| **Biblioteca UI & Bundler** | **React** (`^18.3.1`) + **Vite** (`^6.1.0`) | SPA React 18 baseada em TypeScript (`strict: true`) empacotada via `@vitejs/plugin-react` (`^4.3.4`). |
| **Estilização** | **TailwindCSS** (`^3.4.17`) + **CSS Nativo** | Utilitários Tailwind com paleta temática institucional (`unifio.*` e `occupancy.*` em `tailwind.config.js`), PostCSS/Autoprefixer e animações CSS/SVG personalizadas (`pulse-ring`, `dash`, `.smooth-transition`) em `src/index.css`. |
| **Iconografia** | **Lucide React** (`^0.475.0`) | Ícones vetoriais em toda a interface (barra superior, filtros, tooltips, cards de detalhes, timeline e painéis administrativos). |
| **Estado de Servidor (Cache)** | **TanStack React Query** (`^5.66.0`) | Gerenciamento de dados assíncronos (`staleTime: 10_000ms`, `retry: 1`, `refetchOnWindowFocus: false`), com chaves de cache: `['occupancy', ...]`, `['agenda', ...]`, `['active-operations']`, `['audit-history', ...]`, `['blocks']` e `['academic-catalog']`. |
| **Cliente HTTP** | **Axios** (`^1.7.9`) | Instância centralizada (`apiClient` em `src/services/api.ts`) com interceptor de requisição para anexar automaticamente o cabeçalho `Authorization: Bearer <token>`. |
| **Tempo Real (Client)** | **Socket.IO Client** (`^4.8.1`) | Conexão singleton em `src/services/socket.ts` escutada em `App.tsx` para invalidar as *queries* do TanStack Query sempre que o evento `occupancy:updated` é recebido. |
| **Estado Local / Sessão** | **React Context API + `localStorage`** | `AuthContext.tsx` gerencia a sessão do usuário (`unifio_occupancy_jwt`), a turma padrão selecionada pelo estudante (`unifio_student_class_group`) e o modal `<dialog>` de login. **Não há biblioteca de rotas URL** (ex: `react-router-dom`); a navegação para telas secundárias ocorre via estado `activeOverlay` (`'AGENDA' | 'OPERATIONS' | 'HISTORY_CRUD' | null`) em `App.tsx`. |

---

## 2. Organização de Pastas e Árvore de Componentes

### 2.1. Estrutura Atual de Diretórios do Repositório

```text
ProjetoIntegrador/
├── Dockerfile                                # Build multi-stage (frontend-build, backend-build, api, web)
├── docker-compose.yml                        # Orquestração de 3 serviços: unifio-mapa-web, api e db
├── nginx.conf                                # Configuração do Nginx (SPA fallback, Gzip, cache e proxy)
├── AGENTS.md                                 # Diretrizes de arquitetura, limites de linhas e comandos
├── README.md                                 # Instruções de setup, execução e credenciais padrão
├── .dockerignore                             # Exclusões de build Docker
├── .env.example                              # Variáveis de ambiente de exemplo
├── docs/                                     # Documentação viva do sistema
│   ├── ARCHITECTURE.md                       # Stack, estrutura e fluxo de dados
│   ├── DOMAIN.md                             # Modelo relacional, regras e DTOs de domínio
│   └── TECH_DEBT.md                          # Auditoria de débitos técnicos, riscos e bugs
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma                     # 12 modelos relacionais e 5 enums no PostgreSQL
│   │   └── seed.ts                           # Carga oficial de Engenharia de Software UNIFIO
│   └── src/
│       ├── config/
│       │   ├── env.ts                        # Configurações de ambiente e segredos
│       │   └── prisma.ts                     # Instância singleton do PrismaClient
│       ├── controllers/                      # Camada HTTP e validação via Zod
│       │   ├── AuditController.ts
│       │   ├── AuthController.ts
│       │   ├── CrudController.ts
│       │   ├── OccupancyController.ts
│       │   ├── OperationController.ts
│       │   └── ScheduleController.ts
│       ├── middlewares/
│       │   ├── auth.middleware.ts            # Validação de JWT e RBAC (requireAdmin)
│       │   └── error.middleware.ts           # Tratamento global de erros
│       ├── repositories/                     # Consultas Prisma com projeções e includes
│       │   ├── audit.repository.ts
│       │   ├── environment.repository.ts
│       │   ├── schedule.repository.ts
│       │   └── user.repository.ts
│       ├── routes/
│       │   └── index.ts                      # Centralização de endpoints sob /api/v1
│       ├── services/                         # Regras de negócio e transações
│       │   ├── AuthService.ts
│       │   ├── CrudService.ts
│       │   ├── OccupancyEngineService.ts     # Motor de ocupação (6 níveis de precedência)
│       │   ├── OperationService.ts           # Registro transacional de alterações operacionais
│       │   └── ScheduleService.ts            # Consulta de agenda e alocações de grade
│       ├── types/
│       │   └── occupancy.types.ts            # DTOs tipados do Motor de Ocupação
│       ├── utils/
│       │   ├── errors.ts                     # Classe AppError padronizada
│       │   └── timezone.ts                   # Utilitários de fuso horário America/Sao_Paulo
│       ├── websocket/
│       │   ├── shiftScheduler.ts             # Monitoramento de virada de horários (15s)
│       │   └── socket.ts                     # Servidor Socket.IO e emissão de eventos
│       ├── app.ts                            # Montagem do Express, CORS e rotas
│       └── server.ts                         # Inicialização do servidor HTTP, WebSocket e Scheduler
└── frontend/
    └── src/
        ├── components/
        │   ├── CampusMap2D.tsx               # Container principal do mapa SVG 2D e rotas
        │   ├── history-crud/                 # Painel modular de Auditoria e CRUDs (US51)
        │   │   ├── index.ts                  # Barrel export do módulo
        │   │   ├── historyCrudConstants.ts   # Constantes, tipos e abas
        │   │   ├── useHistoryAndCrud.ts      # Hook de queries e mutações administrativas
        │   │   ├── AuditTimelineTab.tsx      # Sub-aba da Linha do Tempo Auditável
        │   │   ├── EnvironmentsCrudTab.tsx   # Sub-aba de Estrutura Física & Salas
        │   │   ├── AcademicCrudTab.tsx       # Sub-aba container de Cadastros Acadêmicos
        │   │   ├── OfficialScheduleAllocationForm.tsx # Formulário de alocação de grade
        │   │   └── AcademicCatalogForms.tsx  # Formulários de Docente, Disciplina e Vínculo
        │   └── map/                          # Subcomponentes e hooks modulares do Mapa e HUD
        │       ├── index.ts                  # Barrel export do mapa
        │       ├── useMapPanZoom.ts          # Hook de câmera imperativa (pan, zoom, pinch)
        │       ├── useMapSearchAndGuide.ts   # Hook de busca instantânea e Guia do Aluno
        │       ├── MapSvgDefs.tsx            # Definições SVG (gradientes, filtros, sombras)
        │       ├── MapBaseTerrainLayer.tsx   # Camada de vias, BR-153, portaria e áreas verdes
        │       ├── MapBlocksLayer.tsx        # Camada vetorial dos blocos rotacionados
        │       ├── MapRoomNode.tsx           # Bolinhas interativas das salas e status
        │       ├── MapHoverTooltip.tsx       # Tooltip flutuante no hover (desktop)
        │       ├── MapFloatingHeader.tsx     # Barra superior com busca, filtros e simulador
        │       ├── MapHeaderQuickActions.tsx # Botões de acesso rápido da barra superior
        │       ├── MapTimeSimulatorPopover.tsx # Popover de simulação temporal
        │       ├── MapFilterBar.tsx          # Seletor de turma e chips de filtros
        │       ├── MapSearchDropdown.tsx     # Dropdown de busca com foco direto
        │       ├── MapStudentGuideCard.tsx   # Card flutuante de aula atual/próxima
        │       ├── MapZoomControls.tsx       # Botões flutuantes de controle de zoom
        │       ├── MapRoomDetailsCard.tsx    # Card lateral com informações detalhadas da sala
        │       ├── MapRoomChangesAccordion.tsx # Acordeão de alterações operacionais ativas
        │       └── MapStatusLegend.tsx       # Legenda de cores dos status físicos
        ├── constants/
        │   ├── mapConfig.ts                  # Geometria dos blocos, vias, câmera e chips
        │   ├── spatialDefinitions.ts         # Re-export de compatibilidade
        │   └── spatial/                      # Catálogo geoespacial modularizado
        │       ├── index.ts                  # Barrel export do módulo espacial
        │       ├── spatialTypes.ts           # Tipagens espaciais e função toWorldCoords()
        │       ├── centralBlocksRooms.ts     # Salas dos Blocos 1, 2 e 3
        │       ├── campusContextRooms.ts     # Salas dos Blocos 4, 5, 6, LASP e Giovanelli
        │       ├── block7Rooms.ts            # Salas do Bloco 7
        │       ├── rawSpatialCatalog.ts      # Agregador estático RAW_SPATIAL_DEFINITIONS
        │       └── buildSpatialNodes.ts      # Fusão dos dados da API com catálogo estático
        ├── context/
        │   └── AuthContext.tsx               # Contexto de autenticação e modal de login
        ├── pages/
        │   ├── MapPage.tsx                   # View principal do mapa em tela cheia com HUD
        │   ├── AgendaPage.tsx                # Painel Minha Agenda (por dia, turma e docente)
        │   ├── OperationsAdminPage.tsx       # Painel de Transferências e Impedimentos
        │   └── HistoryAndCrudPage.tsx        # Painel de Auditoria e CRUDs Estruturais
        ├── services/
        │   ├── api.ts                        # Cliente Axios e rotas REST tipadas
        │   └── socket.ts                     # Conexão singleton com Socket.IO
        ├── types/
        │   └── api.ts                        # DTOs e tipagens compartilhadas no frontend
        ├── App.tsx                           # AppShell, listener WebSocket e overlays
        ├── main.tsx                          # Bootstrap da aplicação React e QueryClient
        └── index.css                         # Diretivas Tailwind e animações CSS personalizadas
```

---

### 2.2. Árvore de Componentes e Hierarquia de Execução

Abaixo é apresentada a hierarquia real dos componentes React a partir de `src/main.tsx`:

```mermaid
flowchart TD
    Main["main.tsx (QueryClientProvider)"] --> App["App.tsx (AppShell + WebSocket Listener)"]
    App --> Auth["context/AuthContext.tsx (AuthProvider)"]
    Auth --> LoginDialog["<dialog> Modal de Login (Nativo)"]
    Auth --> AppShell["Container do App (Layout Base)"]

    AppShell --> RealtimeToast["Toast de Atualização em Tempo Real (Socket.IO)"]
    AppShell --> MapPage["pages/MapPage.tsx (View Principal)"]
    AppShell --> OverlayModal["Modal Overlay (activeOverlay !== null)"]

    MapPage -.->|utiliza| HookSearch["map/useMapSearchAndGuide.ts"]
    MapPage --> CampusMap2D["components/CampusMap2D.tsx"]
    MapPage --> MapFloatingHeader["map/MapFloatingHeader.tsx"]
    MapPage --> MapStudentGuideCard["map/MapStudentGuideCard.tsx"]
    MapPage --> MapZoomControls["map/MapZoomControls.tsx"]
    MapPage --> MapRoomDetailsCard["map/MapRoomDetailsCard.tsx (#room-card)"]
    MapPage --> MapStatusLegend["map/MapStatusLegend.tsx"]

    CampusMap2D -.->|utiliza| HookPanZoom["map/useMapPanZoom.ts"]
    CampusMap2D --> MapSvgDefs["map/MapSvgDefs.tsx"]
    CampusMap2D --> MapBaseTerrainLayer["map/MapBaseTerrainLayer.tsx"]
    CampusMap2D --> MapBlocksLayer["map/MapBlocksLayer.tsx"]
    CampusMap2D --> RoutePath["<path id='svg-route-path'> (Rota Animada)"]
    CampusMap2D --> MapHoverTooltip["map/MapHoverTooltip.tsx"]

    MapBlocksLayer --> MapRoomNode["map/MapRoomNode.tsx (Bolinhas das Salas)"]

    MapFloatingHeader --> MapHeaderQuickActions["map/MapHeaderQuickActions.tsx"]
    MapFloatingHeader --> MapTimeSimulatorPopover["map/MapTimeSimulatorPopover.tsx"]
    MapFloatingHeader --> MapFilterBar["map/MapFilterBar.tsx"]
    MapFloatingHeader --> MapSearchDropdown["map/MapSearchDropdown.tsx"]

    MapRoomDetailsCard --> MapRoomChangesAccordion["map/MapRoomChangesAccordion.tsx"]

    OverlayModal -->|activeOverlay === 'AGENDA'| AgendaPage["pages/AgendaPage.tsx"]
    OverlayModal -->|activeOverlay === 'OPERATIONS'| OperationsAdminPage["pages/OperationsAdminPage.tsx"]
    OverlayModal -->|activeOverlay === 'HISTORY_CRUD'| HistoryAndCrudPage["pages/HistoryAndCrudPage.tsx"]

    HistoryAndCrudPage -->|Aba 'AUDIT'| AuditTab["AuditTimelineTab.tsx"]
    HistoryAndCrudPage -->|Aba 'ENVIRONMENTS'| EnvTab["EnvironmentsCrudTab.tsx"]
    HistoryAndCrudPage -->|Aba 'ACADEMIC'| AcadTab["AcademicCrudTab.tsx"]
    AcadTab --> ScheduleForm["OfficialScheduleAllocationForm.tsx"]
    AcadTab --> CatalogForms["AcademicCatalogForms.tsx"]
```

---

## 3. Funcionamento da Visualização Acadêmica e Fluxo de Dados

### 3.1. Renderização Espacial 2D (`CampusMap2D.tsx` e Subcomponentes)

A visualização espacial adota o padrão **Canvas SVG em Tela Cheia com Camadas Desacopladas e HUD Flutuante**:

1. **Câmera Imperativa e Viewport SVG (`useMapPanZoom.ts`):**
   - O componente `CampusMap2D` renderiza `<svg id="campus-svg">` com o grupo principal `<g id="map-viewport" ref={viewportRef}>`.
   - Para garantir 60fps durante arrasto (*pan*) e pinça (*pinch-to-zoom*) em dispositivos móveis, o hook `useMapPanZoom` não salva coordenadas em estados React reativos a cada pixel de movimento; ele armazena a matriz em um `useRef` e injeta diretamente no estilo DOM (`transform: translate(Xpx, Ypx) scale(S)`).
   - O hook expõe via `useImperativeHandle` os métodos: `focusNode(code)`, `recenterCampus()`, `zoomIn()`, `zoomOut()`, `traceRouteToNode(code)` e `clearRoute()`.

2. **Geometria dos Blocos e Rotação Trigonométrica (`spatialTypes.ts` + `toWorldCoords`):**
   - Cada bloco (`CAMPUS_BLOCKS_CONFIG` em `mapConfig.ts`) possui origem global `[bx, by]` e ângulo de rotação `deg` (ex: Bloco 1 com `rotation: -18°`).
   - Cada sala é posicionada inicialmente em coordenadas locais `[lx, ly]` relativas ao bloco.
   - A função `toWorldCoords(bx, by, deg, lx, ly)` converte trigonometricamente o ponto local para o sistema de coordenadas global do SVG:
     $$\text{rad} = \text{deg} \times \frac{\pi}{180}$$
     $$\text{targetX} = bx + lx \cdot \cos(\text{rad}) - ly \cdot \sin(\text{rad})$$
     $$\text{targetY} = by + lx \cdot \sin(\text{rad}) + ly \cdot \cos(\text{rad})$$
   - Essas coordenadas globais são utilizadas para centralizar o foco da câmera e traçar as rotas desde a portaria (`#main-entrance` em `[1465, 1170]`).

3. **Nós Interativos das Salas (`MapRoomNode.tsx`):**
   - Cada sala é renderizada com um círculo invisível alargado (`r=28`) para atingir a área mínima de toque mobile (evitando cliques acidentais).
   - O anel visual (`r=16`) adota a cor correspondente ao status calculado pelo backend:
     - **Verde (`#22c55e` - `FREE`):** Sala disponível.
     - **Azul (`#3b82f6` - `OCCUPIED`):** Sala em aula (oficial ou transferida).
     - **Amarelo (`#eab308` - `BLOCKED`):** Sala temporariamente impedida.
     - **Vermelho (`#ef4444` - `UNUSABLE`):** Sala inutilizável.
     - **Cinza (`#6b7280` - `INACTIVE`):** Sala inativada administrativamente.
   - O código numérico da sala (ex: `208`) recebe contra-rotação automática (`rotate(-deg)`) para permanecer sempre na horizontal e legível.
   - Apresenta anéis pulsantes animados (`pulse-ring`) quando selecionada ou quando é o destino da turma do aluno logado (`isStudentTarget`).

4. **Painéis de Detalhes e HUD Flutuante:**
   - **`MapFloatingHeader.tsx`:** Abriga a busca instantânea com teclado, o simulador temporal com *presets* e os chips de filtro por status e bloco.
   - **`MapStudentGuideCard.tsx`:** Detecta automaticamente a aula atual ou próxima da turma selecionada e exibe card flutuante com ações rápidas para focar a sala ou traçar rota.
   - **`MapRoomDetailsCard.tsx` (`#room-card`):** Painel ancorado no canto inferior que desliza ao selecionar qualquer sala, detalhando capacidade, tipo, disciplina, professor, horários, botão "Como Chegar" e acordeão de transferências/liberações administrativas.
   - **Modais Overlays (`App.tsx`):** As telas de **Agenda**, **Operações Administrativas** e **Histórico & CRUD** abrem como modais com fundo translúcido sobre o mapa, permitindo retorno imediato ou salto direto para focar qualquer sala inspecionada.

---

### 3.2. Fluxo de Dados Ponta a Ponta (Leitura, Escrita e Tempo Real)

```mermaid
sequenceDiagram
    autonumber
    actor Usuario as Aluno / Docente / Admin
    participant UI as Frontend React (MapPage + Hooks)
    participant Query as TanStack React Query (Cache)
    participant API as Backend API (Express + Middlewares)
    participant Engine as OccupancyEngineService (RN12)
    participant OpService as OperationService (Transações)
    participant DB as PostgreSQL 16 (Prisma ORM)
    participant WS as Socket.IO Server & ShiftScheduler

    rect rgb(15, 23, 42)
    Note over Usuario,DB: Fluxo 1: Leitura da Ocupação Dinâmica (Em Tempo Real ou Simulado)
    Usuario->>UI: Abre o mapa ou seleciona horário no Simulador (simulatedAt)
    UI->>Query: useQuery(['occupancy', simulatedAt])
    Query->>API: GET /api/v1/environments/occupancy?at=YYYY-MM-DDTHH:mm:ss-03:00
    API->>Engine: evaluateAllEnvironments({ at })
    Engine->>Engine: extractSaoPauloParts(at) -> Dia da Semana e HH:mm no fuso UTC-3
    Engine->>DB: environmentRepository.findAllForOccupancy()
    DB-->>Engine: Ambientes + Andares/Blocos + Impedimentos + Grades + Alterações
    Engine->>Engine: Avalia os 6 Níveis de Precedência (INACTIVE > UNUSABLE > BLOCKED > TRANSFER > SCHEDULE > FREE)
    Engine-->>API: OccupancyEvaluationResponse (summary + environments[])
    API-->>Query: 200 OK (JSON)
    Query-->>UI: Cache populado / Dados entregues
    UI->>UI: buildSpatialNodes() cruza dados da API com catálogo geométrico estático
    UI->>Usuario: Renderiza bolinhas com cores de status, Guia do Aluno e Card da Sala
    end

    rect rgb(30, 41, 59)
    Note over Usuario,WS: Fluxo 2: Operação Administrativa e Sincronização em Tempo Real
    Usuario->>UI: Admin cadastra Transferência de Sala (ex: 208 -> 210) + Impedimento
    UI->>API: POST /api/v1/operations/register (Header Bearer JWT)
    API->>API: auth.middleware valida token e role === 'ADMIN'
    API->>OpService: registerOperation(payload, adminUserId)
    OpService->>Engine: validateEnvironmentAvailabilityForAllocation(salaDestino)
    Engine-->>OpService: Valida RN05, RN06, RN07 e RN10 (Conflitos de Horário)
    OpService->>DB: prisma.$transaction([cria Impediment, cria OperationalChange, grava AuditHistory])
    DB-->>OpService: Transação confirmada (Commit atômico)
    OpService->>WS: emitOccupancyUpdated({ trigger: 'MANUAL_ADMIN', ... })
    WS-->>UI: Broadcast do evento WebSocket 'occupancy:updated'
    UI->>Query: queryClient.invalidateQueries(['occupancy', 'agenda', 'active-operations', 'audit-history'])
    Query->>API: Refetch automático das queries em segundo plano
    UI->>Usuario: Mapa e painéis atualizam instantaneamente sem recarregar a página
    end
```
