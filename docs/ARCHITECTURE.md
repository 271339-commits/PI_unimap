# Arquitetura do Sistema — UNIFIO Occupancy System

> **Escopo deste Documento:** Auditoria arquitetural do repositório atual (`MVP de Gerenciamento e Visualização da Ocupação de Ambientes Acadêmicos — UNIFIO`), detalhando: (1) a stack tecnológica exata utilizada hoje, (2) a organização atual de pastas e árvore de componentes após a modularização da camada de mapa e (3) o funcionamento da renderização espacial 2D e do fluxo de dados ponta a ponta.

---

## 1. Stack Tecnológica Atual

O projeto está estruturado como um **monorepo** contendo dois pacotes independentes (`/backend` e `/frontend`), orquestrados localmente com um banco de dados containerizado via Docker Compose.

### 1.1. Infraestrutura e Banco de Dados
| Camada | Tecnologia / Versão | Configuração e Papel no Sistema |
| :--- | :--- | :--- |
| **Banco Relacional** | **PostgreSQL 16** (`postgres:16-alpine`) | Persistência relacional transacional configurada em `docker-compose.yml` na porta `5432` com timezone nativo `TZ: America/Sao_Paulo`. |
| **ORM & Migrations** | **Prisma ORM** (`^6.5.0`) | Mapeamento objeto-relacional (`backend/prisma/schema.prisma` com 12 models e 5 enums), geração de tipos estáticos (`@prisma/client`) e script de carga inicial (`backend/prisma/seed.ts`). |

### 1.2. Backend (`/backend`)
| Categoria | Pacote / Versão | Utilização Atual |
| :--- | :--- | :--- |
| **Runtime & Linguagem** | **Node.js** + **TypeScript** (`^5.7.3`) | Compilação `ES2022` / `CommonJS` com `strict: true` (`backend/tsconfig.json`). Execução em desenvolvimento via `tsx watch` (`^4.19.3`). |
| **Framework HTTP** | **Express** (`^4.21.2`) + **CORS** (`^2.8.5`) | API REST sob o prefixo `/api/v1` (`backend/src/app.ts` e `backend/src/routes/index.ts`) com tratamento centralizado de erros (`error.middleware.ts`). |
| **Tempo Real (WebSockets)** | **Socket.IO** (`^4.8.1`) | Acoplado ao `http.Server` nativo (`backend/src/websocket/socket.ts`), emitindo os eventos `occupancy:connected` e `occupancy:updated`. |
| **Agendador Temporal** | **Polling Nativo (`setInterval`)** | Em `backend/src/websocket/shiftScheduler.ts`: verifica a cada `15s` o relógio em `America/Sao_Paulo` para disparar viradas automáticas de turno (`19:15`, `20:55`, `21:10`, `22:50`), gravando `AuditHistory` (`AUTOMATIC_ENGINE`) e emitindo broadcast WebSocket. |
| **Validação de Contratos** | **Zod** (`^3.24.2`) | Validação de *payloads* e parâmetros nos *controllers* (`AuthController`, `CrudController`, `OperationController`, `ScheduleController`). |
| **Autenticação & Segurança** | **jsonwebtoken** (`^9.0.2`) + **bcryptjs** (`^2.4.3`) | Autenticação *stateless* via Bearer JWT (`exp: 12h`), hash de senhas com *salt rounds = 10* e *middlewares* `authenticate` e `requireAdmin`. |

