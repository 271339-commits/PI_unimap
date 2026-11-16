# SPEC 001 — Suíte Completa de Testes Automatizados (Harness de Verificação)

- **Status:** AGUARDANDO APROVAÇÃO
- **Referências:** [AGENTS.md](../../../AGENTS.md) · [ARCHITECTURE.md](../../ARCHITECTURE.md) · [DOMAIN.md](../../DOMAIN.md) · [TECH_DEBT.md](../../TECH_DEBT.md)

---

## 1. Problema e Objetivo
- **Problema atual:** O repositório não possui framework de testes nem scripts `test` em `backend/package.json` ou `frontend/package.json`. Alterações de código hoje são verificadas apenas por checagem de tipos (`npx tsc --noEmit`) e bundler (`npm run build`), permitindo regressões silenciosas de regra de negócio (como inversão dos 6 níveis de precedência ou quebra de rotas REST/RBAC) e impedindo a execução segura de loops autônomos de IA.
- **Objetivo esperado:** Implantar uma suíte completa de testes automatizados (unitários de domínio e integração de API/banco real) cobrindo todas as funcionalidades atuais do **UNIFIO Occupancy System**, além da lógica pura espacial do mapa no frontend, com execução determinística e zero dados fakes.
- **Perfis impactados:** Fluxo de engenharia (`ADMIN`, `PROFESSOR`, `STUDENT` validados em autenticação/RBAC e visualização de ocupação/agenda).

## 2. Regras de Domínio e Diretrizes Aplicáveis
- **Regras de Negócio (`DOMAIN.md`):** `RN01` a `RN12` e diretrizes `D07` a `D11`.
  - `RN12`: Status físico (`INACTIVE`, `UNUSABLE`, `BLOCKED`, `OCCUPIED`, `FREE`) calculado dinamicamente em memória no fuso `America/Sao_Paulo`.
  - Precedência estrita de 6 níveis: `1: INACTIVE` > `2: UNUSABLE` > `3: BLOCKED` > `4: ROOM_TRANSFER` > `5: SCHEDULE` > `6: FREE`.
  - `RN02` / `RN06`: Preservação da grade oficial (`Schedule`) e exclusão lógica (`isActive`).
  - `RN08` / `RN09`: Autenticação JWT, RBAC exclusivo `ADMIN` e trilha imutável `AuditHistory`.
- **Regras de Arquitetura (`AGENTS.md`):**
  - Regra 4: Solicitar aprovação explícita antes de instalar `vitest`, `supertest` e `@types/supertest`.
  - Não alterar comportamento funcional de produção nesta Spec (apenas adicionar infraestrutura de testes e testes que refletem o código real atual, documentando explicitamente os bugs `4.1`–`4.6` do `TECH_DEBT.md`).

## 3. Escopo e Fora de Escopo
### Dentro do escopo
- Configuração de testes no Backend (`vitest` + `supertest`) e Frontend (`vitest`).
- Cobertura unitária para `timezone.ts`, `OccupancyEngineService.ts`, `shiftScheduler.ts`, `spatialTypes.ts` e `buildSpatialNodes.ts`.
- Cobertura de integração HTTP + PostgreSQL/Prisma para todas as 19 rotas de `backend/src/routes/index.ts`.
- Suíte diagnóstica dos 6 bugs documentados na Seção 4 de `docs/TECH_DEBT.md` (`4.1` a `4.6`).

### Fora do escopo (NÃO alterar)
- Corrigir os bugs `4.1`–`4.6` ou refatorar arquivos >200 linhas nesta Spec (isso será tratado em Specs subsequentes protegidas por esta suíte).
- Alterar `backend/prisma/schema.prisma`, `Dockerfile`, `docker-compose.yml` ou `nginx.conf`.
- Criar testes E2E pesados com Playwright (verificação visual mobile/desktop continua usando o roteiro de navegador quando aplicável).

