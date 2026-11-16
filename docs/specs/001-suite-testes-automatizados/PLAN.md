# PLAN 001 — Suíte Completa de Testes Automatizados (Backend e Frontend)

- **Spec de Referência:** [SPEC.md](./SPEC.md)
- **Status:** AGUARDANDO APROVAÇÃO (Regra 4 do `AGENTS.md` — instalação de `devDependencies`)
- **Porte da Mudança:** MÉDIO/GRANDE (Infraestrutura de testes + cobertura completa sem alterar código de produção)

---

## 1. Diagnóstico da Área Afetada (Verificado no Código)
- **`backend/package.json` (linhas 6-39):** Possui scripts `dev`, `build`, `start`, `typecheck`, `prisma:*`, mas não possui script `test` nem dependências de teste.
- **`frontend/package.json` (linhas 6-30):** Possui scripts `dev`, `build`, `typecheck`, `preview`, mas não possui script `test` nem dependências de teste.
- **`backend/src/app.ts` (linhas 1-20):** Já exporta `export const app = express();` isolado de `server.ts` (que inicia a porta HTTP e o scheduler), permitindo testar todas as 19 rotas de `backend/src/routes/index.ts` em memória via `supertest(app)` sem abrir porta TCP concorrente.
- **`backend/src/services/OccupancyEngineService.ts` (linhas 123-281 e 598-705):** O método `evaluateEnvironment(env, spParts)` é puro (sem IO) e recebe `EnvironmentWithOccupancyRelations` + `SaoPauloDateTimeParts`, permitindo testes unitários determinísticos de alta velocidade. Já `validateEnvironmentAvailabilityForAllocation` e `evaluateAllEnvironments` consultam `environmentRepository`.
- **`backend/src/services/OperationService.ts`, `ScheduleService.ts`, `CrudService.ts`:** Acessam `prisma.*` diretamente (conforme apontado em `docs/TECH_DEBT.md` §1.1.2) e disparam `emitOccupancyUpdated` (`backend/src/websocket/socket.ts`). Portanto, a forma mais fidedigna e sem alucinação de testar essas camadas é via **testes de integração reais contra o PostgreSQL + Prisma** (espiando `emitOccupancyUpdated` apenas para validar o payload emitido) após garantir limpeza dos registros criados pelo próprio teste.
- **`backend/prisma/seed.ts` (linhas 13-661):** Popula o banco com os 4 blocos, 7 andares, 12 salas (`102`, `104`, `208`, `210`, `305`, `705`, `709`, `711`, `712`, `713`, `725`, `730`), 70+ horários e cenário ativo de transferência `208 -> 210`.

---

## 2. Abordagem Escolhida
Implementar uma arquitetura de testes em **2 camadas complementares**, 100% aderente às entidades reais da UNIFIO (`backend/prisma/seed.ts`):
1. **Camada Unitária (Rápida, `< 1s`, sem banco):**
   - `timezone.ts`, `OccupancyEngineService.evaluateEnvironment` (6 níveis de precedência), `OccupancyEngineService.validateEnvironmentAvailabilityForAllocation` (via `vi.spyOn(environmentRepository, 'findByIdForOccupancy')` com fixtures reais da UNIFIO), `shiftScheduler.ts` (via `vi.useFakeTimers()` e spy em `auditRepository`/`socket`) e `spatialTypes.ts` / `buildSpatialNodes.ts` no frontend.
2. **Camada de Integração HTTP + Prisma Real (`supertest(app)`):**
   - Executa chamadas HTTP reais nas 19 rotas de `/api/v1/*` usando o PostgreSQL local populado pelo seed oficial da UNIFIO.
   - Todo registro criado durante um teste de integração (`Block`, `Floor`, `Environment`, `Professor`, `Subject`, `ClassGroup`, `Lesson`, `Schedule`, `OperationalChange`, `Impediment`, `AuditHistory`) recebe um sufixo/identificador rastreável (ou guarda seus IDs) e é removido no `afterEach` / `afterAll` na ordem correta de chaves estrangeiras para manter o banco intacto após a execução.
   - **Nota sobre execução sequencial no PostgreSQL:** Os arquivos de integração compartilham o mesmo banco PostgreSQL (`backend/.env`). No `backend/vitest.config.ts`, configuraremos `fileParallelism: false` para impedir condições de corrida entre suítes de integração, mantendo execução ultrarrápida.

