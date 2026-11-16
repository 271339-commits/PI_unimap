# PLAN 002 — Abstração e Modularização do Motor de Ocupação (`OccupancyEngineService`)

- **Spec de Referência:** [SPEC.md](./SPEC.md)
- **Status:** AGUARDANDO APROVAÇÃO
- **Porte da Mudança:** MÉDIO (Refatoração estrutural interna no Backend, 0 alterações em schema/rotas/frontend)

---

## 1. Diagnóstico da Área Afetada (Verificado no Código)
- **`backend/src/services/OccupancyEngineService.ts` (linhas 1–709):**
  - **Linhas 31–112 (`evaluateAllEnvironments`):** Extrai partes temporais em `America/Sao_Paulo` (`extractSaoPauloParts`), consulta `environmentRepository.findAllForOccupancy`, mapeia `evaluateEnvironment`, executa busca textual em memória em 4 subobjetos (`item`, `currentOccupation`, `activeChange`, `nextScheduledOccupation`), filtra por `status` e agrega o contador `summary`.
  - **Linhas 123–281 (`evaluateEnvironment`):** Avalia sequencialmente os 6 níveis de precedência (`INACTIVE`, `UNUSABLE`, `BLOCKED`, `OCCUPIED` via transferência, `OCCUPIED` via grade oficial e `FREE`), embutindo literais de cor hexadecimal (`#6b7280`, `#ef4444`, `#eab308`, `#3b82f6`, `#22c55e`), nomes de cor (`GRAY`, `RED`, `YELLOW`, `BLUE`, `GREEN`) e rótulos em português (`Inativo`, `Inutilizável`, `Impedido`, `Ocupado`, `Livre`).
  - **Linhas 286–591 (Métodos privados de resolução):** `findActiveImpediment` (linhas 286–309), `findActiveIncomingRoomTransfer` (linhas 314–395, montando `formattedNotice` na linha 388), `findActiveOfficialScheduleWithoutChange` (linhas 400–444), `findOutgoingOperationalChange` (linhas 450–528, montando `formattedNotice` nas linhas 498–501) e `computeNextScheduledOccupation` (linhas 534–591).
  - **Linhas 598–705 (`validateEnvironmentAvailabilityForAllocation`):** Consulta `environmentRepository.findByIdForOccupancy` e valida `RN06` (sala inativa), `RN05`/`RN07` (impedimentos sobrepostos) e `RN10` (conflitos com `officialSchedules` não liberadas por `OperationalChange` e conflitos com `transferredChanges`).
- **Consumidores verificados no repositório (6 arquivos):**
  1. `backend/src/controllers/OccupancyController.ts` (linhas 2 e 41): importa `occupancyEngineService` e chama `evaluateAllEnvironments`.
  2. `backend/src/services/OperationService.ts` (linhas 12 e 128): importa `occupancyEngineService` e chama `validateEnvironmentAvailabilityForAllocation`.
  3. `backend/src/services/ScheduleService.ts` (linhas 8 e 238): importa `occupancyEngineService` e chama `validateEnvironmentAvailabilityForAllocation`.
  4. `backend/tests/unit/occupancyEngine.precedence.spec.ts` (linhas 4, 31, 60, 87, 103, 116, 137, 155, 158, 161): importa `occupancyEngineService` e testa `evaluateEnvironment` e `evaluateAllEnvironments`.
  5. `backend/tests/unit/occupancyEngine.allocation.spec.ts` (linhas 4, 26, 45, 73, 98, 125, 136, 163, 181): importa `occupancyEngineService` e testa `validateEnvironmentAvailabilityForAllocation`.
  6. `backend/tests/integration/techDebt.bugs.spec.ts` (linhas 6 e 105): importa `occupancyEngineService` e chama `evaluateEnvironment`.
- **Colisão com `TECH_DEBT.md`:**
  - Resolve integralmente o **Item #1 da Seção 1** (`OccupancyEngineService.ts` com 629 linhas de código / 709 físicas) e mitiga o **Item 1.1.2** (acoplamento de cores hexadecimais e `formattedNotice` no motor de domínio).
  - Toca nas regiões onde residem os **Bugs `4.4`** (linhas 627–643) e **`4.5`** (linha 156). Conforme decisão explícita do usuário no `/grill-me`, o comportamento atual será preservado sem alterações funcionais nesta Spec (garantindo que `techDebt.bugs.spec.ts` continue passando), deixando a correção lógica de `4.4` e `4.5` para uma Spec subsequente.

