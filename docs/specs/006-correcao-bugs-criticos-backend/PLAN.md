# PLAN 006 — Correção de Bugs Críticos de Backend em Runtime e Falhas Lógicas

- **Spec de Referência:** [SPEC.md](./SPEC.md)
- **Status:** AGUARDANDO REVISÃO
- **Porte da Mudança:** MÉDIO/GRANDE (`[BACKEND]` — 18 arquivos: 14 em `backend/src/` e 4 em `backend/tests/`, zero alterações em `frontend/**`, `schema.prisma` ou `package.json`)

---

## 1. Diagnóstico da Área Afetada (Verificado no Código)

1. **`backend/src/middlewares/error.middleware.ts:34-58` (Bug `4.6` / Fila `#01`):**
   - Intercepta apenas `Prisma.PrismaClientKnownRequestError` com `err.code === 'P2002'` (`409 UNIQUE_CONSTRAINT_VIOLATION`).
   - Códigos `P2025` (lançado por `prisma.environment.update` em `CrudService.ts:188` e `prisma.block.update` em `CrudService.ts:54`) e `P2003` (lançado por `prisma.floor.create`, `prisma.environment.create`, `prisma.schedule.create` etc. quando FKs não existem) caem no fallback `500 INTERNAL_SERVER_ERROR` (`error.middleware.ts:49-57`).
2. **`occupancyPrecedenceEvaluator.ts:79`, `occupancyAllocationValidator.ts:29`, `CrudService.ts:53-75`, `CrudController.ts` e `routes/index.ts` (Bug `4.5` / Fila `#02`):**
   - `occupancyPrecedenceEvaluator.ts:62,79` verifica apenas `if (!env.isActive)`, ignorando `!env.floor.block.isActive` (mesmo `env.floor.block` sendo incluído por `environmentOccupancyInclude` em `environment.repository.ts:4-9`).
   - `occupancyAllocationValidator.ts:29` valida apenas `if (!env.isActive)`, permitindo que uma sala pertencente a bloco desativado passe no check `RN06`.
   - `CrudService.toggleBlockActive` já existe em `CrudService.ts:53-75`, mas não há método correspondente em `CrudController.ts` nem rota `PATCH /api/v1/blocks/:id/active` em `backend/src/routes/index.ts:64-75`.
3. **`ScheduleService.ts:231-253` e `occupancyAllocationValidator.ts:38-54` (Bug `4.4` / Fila `#03`):**
   - `ScheduleService.createSchedule` chama `occupancyEngineService.validateEnvironmentAvailabilityForAllocation` passando `startsAt: validFrom` (`2026-01-01`) e `endsAt: validUntil` (`2026-12-31`).
   - `occupancyAllocationValidator.ts:38-42` rejeita qualquer `Impediment` ativo que sobreponha `[startsAt, endsAt]` (`imp.startsAt <= params.endsAt && impEnd >= params.startsAt`), sem diferenciar transferência operacional pontual (`OperationService.ts:128`) de alocação recorrente semestral (`ScheduleService.ts:238`).
4. **`OperationService.ts:57-74` (Bug `4.1` / Fila `#04`):**
   - Quando `input.scheduleId` é omitido, `OperationService.ts:58-74` consulta `daySchedules` para `spNow.dayOfWeek`; porém, se `daySchedules.length === 0`, o `else` (`lines 67-73`) consulta **todos os horários da sala de Segunda a Sexta**, provocando `409 DESTINATION_CONFLICT` contra aulas de outros dias na sala de destino.
5. **`OperationService.ts:39-43, 154, 289, 321, 346, 377, 412, 443, 453`, `OperationController.ts`, `environment.repository.ts:10-13` e `occupancyChangeResolvers.ts:21` (Bug `4.2` / Fila `#04`):**
   - `OperationService` e `OperationController` usam `new Date()` fixo e não aceitam `referenceAt` (ou `at` na listagem de ativos).
   - `environment.repository.ts:10-13` aplica filtro fixo `where: { releasedAt: null }`, impedindo a avaliação de impedimentos já liberados em timestamps anteriores a `releasedAt`, enquanto `occupancyChangeResolvers.ts:20-21` avalia `(imp.releasedAt === null || imp.releasedAt > ts)`.