---

## 3. Solicitação Explícita de Dependências (`AGENTS.md` Regra 4)
Nenhuma biblioteca de produção será adicionada. Solicitamos aprovação exclusivamente para estas **`devDependencies`**:

| Pacote | Alvo | Versão | Uso |
| :--- | :--- | :---: | :--- |
| `vitest` | `backend/package.json` | `^3.0.0` | Executor de testes unitários e de integração com suporte nativo a TypeScript ESM/CJS |
| `supertest` | `backend/package.json` | `^7.0.0` | Requisições HTTP em memória contra o `app` Express sem abrir porta de rede |
| `@types/supertest` | `backend/package.json` | `^6.0.2` | Tipagens TypeScript para o `supertest` (`strict: true`) |
| `vitest` | `frontend/package.json` | `^3.0.0` | Executor de testes unitários das funções puras de geometria espacial e apresentação |

---

## 4. Mapa de Arquivos Afetados

| Caminho | Camada | Linhas Atuais -> Estimadas | Ação | O que muda e por quê |
| :--- | :--- | :---: | :---: | :--- |
| `backend/package.json` | Backend | `41 -> 48` | Modificar | Adicionar scripts `test` / `test:watch` e `devDependencies` (`vitest`, `supertest`, `@types/supertest`) |
| `backend/vitest.config.ts` | Backend | `0 -> 22` | Criar | Configurar ambiente Node, `fileParallelism: false` e pattern `tests/**/*.spec.ts` |
| `backend/tests/helpers/unifioFixtures.ts` | Backend | `0 -> 185` | Criar | Builders tipados espelhando salas reais (`208`, `210`, `725`), turmas (`6º Termo A`) e `EvaluatedEnvironmentDTO` |
| `backend/tests/helpers/dbCleanup.ts` | Backend | `0 -> 95` | Criar | Helper para limpeza determinística de registros temporários criados nos testes de integração |
| `backend/tests/unit/timezone.spec.ts` | Backend | `0 -> 95` | Criar | Cobertura de `CA-01` (virada UTC vs `America/Sao_Paulo`, `doTimesOverlap`, bounds) |
| `backend/tests/unit/occupancyEngine.precedence.spec.ts` | Backend | `0 -> 185` | Criar | Cobertura de `CA-02` (níveis 1–6, `nextScheduledOccupation`, filtros e `summary`) |
| `backend/tests/unit/occupancyEngine.allocation.spec.ts` | Backend | `0 -> 160` | Criar | Cobertura de `CA-03` (`RN05`, `RN06`, `RN07`, `RN10`, sala liberada por alteração) |
| `backend/tests/unit/shiftScheduler.spec.ts` | Backend | `0 -> 110` | Criar | Cobertura de `CA-08` (turnos `19:15`, `20:55`, `21:10`, `22:50`, domingo e deduplicação) |
| `backend/tests/integration/auth.rbac.spec.ts` | Backend | `0 -> 125` | Criar | Cobertura de `CA-04` (login `ADMIN`/`PROFESSOR`/`STUDENT`, `/auth/me`, `401` e `403`) |
| `backend/tests/integration/occupancy.agenda.spec.ts` | Backend | `0 -> 165` | Criar | Cobertura de `CA-02` e `CA-05` (`/environments/occupancy` e `/schedules/agenda` sobre seed oficial) |
| `backend/tests/integration/operations.impediments.spec.ts` | Backend | `0 -> 185` | Criar | Cobertura de `CA-06` (`/operations/register`, `/active`, `/revoke`, `/impediments/:id/release`) |
| `backend/tests/integration/crud.schedules.audit.spec.ts` | Backend | `0 -> 195` | Criar | Cobertura de `CA-07` (rotas `/health`, `/blocks`, `/floors`, `/environments`, `/academic/*`, `/schedules`, `/audit-history`) |
| `backend/tests/integration/techDebt.bugs.spec.ts` | Backend | `0 -> 180` | Criar | Cobertura de `CA-10` (diagnóstico reproduzível dos bugs `4.1` a `4.6` de `TECH_DEBT.md`) |
| `frontend/package.json` | Frontend | `34 -> 39` | Modificar | Adicionar script `test` e `devDependency` `vitest` |
| `frontend/vitest.config.ts` | Frontend | `0 -> 15` | Criar | Configurar Vitest no frontend (`environment: 'node'`, `include: ['src/**/*.spec.ts']`) |
| `frontend/src/constants/spatial/__tests__/spatialNodes.spec.ts` | Frontend | `0 -> 145` | Criar | Cobertura de `CA-09` (`toWorldCoords`, `resolveLiveRoomPresentation`, `buildSpatialNodes`) |