## 4. Política Estrita de Dados Reais (Zero Fake Data e Zero Alucinação)
- **Proibido** usar strings ou entidades genéricas (`"Room 1"`, `"John Doe"`, `"foo"`, `"bar"`, `"test@example.com"`).
- Todo fixture unitário e cenário de integração deve utilizar **exclusivamente** os dados institucionais oficiais da UNIFIO definidos em `backend/prisma/seed.ts`:
  - **Blocos:** `'1'` (`Bloco 1 - Central 01`), `'2'` (`Bloco 2 - Central 02`), `'3'` (`Bloco 3 - Central 03`), `'7'` (`Bloco 7 - Central 07`).
  - **Salas oficiais:** `'102'`, `'104'`, `'208'`, `'210'`, `'305'`, `'705'`, `'709'`, `'711'`, `'712'`, `'713'`, `'725'`, `'730'`.
  - **Curso e Turmas:** Engenharia de Software (`ES`), `2º Termo A`, `4º Termo A`, `4º Termo B`, `4º Termo C`, `6º Termo A`, `6º Termo B`, `8º Termo`.
  - **Disciplinas e Docentes reais:** `ES-VVS` (Prof. Rafael), `ES-CCS` (Prof. Matheus), `ES-GCE` (Prof. Alexandre), `ES-PI6` (Prof. Carlos Alberto Mendes), `ES-SCD` (Prof. Henrique Almeida Prado).
  - **Contas do Seed:** `coord.es@unifio.edu.br` (`ADMIN`), `carlos.mendes@unifio.edu.br` (`PROFESSOR`), `henrique.almeida@unifio.edu.br` (`PROFESSOR`), `aluno.es@unifio.edu.br` (`STUDENT`).
  - **Turnos oficiais:** `19:15–20:55` e `21:10–22:50` no fuso `America/Sao_Paulo (UTC-3)`.

## 5. Critérios de Aceitação (Verificáveis)

- **CA-01 — Fuso Horário Oficial (`backend/src/utils/timezone.ts`):**
  - **Dado** timestamps UTC na fronteira de virada de dia (ex: `2026-11-10T01:30:00.000Z`, equivalente a segunda-feira `22:30` em `America/Sao_Paulo`)
  - **Quando** `extractSaoPauloParts`, `buildSaoPauloDate`, `getSaoPauloDayBounds` e `doTimesOverlap` forem executados
  - **Então** `dayOfWeek` deve permanecer `1` (Segunda-feira), `timeHHmm` deve ser `'22:30'`, `dateISO` deve ser `'2026-11-09'` e sobreposições de faixas `19:15–20:55` e `21:10–22:50` devem ser calculadas sem erro de fronteira.

- **CA-02 — Motor de Ocupação e 6 Níveis de Precedência (`OccupancyEngineService.ts`):**
  - **Dado** um ambiente modelado com dados reais da UNIFIO (ex: Sala `208` / `210` / `725`) em cenários combinados de inativação, impedimentos (`UNUSABLE` e `BLOCKED`), transferência recebida (`ROOM_TRANSFER`), grade oficial (`Schedule`) e cancelamento (`CANCELLATION`)
  - **Quando** `evaluateEnvironment` e `evaluateAllEnvironments` forem chamados em horários de `America/Sao_Paulo`
  - **Então** o status, `precedenceLevel` (`1` a `6`), `hexColor` (`#6b7280`, `#ef4444`, `#eab308`, `#3b82f6`, `#22c55e`), `currentOccupation`, `activeChange`, `activeImpediment`, `nextScheduledOccupation`, filtros (`search`, `blockCode`, `floorLevel`, `status`) e `summary` devem corresponder estritamente à árvore da `RN12`.

- **CA-03 — Validação de Alocação e Conflitos (`validateEnvironmentAvailabilityForAllocation`):**
  - **Dado** uma tentativa de alocar grade oficial ou transferência para uma sala destino (`210`, `305`, `709`)
  - **Quando** a sala estiver inativa (`RN06`), com impedimento no período (`RN05`/`RN07`), com aula oficial sobreposta (`RN10`) ou com outra transferência recebida concorrente (`RN10`), bem como quando a aula original da sala destino tiver sido liberada por `OperationalChange` no período
  - **Então** deve retornar `{ available: false, reason }` nos cenários de bloqueio/conflito e `{ available: true }` quando livre ou liberada por alteração operacional.

- **CA-04 — Autenticação JWT e RBAC (`auth.middleware.ts`, `AuthController.ts`, `AuthService.ts`):**
  - **Dado** os usuários oficiais do seed (`coord.es@unifio.edu.br`, `carlos.mendes@unifio.edu.br`, `aluno.es@unifio.edu.br`)
  - **Quando** requisições forem enviadas para `POST /api/v1/auth/login`, `GET /api/v1/auth/me` e rotas protegidas administrativas
  - **Então** credenciais válidas retornam JWT e perfil correto; ausência de token retorna `401 MISSING_TOKEN`; token inválido retorna `401 INVALID_TOKEN`; e `STUDENT`/`PROFESSOR` em rotas administrativas retornam `403 FORBIDDEN_ADMIN_ONLY` (`RN08`).