- **Colisão com `TECH_DEBT.md`:**
  - `OperationService.ts` (`508` físicas) e `ScheduleService.ts` (`337` físicas) estão acima de `200` linhas e pertencem à **Spec 008** (`#07` e `#08`). Seguindo a prioridade inviolável de `AGENTS.md` (bugs primeiro), faremos apenas alterações cirúrgicas sem inflar seu tamanho estrutural; todos os demais arquivos tocados têm `<= 200` linhas físicas e permanecerão `<= 200` linhas.

---

## 2. Abordagem Escolhida e Alternativas

1. **Mapeamento Prisma centralizado (`#01`):** Tratar `P2025` (`404 RECORD_NOT_FOUND`), `P2003` (`400 FOREIGN_KEY_VIOLATION`) e `P2023` (`400 INVALID_IDENTIFIER`) diretamente em `errorHandler`, evitando lógica duplicada de `try/catch` em múltiplos serviços/controladores e garantindo zero vazamento de erro `500` para falhas previsíveis de entrada/referência.
2. **Propagação de `Block.isActive` no motor (`#02`):** Verificar `!env.isActive || !env.floor.block.isActive` em `occupancyPrecedenceEvaluator.ts` (refletindo também `isActive: env.isActive && env.floor.block.isActive` no `EvaluatedEnvironmentDTO` para impedir que telas existentes listem salas de blocos inativos como candidatas) e em `occupancyAllocationValidator.ts`; expor `PATCH /api/v1/blocks/:id/active` com validação Zod (`{ isActive: z.boolean() }`) em `CrudController.ts` + `routes/index.ts`.
3. **Modo de alocação explícito (`#03`):** Estender `AllocationAvailabilityParams` (`occupancy.types.ts`) com `allocationMode?: 'OPERATIONAL_TRANSFER' | 'OFFICIAL_SCHEDULE'` (default `'OPERATIONAL_TRANSFER'` para 100% de retrocompatibilidade). Quando `'OFFICIAL_SCHEDULE'` (passado por `ScheduleService.createSchedule`), um `Impediment` bloqueia o cadastro **apenas** se for indefinido (`imp.endsAt === null && imp.startsAt <= params.endsAt`) ou cobrir integralmente a vigência (`imp.startsAt <= params.startsAt && imp.endsAt >= params.endsAt`), permitindo cadastro semestral sob manutenção pontual finita e mantendo `RN05`, `RN07` e `RN10`.
4. **Escopo diário estrito e sincronia por `referenceAt` (`#04`):**
   - Extrair `resolveSaoPauloReferenceDate(referenceAt?: Date | string): Date` em `backend/src/utils/timezone.ts` (lançando `AppError` `400 INVALID_REFERENCE_TIME` para datas inválidas e usando `new Date()` quando omitida).
   - Remover o `else` fallback semanal em `OperationService.ts:67-73` e permitir `dayOfWeek` opcional (fallback para `extractSaoPauloParts(input.startsAt ? startsAt : refDate).dayOfWeek` em `America/Sao_Paulo`).
   - Aceitar `referenceAt` opcional em `OperationController` / `OperationService` (`register`, `release`, `revoke`, `listActive` via `?at=` ou `?referenceAt=`) e atualizar `environment.repository.ts` + `OccupancyEngineService.ts` para carregar impedimentos com `{ OR: [{ releasedAt: null }, { releasedAt: { gt: at } }] }` em simetria exata com `occupancyChangeResolvers.ts:21`.
   - **Retrocompatibilidade:** Todos os novos parâmetros (`allocationMode`, `referenceAt`, `dayOfWeek`, `?at=`) são opcionais; nenhum campo existente nos DTOs REST ou evento `occupancy:updated` é removido ou renomeado (`worktrees-backend-frontend`).

---

## 3. Mapa de Arquivos Afetados