### 1.3. Frontend (`/frontend`)
| Categoria | Pacote / Versão | Utilização Atual |
| :--- | :--- | :--- |
| **Biblioteca UI & Bundler** | **React** (`^18.3.1`) + **Vite** (`^6.1.0`) | SPA React 18 em TypeScript (`strict: true`) empacotada via `@vitejs/plugin-react` (`^4.3.4`) na porta `5173`. |
| **Estilização** | **TailwindCSS** (`^3.4.17`) + **CSS Nativo** | Utilitários Tailwind com paleta customizada (`unifio.*` e `occupancy.*` em `tailwind.config.js`), PostCSS/Autoprefixer e animações CSS/SVG (`pulse-ring`, `dash`, `.smooth-transition`) em `src/index.css`. |
| **Iconografia** | **Lucide React** (`^0.475.0`) | Ícones vetoriais utilizados na barra superior, filtros, tooltips, cards de detalhes e painéis administrativos. |
| **Estado de Servidor (Cache)** | **TanStack React Query** (`^5.66.0`) | Gerenciamento de estado assíncrono (`staleTime: 10_000ms`, `retry: 1`, `refetchOnWindowFocus: false`), com chaves `['occupancy', ...]`, `['agenda', ...]`, `['active-operations']`, `['audit-history', ...]`, `['blocks']` e `['academic-catalog']`. |
| **Cliente HTTP** | **Axios** (`^1.7.9`) | Instância centralizada (`apiClient` em `src/services/api.ts`) com *interceptor* de requisição para injeção automática do header `Authorization: Bearer <token>`. |
| **Tempo Real (Client)** | **Socket.IO Client** (`^4.8.1`) | Singleton em `src/services/socket.ts` escutado por `App.tsx` para invalidar as *queries* do TanStack Query sempre que `occupancy:updated` é recebido. |
| **Estado Local / Sessão** | **React Context API + `localStorage`** | `AuthContext.tsx` gerencia o usuário logado (`unifio_occupancy_jwt`), a turma selecionada pelo estudante (`unifio_student_class_group`) e o modal nativo `<dialog>` de login. **Não há biblioteca de roteamento URL** (ex: `react-router-dom`); a navegação entre as telas secundárias ocorre via estado `activeOverlay` (`'AGENDA' | 'OPERATIONS' | 'HISTORY_CRUD' | null`) em `App.tsx`. |

---

## 2. Organização de Pastas e Árvore de Componentes

### 2.1. Estrutura Atual de Diretórios do Repositório

