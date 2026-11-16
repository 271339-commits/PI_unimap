# TASKS 002 — Abstração e Modularização do Motor de Ocupação (`OccupancyEngineService`)

- **Spec:** [SPEC.md](./SPEC.md)
- **Plano:** [PLAN.md](./PLAN.md)
- **Status Global:** AGUARDANDO APROVAÇÃO

---

## Fila de Execução (Loop Engineering)

### [ ] T01 — [BACKEND] Atualizar Contratos em `occupancy.types.ts` e Criar `occupancyPresentation.ts`
- **Depende de:** Aprovação do usuário no Portão de Aprovação
- **CAs atendidos:** CA-01, CA-05
- **Arquivos permitidos:** `backend/src/types/occupancy.types.ts`, `backend/src/services/occupancy/occupancyPresentation.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/**`
- **O que fazer:**
  1. Em `backend/src/types/occupancy.types.ts`: adicionar JSDoc `@deprecated` nos campos de apresentação (`statusLabel`, `visualColor`, `hexColor` em `EvaluatedEnvironmentDTO` e `formattedNotice` em `ActiveOperationalChangeDTO`), mantendo-os obrigatórios no tipo para 100% de retrocompatibilidade, e exportar `StatusVisualPresentation`, `AllocationAvailabilityParams` e `AllocationAvailabilityResult` (mantendo o arquivo `<= 200` linhas).
  2. Criar `backend/src/services/occupancy/occupancyPresentation.ts` (`<= 100` linhas) contendo `STATUS_PRESENTATION_MAP`, `resolveStatusPresentation(status)`, `formatIncomingTransferNotice(originCode, destinationCode, reason)` e `formatOutgoingChangeNotice(type, originCode, destinationCode, reason)`.
- **Checker (Validação):** `cd backend; npx tsc --noEmit`
- **Mensagem de Commit sugerida:** `refactor(backend): extrai modulo de apresentacao e contratos do motor de ocupacao`

### [ ] T02 — [BACKEND] Extrair Resolvedores Temporais e Avaliador de Precedência de 6 Níveis
- **Depende de:** T01
- **CAs atendidos:** CA-02, CA-05
- **Arquivos permitidos:** `backend/src/services/occupancy/occupancyChangeResolvers.ts`, `backend/src/services/occupancy/occupancyPrecedenceEvaluator.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/**`
- **O que fazer:**
  1. Criar `backend/src/services/occupancy/occupancyChangeResolvers.ts` (`<= 200` linhas) com as funções puras `findActiveImpediment`, `findActiveIncomingRoomTransfer`, `findActiveOfficialScheduleWithoutChange`, `findOutgoingOperationalChange` e `computeNextScheduledOccupation`, delegando a formatação de `formattedNotice` para `occupancyPresentation.ts`.
  2. Criar `backend/src/services/occupancy/occupancyPrecedenceEvaluator.ts` (`<= 200` linhas) com a função pura `evaluateEnvironmentPrecedence(env, spParts)` aplicando estritamente os 6 níveis da `RN12` e delegando cores/rótulos para `resolveStatusPresentation`.
- **Checker (Validação):** `cd backend; npx tsc --noEmit`
- **Mensagem de Commit sugerida:** `refactor(backend): extrai resolvedores temporais e avaliador de 6 niveis de precedencia`

### [ ] T03 — [BACKEND] Extrair Busca/Sumarização (`occupancySearchFilter.ts`) e Validador de Alocação (`occupancyAllocationValidator.ts`)
- **Depende de:** T01, T02
- **CAs atendidos:** CA-03, CA-04, CA-05
- **Arquivos permitidos:** `backend/src/services/occupancy/occupancySearchFilter.ts`, `backend/src/services/occupancy/occupancyAllocationValidator.ts`, `backend/src/services/occupancy/index.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/**`
- **O que fazer:**
  1. Criar `backend/src/services/occupancy/occupancySearchFilter.ts` (`<= 120` linhas) com as funções puras `matchesOccupancySearch`, `filterEvaluatedEnvironments` e `summarizeEvaluatedEnvironments`.
  2. Criar `backend/src/services/occupancy/occupancyAllocationValidator.ts` (`<= 150` linhas) com a função pura `evaluateEnvironmentAllocationAvailability(env, params)` e a função assíncrona `validateEnvironmentAvailabilityForAllocation(params)` (`RN05`, `RN06`, `RN07`, `RN10`).
  3. Criar `backend/src/services/occupancy/index.ts` reexportando os módulos da pasta `occupancy/`.
- **Checker (Validação):** `cd backend; npx tsc --noEmit`
- **Mensagem de Commit sugerida:** `refactor(backend): extrai filtro de busca em memoria e validador de alocacao`

### [ ] T04 — [BACKEND] Converter `OccupancyEngineService.ts` em Facade Enxuta (`<= 100` linhas)
- **Depende de:** T03
- **CAs atendidos:** CA-01, CA-02, CA-03, CA-04, CA-05
- **Arquivos permitidos:** `backend/src/services/OccupancyEngineService.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/prisma/**`
- **O que fazer:**
  1. Refatorar `backend/src/services/OccupancyEngineService.ts` para atuar como Facade enxuta (`<= 100` linhas), delegando `evaluateAllEnvironments`, `evaluateEnvironment` e `validateEnvironmentAvailabilityForAllocation` para os submódulos de `./occupancy`.
  2. Manter a exportação da classe `OccupancyEngineService` e da instância singleton `occupancyEngineService` inalteradas para não quebrar nenhum importador.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npx vitest run tests/unit/occupancyEngine.precedence.spec.ts tests/unit/occupancyEngine.allocation.spec.ts`
- **Mensagem de Commit sugerida:** `refactor(backend): converte OccupancyEngineService em facade enxuta`

### [ ] T05 — [BACKEND] Adicionar Testes Unitários Diretos dos Submódulos (`occupancyModules.spec.ts`) e Validar Suíte Completa
- **Depende de:** T04
- **CAs atendidos:** CA-01, CA-02, CA-03, CA-04, CA-05
- **Arquivos permitidos:** `backend/tests/unit/occupancyModules.spec.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/src/**`
- **O que fazer:**
  1. Criar `backend/tests/unit/occupancyModules.spec.ts` (`<= 160` linhas) testando diretamente `resolveStatusPresentation`, `formatIncomingTransferNotice`, `formatOutgoingChangeNotice`, `matchesOccupancySearch`, `filterEvaluatedEnvironments`, `summarizeEvaluatedEnvironments` e `evaluateEnvironmentAllocationAvailability` usando apenas fixtures reais da UNIFIO (`Salas 208, 210, 725, 102`, `6º Termo A`, `Prof. Carlos Alberto Mendes`, `Prof. Matheus`).
  2. Verificar que todos os arquivos de `backend/src/services/occupancy/*.ts`, `backend/src/services/OccupancyEngineService.ts`, `backend/src/types/occupancy.types.ts` e `backend/tests/unit/occupancyModules.spec.ts` possuem `<= 200` linhas e rodar a suíte completa de testes e build do backend.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npm test; npm run build`
- **Mensagem de Commit sugerida:** `test(backend): adiciona testes unitarios para submodulos do motor de ocupacao`
