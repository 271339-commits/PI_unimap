# Arquitetura do Sistema — UNIFIO Occupancy System

> **Escopo deste Documento:** Auditoria arquitetural do repositório atual (`MVP de Gerenciamento e Visualização da Ocupação de Ambientes Acadêmicos — UNIFIO`), detalhando a stack tecnológica exata, a organização de diretórios e árvore de componentes, o motor de renderização espacial 2D e o fluxo de dados ponta a ponta.

---

## 1. Stack Tecnológica Atual

O projeto está estruturado como um **monorepo** contendo dois pacotes independentes (`/backend` e `/frontend`), orquestrados localmente com um banco de dados containerizado via Docker Compose.

### 1.1. Infraestrutura e Banco de Dados
| Camada | Tecnologia / Versão | Configuração e Papel no Sistema |
| :--- | :--- | :--- |
| **Banco Relacional** | **PostgreSQL 16** (`postgres:16-alpine`) | Persistência relacional transacional configurada em `docker-compose.yml` na porta `5432` com timezone nativo `TZ: America/Sao_Paulo`. |
| **ORM & Migrations** | **Prisma ORM** (`^6.5.0`) | Mapeamento objeto-relacional (`backend/prisma/schema.prisma`), geração de tipos estáticos (`@prisma/client`) e script de carga inicial (`backend/prisma/seed.ts`). |

### 1.2. Backend (`/backend`)
| Categoria | Pacote / Versão | Utilização Atual |
| :--- | :--- | :--- |
| **Runtime & Linguagem** | **Node.js** + **TypeScript** (`^5.7.3`) | Compilação `ES2022` / `CommonJS` com `strict: true` (`backend/tsconfig.json`). Execução em desenvolvimento via `tsx watch` (`^4.19.3`). |
| **Framework HTTP** | **Express** (`^4.21.2`) + **CORS** (`^2.8.5`) | API REST sob o prefixo `/api/v1` (`backend/src/app.ts`) com tratamento centralizado de erros (`error.middleware.ts`). |
| **Tempo Real (WebSockets)** | **Socket.IO** (`^4.8.1`) | Acoplado ao `http.Server` nativo (`backend/src/websocket/socket.ts`), emitindo eventos `occupancy:connected` e `occupancy:updated`. |
| **Agendador Temporal** | **Polling Nativo (`setInterval`)** | Em `backend/src/websocket/shiftScheduler.ts`: verifica a cada `15s` o relógio em `America/Sao_Paulo` para disparar viradas automáticas de turno (`19:15`, `20:55`, `21:10`, `22:50`). |
| **Validação de Contratos** | **Zod** (`^3.24.2`) | Validação de *payloads* de entrada nos *controllers* (`AuthController`, `CrudController`, `OperationController`, `ScheduleController`). |
| **Autenticação & Segurança** | **jsonwebtoken** (`^9.0.2`) + **bcryptjs** (`^2.4.3`) | Autenticação *stateless* via Bearer JWT (`exp: 12h`), hash de senhas com *salt rounds = 10* e *middlewares* `authenticate` e `requireAdmin`. |

### 1.3. Frontend (`/frontend`)
| Categoria | Pacote / Versão | Utilização Atual |
| :--- | :--- | :--- |
| ** Biblioteca UI & Bundler** | **React** (`^18.3.1`) + **Vite** (`^6.1.0`) | SPA React 18 em TypeScript (`strict: true`) empacotada via `@vitejs/plugin-react` (`^4.3.4`) na porta `5173`. |
| **Estilização** | **TailwindCSS** (`^3.4.17`) + **CSS Nativo** | Utilitários Tailwind com paleta customizada (`unifio.*` e `occupancy.*` em `tailwind.config.js`) + animações `@keyframes` (`pulse-ring`, `dash`) em `src/index.css`. |
| **Iconografia** | **Lucide React** (`^0.475.0`) | Ícones vetoriais utilizados nos painéis flutuantes, cabeçalho, modais e alertas. |
| **Estado de Servidor (Cache)** | **TanStack React Query** (`^5.66.0`) | Gerenciamento de cache assíncrono (`staleTime: 10_000ms`, `retry: 1`, `refetchOnWindowFocus: false`), com chaves `['occupancy']`, `['agenda']`, `['active-operations']`, `['audit-history']`, `['blocks']` e `['academic-catalog']`. |
| **Cliente HTTP** | **Axios** (`^1.7.9`) | Instância centralizada (`apiClient` em `src/services/api.ts`) com *interceptor* de requisição para injeção automática do header `Authorization: Bearer <token>`. |
| **Tempo Real (Client)** | **Socket.IO Client** (`^4.8.1`) | Singleton em `src/services/socket.ts` escutado por `App.tsx` para invalidar as *queries* do TanStack Query sempre que `occupancy:updated` é recebido. |
| **Estado Local / Sessão** | **React Context API + `localStorage`** | `AuthContext.tsx` gerencia o usuário logado (`unifio_occupancy_jwt`), a turma selecionada pelo estudante (`unifio_student_class_group`) e o modal `<dialog>` de login. **Não há biblioteca de roteamento URL** (ex: `react-router-dom`); a navegação entre telas ocorre via estado `activeOverlay` em `App.tsx`. |