> **Observação sobre regra de 200 linhas:** Embora a regra do `AGENTS.md` se aplique a arquivos de componentes/views, todos os arquivos de teste e helpers planejados serão mantidos abaixo de 200 linhas para facilitar leitura e manutenção no Loop.

---

## 5. Estratégia de Verificação (Pré-requisitos e Comandos)
- **Pré-requisito para Testes de Integração:** PostgreSQL ativo (`docker compose up -d` ou instância configurada em `backend/.env`) e seed executado (`cd backend; npx prisma db push; npm run prisma:seed`).
- **Verificação por Tarefa:**
  - `cd backend; npx tsc --noEmit`
  - `cd backend; npm test` (ou arquivo específico `npx vitest run tests/unit/timezone.spec.ts`)
  - `cd frontend; npx tsc --noEmit; npm test; npm run build`

---

## 6. Riscos e Plano de Rollback

| Risco | Probabilidade | Impacto | Mitigação |
| :--- | :---: | :---: | :--- |
| Concorrência entre testes de integração no mesmo PostgreSQL | Média | Médio | Configurar `fileParallelism: false` no `backend/vitest.config.ts` e isolar registros por sufixo único + cleanup no `afterAll` |
| Banco local desligado ou sem seed ao rodar integração | Média | Médio | Checar pré-condição antes de rodar `tests/integration/*`; testes unitários (`tests/unit/*`) rodam sem banco |
| Testes de diagnóstico (`4.1`–`4.6`) confundidos com regressões após futuras correções | Baixa | Baixo | Documentar claramente no título de cada `it(...)` de `techDebt.bugs.spec.ts` que registra o bug latente até a Spec de correção |

- **Rollback:** Como nenhum arquivo de código de produção (`.ts` de `src/` ou `schema.prisma`) é alterado nesta Spec, o rollback consiste em reverter `package.json`, excluir `vitest.config.ts` e as pastas `backend/tests/` e `frontend/src/constants/spatial/__tests__/`.

---

## 7. Revisão Crítica Adversarial (Auditoria Pré-Execução)
- [x] **Existência verificada:** Todos os caminhos citados (`backend/src/app.ts`, `backend/src/routes/index.ts`, `OccupancyEngineService.ts`, `OperationService.ts`, `ScheduleService.ts`, `CrudService.ts`, `AuthService.ts`, `timezone.ts`, `shiftScheduler.ts`, `buildSpatialNodes.ts`, `spatialTypes.ts`, `seed.ts`) existem exatamente nesses caminhos no repositório.
- [x] **Cobertura completa das 19 rotas de `routes/index.ts`:** `GET /health`, `POST /auth/login`, `GET /auth/me`, `GET /environments/occupancy`, `GET /schedules/agenda`, `GET /blocks`, `GET /floors`, `GET /environments`, `GET /academic/catalog`, `POST /operations/register`, `GET /operations/active`, `PATCH /operations/:id/revoke`, `PATCH /impediments/:id/release`, `GET /audit-history`, `POST /blocks`, `POST /floors`, `POST /environments`, `PATCH /environments/:id/active`, `POST /professors`, `POST /subjects`, `POST /class-groups`, `POST /lessons`, `POST /schedules`, `PATCH /schedules/:id/deactivate` (24 endpoints ao todo) todos mapeados entre `CA-04`, `CA-05`, `CA-06` e `CA-07`.
- [x] **Aderência `AGENTS.md`:** Regra 4 respeitada (solicitação explícita antes de alterar `package.json`); nenhum componente/view alterado; zero dados fakes.
- [x] **Aderência `DOMAIN.md`:** `RN01–RN12` e fuso `America/Sao_Paulo` validados explicitamente em `CA-01`, `CA-02` e `CA-03`.
- [x] **Nível de Confiança:** `ALTA` — depende apenas da aprovação das `devDependencies` e da disponibilidade do PostgreSQL local com seed para os testes de integração.
