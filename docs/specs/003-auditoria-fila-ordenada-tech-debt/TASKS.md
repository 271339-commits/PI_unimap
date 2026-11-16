# TASKS 003 — Auditoria Profunda do `TECH_DEBT.md` e Criação da Fila Ordenada de Execução

- **Spec:** [SPEC.md](./SPEC.md)
- **Plano:** [PLAN.md](./PLAN.md)
- **Status Global:** CONCLUÍDO

---

## Fila de Execução (Loop Engineering)

### [x] T01 — [DOCS] Atualizar Seções 1, 2, 3 e 4 de `docs/TECH_DEBT.md` com Auditoria Verificada Pós-Spec 002
- **Depende de:** Aprovação do usuário no Portão de Aprovação
- **CAs atendidos:** CA-01, CA-02
- **Arquivos permitidos:** `docs/TECH_DEBT.md`
- **Arquivos proibidos:** `backend/**`, `frontend/**`
- **O que fazer:**
  1. Atualizar a **Seção 1** de `docs/TECH_DEBT.md` alterando o corte de `> 250 linhas` para **`> 200 linhas`** (`AGENTS.md`), exibindo na tabela tanto **Linhas Físicas** quanto **Linhas Não-Vazias** para os **12 arquivos ativos `> 200` linhas** (incluindo `frontend/src/services/api.ts` com `263 / 236` linhas) e registrando `backend/src/services/OccupancyEngineService.ts` (`85 / 77` linhas + submódulos `backend/src/services/occupancy/*`) como **`✅ RESOLVIDO (Spec 002)`**.
  2. Atualizar a **Seção 1.1** refletindo a extração de `occupancyPresentation.ts` (`@deprecated` no DTO) e `occupancySearchFilter.ts` realizada na Spec 002.
  3. Revisar e atualizar linhas e caminhos exatos nas **Seções 2, 3 e 4**:
     - Na Seção `3.2`, detalhar as linhas exatas de `OFFICIAL_CLASS_GROUPS` (`AuthContext.tsx:21-31` e `MapFilterBar.tsx:3,38`), as credenciais expostas (`AuthContext.tsx:53-54,188-236`) e o comentário defasado em `backend/prisma/seed.ts:278`;
     - Na Seção `4.2`, incluir a referência a `backend/src/repositories/environment.repository.ts:10-13` (`where: { releasedAt: null }`) e `backend/src/services/occupancy/occupancyChangeResolvers.ts:21`;
     - Na Seção `4.4`, atualizar o caminho para `backend/src/services/occupancy/occupancyAllocationValidator.ts:38-54`;
     - Na Seção `4.5`, atualizar o caminho para `backend/src/services/occupancy/occupancyPrecedenceEvaluator.ts:79` e `occupancyAllocationValidator.ts:29`, citando a ausência da rota `PATCH /api/v1/blocks/:id/active` em `CrudController.ts` e `routes/index.ts`.
- **Checker (Validação):** `cd backend; npx tsc --noEmit`
- **Mensagem de Commit sugerida:** `docs(tech-debt): atualiza auditoria das secoes 1 a 4 com metricas reais pos-spec 002`

### [x] T02 — [DOCS] Adicionar Seção 5 (Fila Ordenada de Execução `#01` a `#19` e Roadmap `Spec 004`–`009`) em `docs/TECH_DEBT.md`
- **Depende de:** T01
- **CAs atendidos:** CA-03, CA-04
- **Arquivos permitidos:** `docs/TECH_DEBT.md`
- **Arquivos proibidos:** `backend/**`, `frontend/**`
- **O que fazer:**
  1. Adicionar a **Seção 5 — Fila Ordenada de Execução e Roadmap de Specs (`#01` a `#19`)** ao final de `docs/TECH_DEBT.md`, estruturada nas 4 ondas de prioridade aprovadas:
     - **Onda 1 — Correção de Bugs em Runtime (Seção 4: `#01` a `#06`)**: `#01 [BACKEND]` (Bug `4.6` Prisma P2025/P2003), `#02 [BACKEND]` (Bug `4.5` `Block.isActive` + rota PATCH), `#03 [BACKEND]` (Bug `4.4` impedimento temporário vs grade semestral), `#04 [BACKEND]` (Bugs `4.1`/`4.2` escopo de dia e `referenceAt` em `OperationService`), `#05 [FRONTEND]` (Bugs `4.1`/`4.2` `dayOfWeek` dinâmico e `simulatedAt` em `OperationsAdminPage.tsx`), `#06 [FRONTEND]` (Bug `4.3` fallback geoespacial para novas salas em `buildSpatialNodes.ts`);
     - **Onda 2 — Arquivos `> 200` Linhas e Desacoplamento (Seção 1: `#07` a `#12`)**: `#07 [BACKEND]` (`OperationService.ts` + repositórios), `#08 [BACKEND]` (`CrudService.ts` + `ScheduleService.ts`), `#09 [FRONTEND]` (`OperationsAdminPage.tsx`), `#10 [FRONTEND]` (`AgendaPage.tsx` + `AuthContext.tsx`), `#11 [FRONTEND]` (`App.tsx`, `useMapPanZoom.ts`, `mapConfig.ts`, `types/api.ts`, `services/api.ts`), `#12 [FRONTEND]` (Consolidação de apresentação/busca Seção `1.1`);
     - **Onda 3 — Responsividade Mobile-First e Touch UI (Seção 2: `#13` a `#15`)**: `#13 [FRONTEND]` (`100dvh` item `2.1` + teclado virtual `resize` item `2.4`), `#14 [FRONTEND]` (`MapHoverTooltip` touch item `2.3` + `traceRouteToNode` bounding box item `2.7`), `#15 [FRONTEND]` (Colisão de cards `2.2` + legenda mobile `2.5` + alvos `>= 44px` e abas mobile `2.6`);
     - **Onda 4 — Dinamização de Dados Hardcoded e Produção (Seção 3: `#16` a `#19`)**: `#16 [FRONTEND]` (`OFFICIAL_CLASS_GROUPS` dinâmico via `/academic/catalog`, credenciais `import.meta.env.DEV` e presets/slots de turno no frontend em `historyCrudConstants.ts` / `mapConfig.ts` — itens `3.2` e `3.3` parte Frontend), `#17 [BACKEND]` (Parametrização de turnos em `shiftScheduler.ts`, vigências em `OperationService.ts` / `ScheduleService.ts` e validação de `env.ts` — itens `3.3` parte Backend e `3.4`), `#18 [BACKEND]` (Persistência de coordenadas e 11 pontos físicos em `seed.ts` modularizado `<= 200` linhas — itens `1.#2`, `3.1` e `3.5`), `#19 [FRONTEND]` (Consumo dinâmico de `mapPosition` da API — item `3.1`).
  2. Incluir tabela resumo de agrupamento sugerido para as próximas Specs (`Spec 004` a `Spec 009`) e validar typecheck e suíte de testes de ponta a ponta.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npm test; cd ../frontend; npx tsc --noEmit; npm test`
- **Mensagem de Commit sugerida:** `docs(tech-debt): adiciona fila ordenada de execucao #01-#19 e roadmap de specs`