---

## 2. Abordagem Escolhida e Alternativas
Aplicaremos o padrão **Facade + Domain Modules** (Strangler Fig Pattern):
1. Criar a subpasta `backend/src/services/occupancy/` com 5 módulos de responsabilidade única (`<= 190 linhas` cada): `occupancyPresentation.ts`, `occupancyChangeResolvers.ts`, `occupancyPrecedenceEvaluator.ts`, `occupancySearchFilter.ts` e `occupancyAllocationValidator.ts` (mais `index.ts`).
2. Manter `OccupancyEngineService.ts` (`~80 linhas`) como **Facade** que delega para esses módulos, preservando a classe `OccupancyEngineService`, o singleton `occupancyEngineService` e as assinaturas exatas dos 3 métodos públicos (`evaluateAllEnvironments`, `evaluateEnvironment`, `validateEnvironmentAvailabilityForAllocation`).
3. Preservar 100% do payload HTTP em `EvaluatedEnvironmentDTO` e `ActiveOperationalChangeDTO` marcando `statusLabel`, `visualColor`, `hexColor` e `formattedNotice` com `@deprecated` em `backend/src/types/occupancy.types.ts`, conforme protocolo `worktrees-backend-frontend` (§3.2).

---

## 3. Mapa de Arquivos Afetados

| Caminho | Camada | Linhas Atuais -> Estimadas | Ação | O que muda e por quê |
| :--- | :--- | :---: | :---: | :--- |
| `backend/src/types/occupancy.types.ts` | Backend (Types) | `143 -> ~168` | Modificar | Anotar `@deprecated` nos campos de UI (`statusLabel`, `visualColor`, `hexColor`, `formattedNotice`) e exportar `StatusVisualPresentation`, `AllocationAvailabilityParams` e `AllocationAvailabilityResult` |
| `backend/src/services/occupancy/occupancyPresentation.ts` | Backend (Service/Presenter) | `0 -> ~75` | Criar | Isolar mapeamento de cores/rótulos (`STATUS_PRESENTATION_MAP`, `resolveStatusPresentation`) e construtores de frases (`formatIncomingTransferNotice`, `formatOutgoingChangeNotice`) |
| `backend/src/services/occupancy/occupancyChangeResolvers.ts` | Backend (Service/Domain) | `0 -> ~185` | Criar | Funções puras de resolução temporal: `findActiveImpediment`, `findActiveIncomingRoomTransfer`, `findActiveOfficialScheduleWithoutChange`, `findOutgoingOperationalChange` e `computeNextScheduledOccupation` |
| `backend/src/services/occupancy/occupancyPrecedenceEvaluator.ts` | Backend (Service/Domain) | `0 -> ~145` | Criar | Função pura `evaluateEnvironmentPrecedence(env, spParts)` com a árvore de 6 níveis de precedência (`RN12`) |
| `backend/src/services/occupancy/occupancySearchFilter.ts` | Backend (Service/Domain) | `0 -> ~95` | Criar | Funções puras `matchesOccupancySearch`, `filterEvaluatedEnvironments` e `summarizeEvaluatedEnvironments` |
| `backend/src/services/occupancy/occupancyAllocationValidator.ts` | Backend (Service/Domain) | `0 -> ~130` | Criar | Função pura `evaluateEnvironmentAllocationAvailability` e função assíncrona `validateEnvironmentAvailabilityForAllocation` (`RN05`, `RN06`, `RN07`, `RN10`) |
| `backend/src/services/occupancy/index.ts` | Backend (Service) | `0 -> ~25` | Criar | Barrel export dos submódulos de ocupação |
| `backend/src/services/OccupancyEngineService.ts` | Backend (Service/Facade) | `709 -> ~80` | Modificar | Transformar em Facade enxuta delegando para ` './occupancy'`, mantendo os 3 métodos públicos e o singleton `occupancyEngineService` |
| `backend/tests/unit/occupancyModules.spec.ts` | Backend (Tests) | `0 -> ~135` | Criar | Testes unitários diretos para os submódulos extraídos (`occupancyPresentation`, `occupancySearchFilter`, `occupancyAllocationValidator`) com fixtures reais UNIFIO |

---