```text
ProjetoIntegrador/
├── docker-compose.yml                        # Container PostgreSQL 16 (TZ=America/Sao_Paulo)
├── AGENTS.md                                 # Diretrizes de arquitetura, limites de linhas e comandos
├── README.md                                 # Instruções de execução e credenciais de seed
├── docs/                                     # Documentação arquitetural, domínio e dívida técnica
│   ├── ARCHITECTURE.md
│   ├── DOMAIN.md
│   └── TECH_DEBT.md
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma                     # 12 models relacionais e 5 enums no PostgreSQL
│   │   └── seed.ts                           # Carga oficial de Engenharia de Software (UNIFIO)
│   └── src/
│       ├── config/
│       │   ├── env.ts                        # Variáveis de ambiente e fallbacks de desenvolvimento
│       │   └── prisma.ts                     # Singleton do PrismaClient
│       ├── controllers/                      # Camada HTTP + validação de entrada via Zod
│       │   ├── AuditController.ts
│       │   ├── AuthController.ts
│       │   ├── CrudController.ts
│       │   ├── OccupancyController.ts
│       │   ├── OperationController.ts
│       │   └── ScheduleController.ts
│       ├── middlewares/
│       │   ├── auth.middleware.ts            # Validação JWT (authenticate) e RBAC (requireAdmin)
│       │   └── error.middleware.ts           # Tratamento global (AppError, ZodError, Prisma P2002)
│       ├── repositories/                     # Consultas Prisma com includes profundos
│       │   ├── audit.repository.ts
│       │   ├── environment.repository.ts
│       │   ├── schedule.repository.ts
│       │   └── user.repository.ts
│       ├── routes/
│       │   └── index.ts                      # Definição de todos os endpoints sob /api/v1
│       ├── services/                         # Regras de negócio e orquestração transacional
│       │   ├── AuthService.ts
│       │   ├── CrudService.ts
│       │   ├── OccupancyEngineService.ts     # Motor dinâmico de ocupação (6 níveis de precedência)
│       │   ├── OperationService.ts           # Registro transacional de transferências/impedimentos
│       │   └── ScheduleService.ts            # Consulta de agenda e alocação de horários oficiais
│       ├── types/
│       │   └── occupancy.types.ts            # DTOs de saída do Motor de Ocupação
│       ├── utils/
│       │   ├── errors.ts                     # Classe AppError
│       │   └── timezone.ts                   # Conversão estrita para America/Sao_Paulo (Intl)
│       ├── websocket/
│       │   ├── shiftScheduler.ts             # Polling de virada de horários noturnos (15s)
│       │   └── socket.ts                     # Servidor Socket.IO e broadcast occupancy:updated
│       ├── app.ts                            # Configuração do Express e middlewares
│       └── server.ts                         # Bootstrap HTTP + Socket.IO + ShiftScheduler
└── frontend/
    └── src/
        ├── components/
        │   ├── CampusMap2D.tsx               # Orquestrador do mapa SVG 2D, filtros visuais e rota
        │   ├── history-crud/                 # Subcomponentes e hook do Painel de Auditoria e CRUDs
        │   │   ├── index.ts                  # Barrel export dos componentes e tipos de History & CRUD
        │   │   ├── historyCrudConstants.ts   # Constantes e tipos auxiliares de formulários e filtros
        │   │   ├── useHistoryAndCrud.ts      # Hook de queries e mutações de auditoria, ambientes e catálogo
        │   │   ├── AuditTimelineTab.tsx      # Sub-aba de Timeline Auditável (US51)
        │   │   ├── EnvironmentsCrudTab.tsx   # Sub-aba de Estrutura Física & Salas
        │   │   ├── AcademicCrudTab.tsx       # Sub-aba container de Cadastros Acadêmicos
        │   │   ├── OfficialScheduleAllocationForm.tsx # Formulário de Alocação na Grade Oficial
        │   │   └── AcademicCatalogForms.tsx  # Formulários de Docente, Disciplina e Vínculo (Lesson)
        │   └── map/                          # Subcomponentes modulares e hooks do Mapa e HUD
        │       ├── index.ts                  # Barrel export dos componentes e hooks de mapa
        │       ├── useMapPanZoom.ts          # Hook imperativo de câmera, pan, zoom e pinch-to-zoom
        │       ├── useMapSearchAndGuide.ts   # Hook de query de ocupação, busca textual e Guia do Aluno
        │       ├── MapSvgDefs.tsx            # Definições SVG (<defs>, padrões, gradientes e sombras)
        │       ├── MapBaseTerrainLayer.tsx   # Camada SVG topográfica (BR-153, anel viário, portaria)
        │       ├── MapBlocksLayer.tsx        # Camada SVG dos blocos (Blocos 1–7, LASP, Giovanelli, anexos)
        │       ├── MapRoomNode.tsx           # Nó SVG individual de sala ("bolinha", ripples, selos)
        │       ├── MapHoverTooltip.tsx       # Card flutuante de hover sobre a sala (desktop)
        │       ├── MapFloatingHeader.tsx     # Barra superior flutuante (container de busca e filtros)
        │       ├── MapHeaderQuickActions.tsx # Botões rápidos (Simulador, Agenda, Operações, CRUD, Login)
        │       ├── MapTimeSimulatorPopover.tsx # Popover de simulação de data/hora e presets de turno
        │       ├── MapFilterBar.tsx          # Seletor rápido de turma + chips de filtro por status/bloco
        │       ├── MapSearchDropdown.tsx     # Dropdown de resultados da busca instantânea
        │       ├── MapStudentGuideCard.tsx   # Card flutuante "Aula Agora / Próxima Aula" do estudante
        │       ├── MapZoomControls.tsx       # Botões flutuantes de zoom (+ / - / Centralizar)
        │       ├── MapRoomDetailsCard.tsx    # Painel lateral #room-card com detalhes da sala e rota
        │       ├── MapRoomChangesAccordion.tsx # Acordeão <details> de alterações e liberação rápida
        │       └── MapStatusLegend.tsx       # Legenda flutuante de cores de status
        ├── constants/
        │   ├── mapConfig.ts                  # Configurações de câmera, chips, cores e geometria dos blocos
        │   ├── spatialDefinitions.ts         # Barrel re-export de compatibilidade para definições espaciais
        │   └── spatial/                      # Catálogo geoespacial modularizado e adaptador de domínio
        │       ├── index.ts                  # Barrel export do módulo espacial
        │       ├── spatialTypes.ts           # Contratos SpatialLandmarkInfo, RawSpatialRoomDef e toWorldCoords()
        │       ├── centralBlocksRooms.ts     # Catálogo estático dos Blocos Centrais 1, 2 e 3
        │       ├── campusContextRooms.ts     # Catálogo estático dos Blocos 4, 5, 6, Giovanelli e LASP
        │       ├── block7Rooms.ts            # Catálogo estático das 7 salas do Bloco 7
        │       ├── rawSpatialCatalog.ts      # Agregador RAW_SPATIAL_DEFINITIONS
        │       └── buildSpatialNodes.ts      # Adaptador de domínio buildSpatialNodes() e resolveLiveRoomPresentation()
        ├── context/
        │   └── AuthContext.tsx               # Provider de autenticação + Modal <dialog> de Login
        ├── pages/
        │   ├── MapPage.tsx                   # View principal que compõe o CampusMap2D e os painéis HUD
        │   ├── AgendaPage.tsx                # Painel "Minha Agenda" por dia, turma e docente
        │   ├── OperationsAdminPage.tsx       # Painel Admin de Transferência, Cancelamento e Impedimento
        │   └── HistoryAndCrudPage.tsx        # Painel Admin de Timeline Auditável e CRUDs base
        ├── services/
        │   ├── api.ts                        # Cliente Axios + funções de chamada REST
        │   └── socket.ts                     # Cliente Socket.IO
        ├── types/
        │   └── api.ts                        # Tipagens espelhadas dos DTOs do backend
        ├── App.tsx                           # AppShell + listener WebSocket + gerenciador de Overlays
        ├── main.tsx                          # Ponto de entrada + QueryClientProvider
        └── index.css                         # Diretivas Tailwind + animações SVG
```

