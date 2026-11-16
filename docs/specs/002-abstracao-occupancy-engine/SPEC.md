# SPEC 002 — Abstração e Modularização do Motor de Ocupação (`OccupancyEngineService`)

- **Status:** AGUARDANDO APROVAÇÃO
- **Autor / Solicitante:** Engenharia UNIFIO (`/grill-me` + `spec-driven-workflow`)
- **Referências:** [AGENTS.md](../../../AGENTS.md) · [ARCHITECTURE.md](../../ARCHITECTURE.md) · [DOMAIN.md](../../DOMAIN.md) · [TECH_DEBT.md](../../TECH_DEBT.md)

---

## 1. Problema e Objetivo
- **Problema atual:** O arquivo `backend/src/services/OccupancyEngineService.ts` possui **709 linhas físicas** (**629 linhas** contabilizadas na auditoria do `TECH_DEBT.md`, item #1 de severidade 🔴 Alta). Ele acumula 5 responsabilidades distintas em uma única classe monolítica: (1) avaliação da árvore de 6 níveis de precedência (`RN12`), (2) resolução temporal de impedimentos, transferências, grade oficial e próxima aula, (3) filtragem textual em memória (`search`/`status`) e sumarização contábil, (4) formatação de textos de interface (`formattedNotice`, `statusLabel`) e cores hexadecimais (`#22c55e`, `#3b82f6`, `#eab308`, `#ef4444`, `#6b7280`), e (5) validação de disponibilidade e conflitos de alocação (`RN05`, `RN06`, `RN07`, `RN10`).
- **Objetivo esperado:** Decompor `OccupancyEngineService.ts` aplicando o padrão *Strangler Fig* e *Facade* em módulos coesos e puros dentro de `backend/src/services/occupancy/`, garantindo que **nenhum arquivo ultrapasse 200 linhas** (`OccupancyEngineService.ts` reduzido para `~80 linhas`), isolando as regras de apresentação (`@deprecated` no DTO para 100% de retrocompatibilidade HTTP) e mantendo comportamento funcional 100% idêntico validado pela suíte automatizada da Spec 001.
- **Perfis impactados:** Arquitetura de Backend (transparente para `STUDENT`, `PROFESSOR` e `ADMIN`, mantendo 100% dos contratos REST em `/api/v1/*` e WebSocket `occupancy:updated`).

## 2. Regras de Domínio e Diretrizes Aplicáveis
- **Regras de Negócio (`DOMAIN.md`):**
  - `RN12`: Status físico efêmero (`INACTIVE`, `UNUSABLE`, `BLOCKED`, `OCCUPIED`, `FREE`) calculado dinamicamente em memória no fuso `America/Sao_Paulo`.
  - Árvore estrita de 6 níveis de precedência: `1: INACTIVE (RN06)` > `2: UNUSABLE (RN07)` > `3: BLOCKED (RN05)` > `4: ROOM_TRANSFER (RN04)` > `5: SCHEDULE (RN01)` > `6: FREE (RN11)`.
  - `RN05`, `RN06`, `RN07`, `RN10`: Regras de bloqueio e conflito de horário na validação de alocação (`validateEnvironmentAvailabilityForAllocation`).
- **Regras de Arquitetura (`AGENTS.md`, `refatoracao-segura` e `worktrees-backend-frontend`):**
  - Separação estrita entre lógica de domínio e formatação/apresentação visual;
  - Limite máximo de `200 linhas` por arquivo para facilitar manutenção e testes isolados;
  - Retrocompatibilidade obrigatória de contratos DTO (`EvaluatedEnvironmentDTO`, `ActiveOperationalChangeDTO`, `OccupancyEvaluationResponse`): manter `statusLabel`, `visualColor`, `hexColor` e `formattedNotice` anotados com `@deprecated` no tipo, delegando seu preenchimento ao módulo isolado `occupancyPresentation.ts`;
  - Zero novas dependências em `backend/package.json` (Regra 4 do `AGENTS.md`).

## 3. Escopo e Fora de Escopo
### Dentro do escopo
- Extração da camada de apresentação e formatação de avisos/cores para `backend/src/services/occupancy/occupancyPresentation.ts`.
- Extração dos resolvedores de impedimentos, transferências, grade oficial e próxima aula para `backend/src/services/occupancy/occupancyChangeResolvers.ts`.
- Extração do motor puro de decisão dos 6 níveis de precedência para `backend/src/services/occupancy/occupancyPrecedenceEvaluator.ts`.
- Extração da busca textual em memória (`search`), filtro por `status` e cálculo de `summary` para `backend/src/services/occupancy/occupancySearchFilter.ts`.
- Extração da validação de disponibilidade e conflitos de alocação (`RN05`, `RN06`, `RN07`, `RN10`) para `backend/src/services/occupancy/occupancyAllocationValidator.ts`.
- Refatoração de `backend/src/services/OccupancyEngineService.ts` como *Facade* enxuta mantendo a mesma assinatura pública (`evaluateAllEnvironments`, `evaluateEnvironment`, `validateEnvironmentAvailabilityForAllocation`) e exportação singleton (`occupancyEngineService`).
- Anotação `@deprecated` nos campos de apresentação de `backend/src/types/occupancy.types.ts` e exportação dos contratos auxiliares de alocação e apresentação.
- Criação de suíte unitária dedicada (`backend/tests/unit/occupancyModules.spec.ts`) para testar diretamente os novos submódulos puros com fixtures reais da UNIFIO.

### Fora do escopo (NÃO alterar)
- **Qualquer arquivo em `frontend/**`:** O contrato JSON de `GET /api/v1/environments/occupancy` permanece 100% inalterado.
- **Alteração de comportamento nos Bugs `4.4` e `4.5` (`TECH_DEBT.md` Seção 4):** Conforme alinhado no `/grill-me`, esta Spec realiza **refatoração estrutural pura** (comportamento 100% idêntico ao atual). Os bugs `4.4` (impedimento pontual vs. grade semestral) e `4.5` (`Block.isActive` no Nível 1) serão corrigidos em uma Spec subsequente de correção de bugs sob a nova estrutura modular.
- **Outros serviços listados no `TECH_DEBT.md`:** `OperationService.ts`, `CrudService.ts` e `ScheduleService.ts` não terão sua lógica interna alterada nesta Spec.
- **Banco de Dados e Infraestrutura:** Nenhuma alteração em `backend/prisma/schema.prisma`, `backend/prisma/seed.ts`, `Dockerfile`, `docker-compose.yml` ou `nginx.conf`.

## 4. Política de Dados Reais (Zero Fake Data)
- Todos os testes unitários e exemplos dos submódulos devem utilizar **exclusivamente** entidades reais de `backend/prisma/seed.ts` e `backend/tests/helpers/unifioFixtures.ts`:
  - **Blocos:** `'1'` (`Bloco 1 - Central 01`), `'2'` (`Bloco 2 - Central 02`), `'3'` (`Bloco 3 - Central 03`), `'7'` (`Bloco 7 - Central 07`).
  - **Salas:** `'102'`, `'104'`, `'208'`, `'210'`, `'305'`, `'705'`, `'709'`, `'711'`, `'712'`, `'713'`, `'725'`, `'730'`.
  - **Turmas, Disciplinas e Docentes:** `6º Termo A`, `6º Termo B`, `8º Termo`, `ES-VVS` (`Prof. Rafael`), `ES-CCS` (`Prof. Matheus`), `ES-PI6` (`Prof. Carlos Alberto Mendes`), `ES-TG1` (`Profa. Fernanda`).
  - **Turnos oficiais:** `19:15–20:55` e `21:10–22:50` no fuso `America/Sao_Paulo`.

## 5. Critérios de Aceitação (Verificáveis)

- **CA-01 — Desacoplamento de Apresentação e Retrocompatibilidade DTO (`occupancyPresentation.ts` + `occupancy.types.ts`):**
  - **Dado** qualquer status físico de `EnvironmentPhysicalStatus` (`INACTIVE`, `UNUSABLE`, `BLOCKED`, `OCCUPIED`, `FREE`) e eventos operacionais (`ROOM_TRANSFER` de `208` para `210` ou `CANCELLATION` na `102`)
  - **Quando** `resolveStatusPresentation`, `formatIncomingTransferNotice` e `formatOutgoingChangeNotice` forem executados
  - **Então** devem produzir exatamente os rótulos (`Inativo`, `Inutilizável`, `Impedido`, `Ocupado`, `Livre`), cores semânticas (`GRAY`, `RED`, `YELLOW`, `BLUE`, `GREEN`), hexadecimais (`#6b7280`, `#ef4444`, `#eab308`, `#3b82f6`, `#22c55e`) e frases `formattedNotice` esperadas pelo frontend, estando esses campos marcados com `@deprecated` em `backend/src/types/occupancy.types.ts`, sem nenhuma string hexadecimal ou template de frase presente nos módulos de domínio puro.

- **CA-02 — Modularização da Árvore de 6 Níveis e Resolvedores (`occupancyChangeResolvers.ts` + `occupancyPrecedenceEvaluator.ts`):**
  - **Dado** um ambiente `EnvironmentWithOccupancyRelations` (ex: Salas `102`, `208`, `210`, `725`) e partes temporais `SaoPauloDateTimeParts` no fuso `America/Sao_Paulo` (ex: `2026-11-09T19:30:00.000-03:00`)
  - **Quando** `evaluateEnvironmentPrecedence(env, spParts)` e a fachada `occupancyEngineService.evaluateEnvironment(env, spParts)` forem executados
  - **Então** todos os 6 níveis de precedência (`1: INACTIVE` a `6: FREE`), `currentOccupation`, `activeChange`, `activeImpediment` e `nextScheduledOccupation` devem retornar resultado 100% idêntico ao comportamento original, passando integralmente em `backend/tests/unit/occupancyEngine.precedence.spec.ts`.

- **CA-03 — Busca Textual em Memória e Sumarização Isoladas (`occupancySearchFilter.ts`):**
  - **Dado** uma lista de `EvaluatedEnvironmentDTO[]` contendo salas reais avaliadas no fuso `America/Sao_Paulo`
  - **Quando** `filterEvaluatedEnvironments(environments, { search, status })` e `summarizeEvaluatedEnvironments(environments)` forem chamados diretamente ou via `occupancyEngineService.evaluateAllEnvironments(filters)`
  - **Então** o filtro `search` deve corresponder de forma case-insensitive a código/nome da sala, nome do bloco, disciplina/código/professor/turma de `currentOccupation`, `activeChange` e `nextScheduledOccupation`, o filtro `status` deve restringir pelo estado físico exato e o `summary` deve contabilizar `total`, `FREE`, `OCCUPIED`, `BLOCKED`, `INACTIVE` e `UNUSABLE` sem divergência.

- **CA-04 — Validação de Alocação e Conflitos Isolada (`occupancyAllocationValidator.ts`):**
  - **Dado** uma solicitação de validação de disponibilidade para alocação de grade oficial ou transferência de sala em `America/Sao_Paulo`
  - **Quando** `evaluateEnvironmentAllocationAvailability` e `occupancyEngineService.validateEnvironmentAvailabilityForAllocation` forem invocados para sala inexistente, `INACTIVE` (`RN06`), com impedimento `BLOCKED`/`UNUSABLE` (`RN05`/`RN07`), com aula oficial sobreposta (`RN10`), com aula oficial liberada por `OperationalChange` ou com transferência concorrente (`RN10`)
  - **Então** devem retornar `{ available, reason, environment }` idênticos ao contrato esperado por `OperationService.ts`, `ScheduleService.ts` e `backend/tests/unit/occupancyEngine.allocation.spec.ts`.

- **CA-05 — Limite Arquitetural de Linhas (`<= 200 linhas`) e Zero Regressão na Suíte Completa:**
  - **Dado** todos os arquivos criados ou modificados em `backend/src/services/OccupancyEngineService.ts`, `backend/src/services/occupancy/*.ts`, `backend/src/types/occupancy.types.ts` e `backend/tests/unit/occupancyModules.spec.ts`
  - **Quando** for verificada a contagem de linhas de cada arquivo e executados `npx tsc --noEmit` e `npm test` em `backend/`
  - **Então** cada arquivo modificado ou criado deve possuir **no máximo 200 linhas**, o typecheck deve encerrar com zero erros e todas as suítes unitárias e de integração do backend devem passar com 100% de sucesso.