| Caminho | Camada | Linhas Atuais -> Estimadas | Ação | O que muda e por quê |
| :--- | :--- | :---: | :---: | :--- |
| `backend/src/middlewares/error.middleware.ts` | Backend (Middleware) | `59 -> ~84` | Modificar | Mapeia `P2025 -> 404`, `P2003 -> 400` e `P2023 -> 400`, preservando `P2002 -> 409`. |
| `backend/src/utils/timezone.ts` | Backend (Util) | `129 -> ~146` | Modificar | Adiciona `resolveSaoPauloReferenceDate` com validação `400 INVALID_REFERENCE_TIME`. |
| `backend/src/types/occupancy.types.ts` | Backend (Types) | `170 -> ~176` | Modificar | Adiciona `allocationMode?` e `referenceAt?` em `AllocationAvailabilityParams`. |
| `backend/src/repositories/environment.repository.ts` | Backend (Repo) | `130 -> ~148` | Modificar | Remove filtro fixo `releasedAt: null` e usa janela `{ OR: [{ releasedAt: null }, { releasedAt: { gt: at } }] }` quando `at` é informado. |
| `backend/src/services/OccupancyEngineService.ts` | Backend (Service) | `85 -> ~87` | Modificar | Repassa `at: spParts.originalTimestamp` para `environmentRepository.findAllForOccupancy`. |
| `backend/src/services/occupancy/occupancyPrecedenceEvaluator.ts` | Backend (Engine) | `147 -> ~149` | Modificar | Considera `!env.isActive \|\| !env.floor.block.isActive` no Nível 1 (`INACTIVE` / `RN06`). |
| `backend/src/services/occupancy/occupancyAllocationValidator.ts` | Backend (Engine) | `113 -> ~145` | Modificar | Checa `!env.floor.block.isActive`, suporta `allocationMode: 'OFFICIAL_SCHEDULE'` e `referenceAt` em `imp.releasedAt`. |
| `backend/src/services/occupancy/occupancyChangeResolvers.ts` | Backend (Engine) | `197 -> ~197` | Modificar | Exporta `isImpedimentActiveAt` mantendo exatamente a janela `(releasedAt === null \|\| releasedAt > ts)` dentro de `<= 200` linhas. |
| `backend/src/services/occupancy/index.ts` | Backend (Engine) | `27 -> ~28` | Modificar | Reexporta `isImpedimentActiveAt` junto aos demais helpers de `occupancyChangeResolvers.ts`. |
| `backend/src/services/ScheduleService.ts` | Backend (Service legado) | `337 -> ~344` | Modificar | Passa `allocationMode: 'OFFICIAL_SCHEDULE'` em `createSchedule` e valida `validFrom < validUntil` (sem inflar). |
| `backend/src/services/OperationService.ts` | Backend (Service legado) | `508 -> ~510` | Modificar | Remove fallback semanal (`lines 67-73`), suporta `dayOfWeek` e `referenceAt` nas 4 operações e usa `AND: [{ OR: releasedAt }, { OR: endsAt }]` em `listActiveOperationsAndImpediments` (sem inflar). |
| `backend/src/controllers/CrudController.ts` | Backend (Controller) | `176 -> ~191` | Modificar | Adiciona `toggleActiveSchema` e `toggleBlockActive` (`<= 200` linhas). |
| `backend/src/controllers/OperationController.ts` | Backend (Controller) | `77 -> ~114` | Modificar | Aceita `dayOfWeek?` e `referenceAt?` / `?at=` com schemas Zod seguros para body vazio. |
| `backend/src/routes/index.ts` | Backend (Routes) | `96 -> ~100` | Modificar | Registra `PATCH /api/v1/blocks/:id/active` com `authenticate, requireAdmin`. |
| `backend/tests/unit/occupancyModules.spec.ts` | Backend (Test) | `154 -> ~190` | Modificar | Cobre `allocationMode: 'OFFICIAL_SCHEDULE'`, `Block.isActive = false` (T04) e `isImpedimentActiveAt` (T06) mantendo `<= 200` linhas. |
| `backend/tests/unit/timezone.spec.ts` | Backend (Test) | `67 -> ~94` | Modificar | Testa `resolveSaoPauloReferenceDate` (`-03:00`, `undefined`, `Date` e erro `400`). |
| `backend/tests/integration/techDebt.bugs.spec.ts` | Backend (Test) | `185 -> ~185` | Modificar | Atualiza os 5 cenários `[Bug 4.1]`–`[Bug 4.6]` para validar as correções, revogando mudanças de `[Bug 4.1]` antes de `[Bug 4.5]` e testando janela `[startsAt, releasedAt)` em `[Bug 4.2]` (`<= 200` linhas). |
| `backend/tests/integration/spec006.regression.spec.ts` | Backend (Test) | `0 -> ~180` | Criar | Suíte regressiva complementar de borda (`403` RBAC, `P2025` no bloco, spy `emitOccupancyUpdated` em `PATCH /blocks/:id/active`, `UNUSABLE` indefinido, `21:15` Terça UTC-3 e `revertAssociatedTransfers`). |