### 2.2. Árvore de Componentes e Hooks do Frontend

Abaixo está a hierarquia real de componentes e hooks renderizada pelo React a partir de `src/main.tsx`:

```mermaid
flowchart TD
    Main["main.tsx (QueryClientProvider)"] --> App["App.tsx (App)"]
    App --> Auth["context/AuthContext.tsx (AuthProvider)"]
    Auth --> LoginDialog["<dialog> Modal de Login (embutido no AuthProvider)"]
    Auth --> AppShell["App.tsx (AppShell)"]

    AppShell --> RealtimeToast["Toast Flutuante Socket.IO (lastRealtimeNotice)"]
    AppShell --> MapPage["pages/MapPage.tsx"]
    AppShell --> OverlayDialog["Modal de Overlay (activeOverlay !== null)"]

    MapPage -.->|consome| HookSearch["map/useMapSearchAndGuide.ts"]
    MapPage --> CampusMap2D["components/CampusMap2D.tsx"]
    MapPage --> MapFloatingHeader["map/MapFloatingHeader.tsx"]
    MapPage --> MapStudentGuideCard["map/MapStudentGuideCard.tsx"]
    MapPage --> MapZoomControls["map/MapZoomControls.tsx"]
    MapPage --> MapRoomDetailsCard["map/MapRoomDetailsCard.tsx (#room-card)"]
    MapPage --> MapStatusLegend["map/MapStatusLegend.tsx"]

    CampusMap2D -.->|consome| HookPanZoom["map/useMapPanZoom.ts"]
    CampusMap2D --> MapSvgDefs["map/MapSvgDefs.tsx"]
    CampusMap2D --> MapBaseTerrainLayer["map/MapBaseTerrainLayer.tsx"]
    CampusMap2D --> MapBlocksLayer["map/MapBlocksLayer.tsx"]
    CampusMap2D --> RoutePath["<path id='svg-route-path'>"]
    CampusMap2D --> MapHoverTooltip["map/MapHoverTooltip.tsx"]

    MapBlocksLayer --> MapRoomNode["map/MapRoomNode.tsx (Bolinhas das Salas)"]

    MapFloatingHeader --> MapHeaderQuickActions["map/MapHeaderQuickActions.tsx"]
    MapFloatingHeader --> MapTimeSimulatorPopover["map/MapTimeSimulatorPopover.tsx"]
    MapFloatingHeader --> MapFilterBar["map/MapFilterBar.tsx"]
    MapFloatingHeader --> MapSearchDropdown["map/MapSearchDropdown.tsx"]

    MapRoomDetailsCard --> MapRoomChangesAccordion["map/MapRoomChangesAccordion.tsx"]

    OverlayDialog -->|activeOverlay === 'AGENDA'| AgendaPage["pages/AgendaPage.tsx"]
    OverlayDialog -->|activeOverlay === 'OPERATIONS'| OperationsAdminPage["pages/OperationsAdminPage.tsx"]
    OverlayDialog -->|activeOverlay === 'HISTORY_CRUD'| HistoryAndCrudPage["pages/HistoryAndCrudPage.tsx"]

    HistoryAndCrudPage -->|Sub-aba 'AUDIT'| AuditTab["Timeline de Auditoria (AuditHistory)"]
    HistoryAndCrudPage -->|Sub-aba 'ENVIRONMENTS'| EnvTab["CRUD de Ambientes + Ativação Lógica"]
    HistoryAndCrudPage -->|Sub-aba 'ACADEMIC'| AcadTab["CRUD Docente, Disciplina, Vínculo (Lesson) e Alocação (Schedule)"]
```