- **CA-05 — Agenda Acadêmica (`GET /api/v1/schedules/agenda` e `ScheduleService.ts`):**
  - **Dado** as alocações reais do seed da UNIFIO (ex: `6º Termo A` com transferência ativa `208 -> 210` e `6º Termo B` normal na Sala `725`)
  - **Quando** `GET /api/v1/schedules/agenda` for consultado por `dayOfWeek`, `classGroupId`, `professorId`, `environmentId`, `search` e `at` (incluindo sábado/domingo sem `dayOfWeek`)
  - **Então** deve retornar `operationalStatus` (`NORMAL`, `TRANSFERRED`, `CANCELLED`), `plannedEnvironment` vs `effectiveEnvironment`, `activeAlerts` deduplicados e fallback para Segunda-feira (`selectedDayOfWeek = 1`) em fins de semana.

- **CA-06 — Operações Administrativas, Impedimentos e Revogação (`OperationService.ts` e rotas `/api/v1/operations/*`, `/api/v1/impediments/:id/release`):**
  - **Dado** um administrador autenticado operando sobre salas reais em transações isoladas de teste
  - **Quando** registrar `ROOM_TRANSFER` (com ou sem impedimento na origem), `CANCELLATION`, liberar impedimento com `revertAssociatedTransfers = true` ou revogar alteração operacional (`RN09`)
  - **Então** o banco deve persistir atomicamente as entidades e os registros em `AuditHistory` (`MANUAL_ADMIN`), além de emitir o evento Socket.IO `occupancy:updated`.

- **CA-07 — CRUDs Estruturais, Catálogo Acadêmico, Alocação de Grade e Auditoria (`CrudService.ts`, `ScheduleService.ts`, `AuditController.ts`, `error.middleware.ts`):**
  - **Dado** um administrador autenticado e rotas públicas/administrativas de estrutura e catálogo
  - **Quando** consultar `/api/v1/health`, `/api/v1/blocks`, `/api/v1/floors`, `/api/v1/environments`, `/api/v1/academic/catalog`, `/api/v1/audit-history` e executar criações/inativações (`Block`, `Floor`, `Environment` validando 3 dígitos `D10/D11`, `Professor`, `Subject`, `ClassGroup`, `Lesson`, `Schedule` e tratamento `P2002`)
  - **Então** todos os contratos HTTP (`200`, `201`, `400`, `404`, `409`) devem corresponder ao comportamento real e preservar exclusão lógica (`isActive = false`).

- **CA-08 — Agendador Automático de Turnos (`backend/src/websocket/shiftScheduler.ts`):**
  - **Dado** um relógio fake configurado para os horários de virada de turno em `America/Sao_Paulo` (`19:15`, `20:55`, `21:10`, `22:50`) em dia útil e no domingo (`dayOfWeek = 0`)
  - **Quando** `startShiftTransitionScheduler` disparar o ciclo de `15s`
  - **Então** deve registrar `AuditHistory` (`AUTOMATIC_ENGINE`) e emitir `occupancy:updated` exatamente uma vez por `triggerKey` em dias úteis/sábados e permanecer silencioso no domingo.

- **CA-09 — Geometria Espacial 2D e Apresentação no Frontend (`spatialTypes.ts`, `buildSpatialNodes.ts`):**
  - **Dado** o catálogo `RAW_SPATIAL_DEFINITIONS` e DTOs reais no formato `EvaluatedEnvironmentDTO` para as salas `208` (impedida com transferência de saída), `210` (recebendo transferência) e `725` (ocupada/livre com próxima aula)
  - **Quando** `toWorldCoords`, `resolveLiveRoomPresentation` e `buildSpatialNodes` forem executados
  - **Então** as coordenadas globais SVG devem refletir a rotação trigonométrica correta e todos os nós devem refletir os textos de apresentação sem depender de mocks genéricos.

- **CA-10 — Suíte Diagnóstica dos Bugs Latentes (`TECH_DEBT.md` Seção 4: `4.1` a `4.6`):**
  - **Dado** os 6 cenários reais mapeados na Seção 4 de `docs/TECH_DEBT.md`
  - **Quando** os testes diagnósticos forem executados sobre o código atual
  - **Então** cada caso deve comprovar de forma reproduzível e rastreável o comportamento atual e documentar via asserções ou marcação explícita o contrato que será corrigido nas próximas Specs.