---

## 4. Impacto em Schema, Contratos, Dependências e Infra
- **Prisma (`schema.prisma` / `seed.ts`):** Zero alterações (nenhum `prisma db push` necessário; banco e seed permanecem intocados).
- **API `/api/v1/*` & Socket.IO (`occupancy:updated`):**
  - Nova rota aditiva `PATCH /api/v1/blocks/:id/active` (`200`, `400`, `401`, `403`, `404`).
  - Campos opcionais retrocompatíveis em operações: `referenceAt?`, `dayOfWeek?` e query `?at=` em `GET /api/v1/operations/active`.
  - Respostas de erro Prisma `P2025` (`404 RECORD_NOT_FOUND`) e `P2003` (`400 FOREIGN_KEY_VIOLATION`) passam a retornar códigos semânticos em `{ error: { code, message, details } }`, compatíveis com `extractApiErrorMessage` em `frontend/src/services/api.ts:49-61`.
  - Evento `occupancy:updated` e payloads de `EvaluatedEnvironmentDTO` preservam 100% dos campos atuais consumidos pelo TanStack Query no frontend (`360x800` e `1366x768`).
- **Novas Dependências (`AGENTS.md` Regra 4):** Nenhuma.
- **Deploy (`Dockerfile`, `docker-compose.yml`, `nginx.conf`):** Sem alterações.

---

## 5. Estratégia de Verificação (Por Critério de Aceitação)

| CA | Tipo de Verificação | Comando / Roteiro Exato | O que será validado |
| :--- | :--- | :--- | :--- |
| CA-01 | Integração REST + Typecheck | `cd backend; npx tsc --noEmit; npx vitest run tests/integration/techDebt.bugs.spec.ts tests/integration/spec006.regression.spec.ts` | `P2025` retorna `404 RECORD_NOT_FOUND` (ambientes/blocos), `P2003` retorna `400 FOREIGN_KEY_VIOLATION` (`POST /floors`, `POST /environments`), `P2002` segue `409`. |
| CA-02 | Unitário + Integração REST | `cd backend; npx tsc --noEmit; npx vitest run tests/unit/occupancyModules.spec.ts tests/integration/techDebt.bugs.spec.ts tests/integration/spec006.regression.spec.ts` | `PATCH /api/v1/blocks/:id/active` exige `ADMIN`, propaga `INACTIVE` no `Bloco 3` (`305`) em `America/Sao_Paulo`, bloqueia alocação (`RN06`) e emite `occupancy:updated` (validado via `vi.spyOn(socketModule, 'emitOccupancyUpdated')` em `spec006.regression.spec.ts`). |
| CA-03 | Unitário + Integração REST | `cd backend; npx tsc --noEmit; npx vitest run tests/unit/occupancyModules.spec.ts tests/unit/occupancyEngine.allocation.spec.ts tests/integration/techDebt.bugs.spec.ts tests/integration/spec006.regression.spec.ts` | `POST /api/v1/schedules` no `Lab. Inf. 713` retorna `201` sob bloqueio pontual de 2 dias, preserva `BLOCKED` nos 2 dias, bloqueia `UNUSABLE` indefinido (`endsAt: null`) e bloqueia conflito `RN10`. |
| CA-04 | Integração REST (`America/Sao_Paulo`) | `cd backend; npx tsc --noEmit; npx vitest run tests/integration/techDebt.bugs.spec.ts tests/integration/spec006.regression.spec.ts` | Operação sem `scheduleId` no Domingo retorna `400 SCHEDULE_REQUIRED`, na Segunda (`725 -> 305`) retorna `201` sem colidir com Terça da `305` (com revogação limpa antes de `[Bug 4.5]`), e Terça `21:15 -03:00` (`00:15Z` Quarta) resolve `dayOfWeek = 2`. |
| CA-05 | Unitário + Integração REST (`America/Sao_Paulo`) | `cd backend; npx tsc --noEmit; npx vitest run tests/unit/timezone.spec.ts tests/unit/occupancyModules.spec.ts tests/integration/techDebt.bugs.spec.ts tests/integration/spec006.regression.spec.ts` | Registro, listagem (`/operations/active?at=` com filtro `AND`), liberação com `revertAssociatedTransfers` e revogação com `referenceAt` sincronizam `startsAt`/`releasedAt`/`endsAt` e consulta histórica dentro de `[startsAt, releasedAt)` (`simulatedBefore - 30_000`) no `/environments/occupancy`. |
| Regressão Global | Suíte Completa + Auditoria de Linhas | `cd backend; npx tsc --noEmit; npm run build; npm test` + auditoria PowerShell `(Get-Content ...).Count` | Zero erros de compilação, zero regressões em todas as suítes (`auth.rbac`, `crud.schedules.audit`, `occupancy.agenda`, `operations.impediments`, unitárias) e `<= 200` linhas nos arquivos novos/não-legados. |