---

## 3. Funcionamento da Visualização Acadêmica e Fluxo de Dados

### 3.1. Renderização Espacial 2D (`MapPage.tsx`, `CampusMap2D.tsx` e Subcomponentes)

A visualização principal adota o padrão **Canvas/Mapa Full-Screen com HUD Flutuante**, dividida em camadas modulares:

1. **Viewport SVG e Câmera Imperativa (`CampusMap2D.tsx` + `useMapPanZoom.ts`):**
   - O componente `CampusMap2D` renderiza `<svg id="campus-svg">` contendo o grupo mestre `<g id="map-viewport" ref={viewportRef}>`.
   - O hook `useMapPanZoom` mantém o estado de transformação (`scale`, `translateX`, `translateY`, flags de drag e distância de *pinch*) em um `useRef` (`transformRef`) e aplica a matriz diretamente no DOM (`vp.style.transform = translate(Xpx, Ypx) scale(S)`), garantindo 60fps durante o arraste (*pan*) ou *pinch-to-zoom* sem re-renderizar a árvore React a cada movimento.
   - Os parâmetros de câmera ficam centralizados em `MAP_CAMERA_CONFIG` (`src/constants/mapConfig.ts`), e o hook expõe a API imperativa `CampusMap2DHandle` via `useImperativeHandle`: `focusNode(code)`, `recenterCampus()`, `zoomIn()`, `zoomOut()`, `traceRouteToNode(code)` e `clearRoute()`.