---

## 2. Organização de Pastas e Árvore de Componentes

### 2.1. Estrutura de Diretórios do Repositório

```text
ProjetoIntegrador/
├── docker-compose.yml                  # Container PostgreSQL 16 (TZ=America/Sao_Paulo)
├── README.md                           # Instruções de execução e credenciais de seed
├── SPEC_UNIFIO.md                      # Especificação de engenharia e regras de negócio (RN01–RN12)
├── docs/                               # Documentação arquitetural, domínio e dívida técnica
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma               # 12 models relacionais e 5 enums no PostgreSQL
│   │   └── seed.ts                     # Carga oficial de Engenharia de Software (UNIFIO)
│   └── src/
│       ├── config/
│       │   ├── env.ts                  # Variáveis de ambiente e fallbacks
│       │   └── prisma.ts               # Singleton do PrismaClient
│       ├── controllers/                # Camada HTTP + validação Zod
│       │   ├── AuditController.ts
│       │   ├── AuthController.ts
│       │   ├── CrudController.ts
│       │   ├── OccupancyController.ts
│       │   ├── OperationController.ts
│       │   └── ScheduleController.ts
│       ├── middlewares/
│       │   ├── auth.middleware.ts      # Validação JWT (authenticate) e RBAC (requireAdmin)
│       │   └── error.middleware.ts     # Tratamento global (AppError, ZodError, Prisma P2002)
│       ├── repositories/               # Consultas Prisma com includes profundos
│       │   ├── audit.repository.ts
│       │   ├── environment.repository.ts
│       │   ├── schedule.repository.ts
│       │   └── user.repository.ts
│       ├── routes/
│       │   └── index.ts                # Definição de todos os endpoints sob /api/v1
│       ├── services/                   # Regras de negócio e orquestração transacional
│       │   ├── AuthService.ts
│       │   ├── CrudService.ts
│       │   ├── OccupancyEngineService.ts # Motor dinâmico de ocupação (6 níveis de precedência)
│       │   ├── OperationService.ts     # Registro transacional de transferências/impedimentos
│       │   └── ScheduleService.ts      # Consulta de agenda e alocação de horários oficiais
│       ├── types/
│       │   └── occupancy.types.ts      # DTOs de saída do Motor de Ocupação
│       ├── utils/
│       │   ├── errors.ts               # Classe AppError
│       │   └── timezone.ts             # Conversão estrita para America/Sao_Paulo (Intl)
│       ├── websocket/
│       │   ├── shiftScheduler.ts       # Cron/polling de virada de horários noturnos
│       │   └── socket.ts               # Servidor Socket.IO e broadcast occupancy:updated
│       ├── app.ts                      # Configuração do Express
│       └── server.ts                   # Bootstrap HTTP + Socket.IO + ShiftScheduler
└── frontend/
    └── src/
        ├── components/
        │   └── CampusMap2D.tsx         # Mapa vetorial SVG interativo + fusão de dados + tooltip
        ├── context/
        │   └── AuthContext.tsx         # Provider de autenticação + Modal <dialog> de Login
        ├── pages/
        │   ├── MapPage.tsx             # Tela principal (Mapa + Header + Guia do Aluno + #room-card)
        │   ├── AgendaPage.tsx          # Painel "Minha Agenda" por dia, turma e docente
        │   ├── OperationsAdminPage.tsx # Painel Admin de Transferência, Cancelamento e Impedimento
        │   └── HistoryAndCrudPage.tsx  # Painel Admin de Timeline Auditável e CRUDs base
        ├── services/
        │   ├── api.ts                  # Cliente Axios + funções de chamada REST
        │   └── socket.ts               # Cliente Socket.IO
        ├── types/
        │   └── api.ts                  # Tipagens espelhadas dos DTOs do backend
        ├── App.tsx                     # AppShell + listener WebSocket + gerenciador de Overlays
        ├── main.tsx                    # Ponto de entrada + QueryClientProvider
        └── index.css                   # Diretivas Tailwind + animações SVG
```

### 2.2. Árvore de Componentes do Frontend

Abaixo está a hierarquia real de componentes renderizada pelo React a partir de `src/main.tsx`:

```mermaid
flowchart TD
    Main["main.tsx (QueryClientProvider)"] --> App["App.tsx (App)"]
    App --> Auth["AuthContext.tsx (AuthProvider)"]
    Auth --> LoginDialog["<dialog> Modal de Login (embutido no AuthProvider)"]
    Auth --> AppShell["App.tsx (AppShell)"]

    AppShell --> RealtimeToast["Toast Flutuante Socket.IO (lastRealtimeNotice)"]
    AppShell --> MapPage["pages/MapPage.tsx (Tela Principal 100vw x 100vh)"]
    AppShell --> OverlayDialog["Modal de Overlay (activeOverlay !== null)"]

    MapPage --> CampusMap2D["components/CampusMap2D.tsx (SVG Pan & Zoom + Tooltip Hover)"]
    MapPage --> FloatingHeader["<header> Barra Superior (Busca, Simulador, Filtros, Seletor Turma)"]
    MapPage --> StudentGuide["<aside> Guia Inteligente do Aluno ('Aula Agora / Próxima Aula')"]
    MapPage --> ZoomControls["<aside> Controles de Zoom (+ / - / Centralizar)"]
    MapPage --> RoomCard["<section id='room-card'> Painel Lateral de Detalhes da Sala + Accordion 'Alterações ↓'"]
    MapPage --> MapLegend["<div> Legenda de Cores de Ocupação"]

    OverlayDialog -->|activeOverlay === 'AGENDA'| AgendaPage["pages/AgendaPage.tsx"]
    OverlayDialog -->|activeOverlay === 'OPERATIONS'| OperationsAdminPage["pages/OperationsAdminPage.tsx"]
    OverlayDialog -->|activeOverlay === 'HISTORY_CRUD'| HistoryAndCrudPage["pages/HistoryAndCrudPage.tsx"]

    HistoryAndCrudPage -->|Sub-aba 'AUDIT'| AuditTab["Timeline de Auditoria (AuditHistory)"]
    HistoryAndCrudPage -->|Sub-aba 'ENVIRONMENTS'| EnvTab["CRUD de Ambientes + Ativação Lógica"]
    HistoryAndCrudPage -->|Sub-aba 'ACADEMIC'| AcadTab["CRUD Docente, Disciplina, Vínculo (Lesson) e Alocação (Schedule)"]
```

---

## 3. Funcionamento da Visualização Acadêmica e Fluxo de Dados

### 3.1. Renderização Espacial 2D (`CampusMap2D.tsx` + `MapPage.tsx`)

A visualização principal adota o padrão **Canvas/Mapa Full-Screen (`100vw x 100vh`) com HUD Flutuante**:

1. **Viewport SVG e Câmera Imperativa (`CampusMap2D.tsx`):**
   - O mapa é um elemento `<svg id="campus-svg">` contendo um grupo mestre `<g id="map-viewport" ref={viewportRef}>`.
   - Para garantir fluidez de 60fps durante arraste (*pan*) e *pinch-to-zoom* sem disparar re-renderizações do React a cada pixel movido, o estado da câmera (`scale`, `translateX`, `translateY`) é mantido em um `useRef` (`transformRef`) e aplicado diretamente no DOM via `vp.style.transform = translate(Xpx, Ypx) scale(S)`.
   - O componente expõe uma API imperativa via `useImperativeHandle` (`CampusMap2DHandle`) para o componente pai (`MapPage`): `focusNode(code)`, `recenterCampus()`, `zoomIn()`, `zoomOut()`, `traceRouteToNode(code)` e `clearRoute()`.

2. **Planta dos Blocos e "Bolinhas" das Salas (`renderRoomBolinha`):**
   - Cada edifício (`Bloco 1` a `Bloco 7`, `LASP`, `Giovanelli Express`) é desenhado como um grupo SVG (`<g transform="translate(bx, by) rotate(deg)">`) contendo um retângulo de bordas arredondadas (`<rect>`).
   - Dentro de cada bloco, as salas são renderizadas pela função `renderRoomBolinha(code)` nas coordenadas locais `[lx, ly]` como **anéis circulares coloridos** (`<circle r="16" fill="#f8fafc" stroke={ringColor} strokeWidth="5" />`) com o número da sala contra-rotacionado (`rotate(${-blockDeg})`) para permanecer sempre na horizontal.
   - As cores dos anéis refletem os 5 estados físicos calculados pelo backend:
     - **Verde (`#22c55e` - `FREE`):** Ambiente livre.
     - **Azul (`#3b82f6` - `OCCUPIED`):** Em aula (grade oficial ou transferência recebida).
     - **Amarelo (`#eab308` - `BLOCKED`):** Impedido temporariamente.
     - **Vermelho (`#ef4444` - `UNUSABLE`):** Inutilizável (prioridade física máxima).
     - **Cinza (`#6b7280` - `INACTIVE`):** Inativado administrativamente.
   - **Indicadores Visuais Extras na Bolinha:**
     - **Ondas Concêntricas (`<animate attributeName="r">`):** Ativadas quando a sala está selecionada, sob *hover*, ou é a sala-alvo da turma do aluno logado (`isStudentTarget`).
     - **Selo de Transferência (`⇄`):** Um círculo âmbar no canto superior direito da bolinha quando `evaluatedEnv.activeChange` existe.
     - **Etiqueta `"SUA AULA"`:** Pílula azul abaixo da bolinha que hospeda a aula atual ou próxima da turma selecionada pelo estudante.