---

## 6. Riscos e Plano de Rollback

| Risco | Probabilidade | Impacto | Mitigação |
| :--- | :---: | :---: | :--- |
| Atualização incremental de `techDebt.bugs.spec.ts` quebrar suíte no meio das tarefas | Média | Médio | Cada tarefa (`T01`, `T02`, `T03`, `T05`, `T08`) atualiza exclusivamente o caso `[Bug 4.x]` correspondente ao código corrigido na mesma tarefa, mantendo `npm test` verde após cada commit. |
| `occupancyChangeResolvers.ts` (`197` linhas) ou `CrudController.ts` (`176` linhas) exceder 200 linhas | Baixa | Médio | Limitar edições de `occupancyChangeResolvers.ts` a exportação sem aumento de linhas e validar via PowerShell `(Get-Content ...).Count <= 200` no `Tester`. |
| Consulta de impedimentos sem `releasedAt: null` no repositório impactar performance em histórico longo | Baixa | Baixo | Filtrar diretamente no PostgreSQL por `{ OR: [{ releasedAt: null }, { releasedAt: { gt: at } }] }` aproveitando o índice `@@index([environmentId, releasedAt, startsAt, endsAt])` já existente em `schema.prisma:213`. |
| Remoção do fallback semanal afetar cliente frontend legado antes da Spec 007 | Baixa | Médio | Enquanto a Spec 007 não entra em vigor, o frontend atual (`OperationsAdminPage.tsx:64`) seleciona `scheduleId` de Segunda ou envia `applyOriginImpediment: true` (que continua retornando `201` quando não há aulas no dia corrente). |

- **Rollback:** Como não há alterações em `schema.prisma` nem dependências externas, o rollback é imediato via `git revert <commits_da_spec_006>` ou `git checkout -- backend/src backend/tests` seguido de `cd backend; npx tsc --noEmit; npm test`.

---

## 7. Revisão Crítica Adversarial (Auditoria Pré-Execução)
- [x] Todos os arquivos, símbolos e rotas citados foram verificados no código real (`error.middleware.ts`, `CrudService.ts`, `CrudController.ts`, `routes/index.ts`, `ScheduleService.ts`, `OperationService.ts`, `OperationController.ts`, `environment.repository.ts`, `occupancy/*.ts`, `timezone.ts`, `techDebt.bugs.spec.ts`)?
- [x] Todos os arquivos consumidores/importadores foram mapeados (`OccupancyEngineService.ts`, `occupancy/*.ts`, `frontend/src/types/api.ts`, `frontend/src/services/api.ts`, `OperationsAdminPage.tsx`, `techDebt.bugs.spec.ts`)?
- [x] Respeita `AGENTS.md` (`<= 200` linhas nos arquivos novos e não-legados, zero inflamento desnecessário nos legados `OperationService.ts` e `ScheduleService.ts`, zero dependências novas, zero alteração no frontend)?
- [x] Respeita `DOMAIN.md` (`RN01–RN12`, fuso `America/Sao_Paulo`, status efêmero, zero dados fakes fora do seed oficial)?
- [x] Nível de Confiança: `ALTA`