2. **Camadas Vetoriais de Terreno, Blocos e Salas (`MapBaseTerrainLayer`, `MapBlocksLayer`, `MapRoomNode`):**
   - **`MapBaseTerrainLayer.tsx`:** Desenha a grade arquitetônica infinita (`#grid-pattern`), áreas verdes, árvores (`CAMPUS_TREES`), Rodovia BR-153, vias secundárias (`SECONDARY_ROADS`), anel viário circular com setas (`RING_ROAD_ARROWS`), rotatórias, passarelas de pedestres (`PEDESTRIAN_WALKWAYS`), marcador central (`#central-pin`) e Portaria Principal (`#main-entrance`).
   - **`MapBlocksLayer.tsx`:** Itera sobre `CAMPUS_BLOCKS_CONFIG` (`src/constants/mapConfig.ts`) para posicionar e rotacionar cada edifício (`Bloco 1` a `Bloco 7`, `Giovanelli`, `LASP` e anexos) como um grupo `<g transform="translate(bx, by) rotate(deg)">`.
   - **`MapRoomNode.tsx`:** Dentro de cada bloco, renderiza cada sala nas coordenadas locais `[lx, ly]` como uma "bolinha" interativa (`<g id="room-{code}">`) composta por:
     - Um círculo transparente ampliado (`r=28`) para facilitar o toque em telas mobile;
     - Um anel colorido (`<circle r="16" stroke={ringColor}>`) cuja cor reflete os 5 estados físicos calculados pelo backend (`STATUS_RING_COLORS`):
       - **Verde (`#22c55e` - `FREE`):** Ambiente livre.
       - **Azul (`#3b82f6` - `OCCUPIED`):** Em aula (grade oficial ou transferência recebida).
       - **Amarelo (`#eab308` - `BLOCKED`):** Impedido temporariamente.
       - **Vermelho (`#ef4444` - `UNUSABLE`):** Inutilizável (prioridade física máxima).
       - **Cinza (`#6b7280` - `INACTIVE`):** Inativado administrativamente.
     - Rótulo do código da sala contra-rotacionado (`rotate(${-blockDeg})`) para permanecer sempre na horizontal;
     - Ondas concêntricas animadas (`<animate attributeName="r">`) quando a sala está selecionada, sob *hover* ou é a sala-alvo da turma do estudante (`isStudentTarget`);
     - Selo âmbar de transferência (`⇄`) quando `evaluatedEnv.activeChange` está presente e pílula azul `"SUA AULA"` quando `isStudentTarget === true`.

3. **Fusão de Dados Estáticos e Dinâmicos (`spatialDefinitions.ts` + `useMapSearchAndGuide.ts`):**
   - O hook `useMapSearchAndGuide` consulta `GET /api/v1/environments/occupancy?at=...` via TanStack Query (`queryKey: ['occupancy', simulatedAt]`, com *polling* de `30s` quando em tempo real).
   - A função `buildSpatialNodes(environments)` (`src/constants/spatialDefinitions.ts`) cruza em memória o catálogo geoespacial estático `RAW_SPATIAL_DEFINITIONS` (contendo coordenadas `[bx, by, deg]`, `[lx, ly]`, `walkTime` e `routeWaypoints`) com os `EvaluatedEnvironmentDTO[]` vindos do backend pela chave `code` (`102`, `104`, `208`, `210`, `305`, `705`, `709`, `711`, `712`, `713`, `725`, `730`).
   - A função `toWorldCoords(bx, by, deg, lx, ly)` aplica rotação trigonométrica 2D para converter a posição local da sala dentro do bloco rotacionado em coordenadas globais `(targetX, targetY)` no SVG, utilizadas tanto pelo foco de câmera quanto pelo traçado da rota animada (`#svg-route-path`).