3. **Fusão de Dados Estáticos e Dinâmicos (`buildSpatialNodes`):**
   - A função `buildSpatialNodes(environments)` faz um *join* em memória entre o vetor estático `RAW_SPATIAL_DEFINITIONS` (que contém as coordenadas `[bx, by, deg]`, `[lx, ly]` e os *waypoints* de rota a pé desde a portaria) e a lista dinâmica `EvaluatedEnvironmentDTO[]` retornada pela API (`GET /api/v1/environments/occupancy`), associando-os pela chave `env.code` (`102`, `104`, `208`, `210`, `305`, `705`, `709`, `711`, `712`, `713`, `725`, `730`).
   - A função `toWorldCoords(bx, by, deg, lx, ly)` aplica trigonometria de rotação 2D para calcular a posição global `(targetX, targetY)` de cada sala no SVG, permitindo que a câmera foque exatamente sobre a bolinha e que o traçado de rota (`#svg-route-path`) termine no centro exato da sala.

4. **Interações de Hover, Clique, Detalhes (`#room-card`) e Overlays:**
   - **Hover (Desktop):** Calcula a posição da bolinha na tela (`translateX + targetX * scale`) e exibe um card `role="tooltip"` flutuante (`fixed z-50 w-72`) imediatamente acima da sala.
   - **Clique na Bolinha ou Resultado de Busca:** Aciona `focusNode(code)` (aproximando o zoom para `1.38` no desktop ou `1.15` no mobile) e define `selectedRoomCode`, fazendo surgir o painel lateral `#room-card` (`bottom-4 left-4`) com:
     - Status físico, disciplina, docente, turma, horário e capacidade.
     - Acordeão nativo `<details open>` **"Alterações ↓"** sempre que houver `activeChange` ou `activeImpediment`, exibindo botões rápidos para saltar entre a **Sala de Origem** (ex: `208`) e a **Sala de Destino** (ex: `210`) ou, se `ADMIN`, liberar o impedimento e reverter a transferência com 1 clique.
     - Botão **"Como Chegar (Desde a Portaria)"**, que desenha a linha tracejada animada (`#svg-route-path`) desde a Portaria Principal (`[1465, 1170]`) passando pelas rotatórias até a sala.
   - **Modais de Overlay (`App.tsx`):** Clicar em **Agenda**, **Operações** ou **Histórico & CRUD** na barra superior abre um modal `role="dialog"` sobreposto ao mapa (`z-50 backdrop-blur-md`) sem desmontar o estado do mapa ao fundo.

---

### 3.2. Fluxo de Dados Ponta a Ponta (Leitura, Escrita e Tempo Real)

```mermaid
sequenceDiagram
    autonumber
    actor User as Aluno / Docente / Admin
    participant UI as Frontend (React + TanStack Query)
    participant API as Backend API (Express Controllers)
    participant Engine as OccupancyEngineService (RN12)
    participant OpSvc as OperationService (Transacional)
    participant DB as PostgreSQL (Prisma ORM)
    participant WS as Socket.IO Server & ShiftScheduler

    rect rgb(15, 23, 42)
    Note over User,DB: Fluxo 1: Consulta Dinâmica de Ocupação (Leitura)
    User->>UI: Abre o Mapa ou altera o Simulador Temporal (at)
    UI->>API: GET /api/v1/environments/occupancy?at=...
    API->>Engine: evaluateAllEnvironments({ at })
    Engine->>Engine: extractSaoPauloParts(at) -> UTC-3 (dayOfWeek, HH:mm)
    Engine->>DB: environmentRepository.findAllForOccupancy()
    DB-->>Engine: Environments + Floors/Blocks + Impediments + Schedules + Changes
    Engine->>Engine: Aplica os 6 Níveis de Precedência (INACTIVE > UNUSABLE > BLOCKED > TRANSFER > OFFICIAL > FREE)
    Engine-->>API: OccupancyEvaluationResponse (summary + environments[])
    API-->>UI: 200 OK (JSON)
    UI->>UI: buildSpatialNodes() -> Renderiza Bolinhas, Guia do Aluno e #room-card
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