## 4. Impacto em Schema, Contratos, Dependências e Infra
- **Prisma (`schema.prisma` / `seed.ts`):** Sem alterações.
- **API `/api/v1/*` & Socket.IO (`occupancy:updated`):** Zero alteração de formato JSON ou eventos emitidos; 100% retrocompatível com o cache do TanStack Query e componentes do frontend.
- **Novas Dependências (`AGENTS.md` Regra 4):** Nenhuma.
- **Deploy (`Dockerfile`, `docker-compose.yml`, `nginx.conf`):** Sem alterações (`tsc` compila automaticamente todos os arquivos em `backend/src/**/*.ts`).

---

## 5. Estratégia de Verificação (Por Critério de Aceitação)

| CA | Tipo de Verificação | Comando / Roteiro Exato | O que será validado |
| :--- | :--- | :--- | :--- |
| CA-01 | Typecheck + Teste Unitário | `cd backend; npx tsc --noEmit; npx vitest run tests/unit/occupancyModules.spec.ts` | Mapeamento exato de cores/rótulos e avisos textuais em `occupancyPresentation.ts` e ausência de literais hexadecimais nos módulos de domínio |
| CA-02 | Teste Unitário (Precedência) | `cd backend; npx vitest run tests/unit/occupancyEngine.precedence.spec.ts` | 6 níveis de precedência (`INACTIVE`, `UNUSABLE`, `BLOCKED`, `ROOM_TRANSFER`, `SCHEDULE`, `FREE`) e `nextScheduledOccupation` no fuso `America/Sao_Paulo` |
| CA-03 | Teste Unitário (Busca e Sumário) | `cd backend; npx vitest run tests/unit/occupancyEngine.precedence.spec.ts tests/unit/occupancyModules.spec.ts` | Busca textual em memória (`matchesOccupancySearch`), filtro por `status` e contagem `summary` |
| CA-04 | Teste Unitário (Alocação) | `cd backend; npx vitest run tests/unit/occupancyEngine.allocation.spec.ts tests/unit/occupancyModules.spec.ts` | Validação `RN05`, `RN06`, `RN07` e `RN10` (`validateEnvironmentAvailabilityForAllocation` e `evaluateEnvironmentAllocationAvailability`) |
| CA-05 | Auditoria de Linhas + Suíte Completa + Build | `cd backend; npx tsc --noEmit; npm test; npm run build` | Todos os arquivos de `src/services/occupancy/` e `OccupancyEngineService.ts` com `<= 200` linhas e 100% dos testes unitários e de integração verdes |

---

## 6. Riscos e Plano de Rollback

| Risco | Probabilidade | Impacto | Mitigação |
| :--- | :---: | :---: | :--- |
| Quebra de importação em controladores, serviços ou testes existentes | Baixa | Alto | Manter `OccupancyEngineService` e `occupancyEngineService` no caminho exato `backend/src/services/OccupancyEngineService.ts` com assinaturas idênticas |
| Divergência sutil na ordem de avaliação de `outgoingChange` ou `nextScheduledOccupation` | Baixa | Alto | Preservar exatamente a mesma sequência de chamadas em `occupancyPrecedenceEvaluator.ts` e rodar `occupancyEngine.precedence.spec.ts` a cada tarefa |
| Algum submódulo exceder 200 linhas durante a extração | Baixa | Médio | Separar `occupancyChangeResolvers.ts` (`~185 linhas`) de `occupancyPrecedenceEvaluator.ts` (`~145 linhas`) e conferir contagem de linhas no Checker |

- **Rollback:** Executar `git checkout -- backend/src/services/OccupancyEngineService.ts backend/src/types/occupancy.types.ts` e remover `backend/src/services/occupancy/` e `backend/tests/unit/occupancyModules.spec.ts`.

---

## 7. Revisão Crítica Adversarial (Auditoria Pré-Execução)
- [x] Todos os arquivos, símbolos e rotas citados foram verificados no código real? (`OccupancyEngineService.ts`, `occupancy.types.ts`, `environment.repository.ts`, `timezone.ts` e os 6 importadores verificados via busca global).
- [x] Todos os arquivos consumidores/importadores foram incluídos no mapa? (`OccupancyController.ts`, `OperationService.ts`, `ScheduleService.ts` e os 3 arquivos de teste continuam importando `OccupancyEngineService.ts` sem necessidade de alterar seus imports).
- [x] Respeita `AGENTS.md` (`<= 200` linhas por arquivo novo/modificado, sem dados fixos de UI misturados na lógica de domínio, zero dependências novas)?
- [x] Respeita `DOMAIN.md` (`RN01–RN12`, fuso `America/Sao_Paulo`, status físico efêmero)?
- [x] Nível de Confiança: `ALTA`