4. **Painéis de Detalhes, Busca, Guia do Aluno e Modais de Overlay:**
   - **Busca e Filtros (`MapFloatingHeader.tsx`):** Filtra `spatialNodes` instantaneamente no cliente (`MapSearchDropdown`) ou atenua (`opacity: 0.2`, `grayscale(85%)`) no mapa as salas que não correspondem ao chip selecionado em `MapFilterBar`.
   - **Guia Inteligente do Aluno (`MapStudentGuideCard.tsx`):** A partir da turma selecionada (`studentClassGroup`), `useMapSearchAndGuide` identifica a sala onde ocorre a aula atual (`HAPPENING_NOW`) ou a próxima aula do dia (`UPCOMING_TODAY`), exibindo um card flutuante com alertas de transferência e botões para focar a sala ou traçar a rota desde a portaria.
   - **Detalhes da Sala (`MapRoomDetailsCard.tsx` + `MapRoomChangesAccordion.tsx`):** Ao clicar em uma bolinha, o card `#room-card` desliza no canto inferior esquerdo exibindo status, disciplina, docente, turma, horário, capacidade, botão **"Como Chegar (Desde a Portaria)"** e, quando aplicável, o acordeão **"Alterações ↓"** com navegação direta entre Sala de Origem e Sala de Destino e botão Admin **"Liberar e Reverter Aula"**.
   - **Modais de Overlay (`App.tsx`):** Clicar em **Agenda**, **Operações** ou **Histórico & CRUD** renderiza um modal `role="dialog"` sobreposto ao mapa (`z-50 backdrop-blur-md`), preservando o estado do mapa ao fundo e permitindo saltar diretamente de um card da `AgendaPage` para uma sala no mapa via `onInspectRoomInMap(roomCode)`.

---

### 3.2. Fluxo de Dados Ponta a Ponta (Leitura, Escrita e Tempo Real)

```mermaid
sequenceDiagram
    autonumber
    actor User as Aluno / Docente / Admin
    participant UI as Frontend (MapPage + Hooks + TanStack Query)
    participant API as Backend API (Express Controllers)
    participant Engine as OccupancyEngineService (RN12)
    participant OpSvc as OperationService (Transacional)
    participant DB as PostgreSQL (Prisma ORM)
    participant WS as Socket.IO Server & ShiftScheduler

    rect rgb(15, 23, 42)
    Note over User,DB: Fluxo 1: Consulta Dinâmica de Ocupação (Leitura)
    User->>UI: Abre o Mapa ou altera o Simulador Temporal (simulatedAt)
    UI->>API: GET /api/v1/environments/occupancy?at=...
    API->>Engine: evaluateAllEnvironments({ at })
    Engine->>Engine: extractSaoPauloParts(at) -> UTC-3 (dayOfWeek, HH:mm)
    Engine->>DB: environmentRepository.findAllForOccupancy()
    DB-->>Engine: Environments + Floors/Blocks + Impediments + Schedules + Changes
    Engine->>Engine: Aplica os 6 Níveis de Precedência (INACTIVE > UNUSABLE > BLOCKED > TRANSFER > OFFICIAL > FREE)
    Engine-->>API: OccupancyEvaluationResponse (summary + environments[])
    API-->>UI: 200 OK (JSON)
    UI->>UI: buildSpatialNodes() -> Renderiza MapBlocksLayer, MapStudentGuideCard e MapRoomDetailsCard
    end

    rect rgb(30, 41, 59)
    Note over User,WS: Fluxo 2: Alteração Operacional e Sincronização em Tempo Real (Escrita)
    User->>UI: Admin registra Transferência (ex: 208 -> 210) + Impedimento
    UI->>API: POST /api/v1/operations/register (Bearer JWT)
    API->>OpSvc: registerOperation(input, adminUserId)
    OpSvc->>Engine: validateEnvironmentAvailabilityForAllocation(destino)
    Engine-->>OpSvc: Valida RN05 (Blocked), RN06 (Inactive), RN07 (Unusable) e RN10 (Conflito)
    OpSvc->>DB: prisma.$transaction(Cria Impediment + Cria OperationalChange + Grava AuditHistory)
    DB-->>OpSvc: Commit Atômico
    OpSvc->>WS: emitOccupancyUpdated({ trigger: 'MANUAL_ADMIN', ... })
    WS-->>UI: Broadcast WebSocket 'occupancy:updated'
    UI->>UI: queryClient.invalidateQueries(['occupancy', 'agenda', 'active-operations', 'audit-history'])
    end
```
