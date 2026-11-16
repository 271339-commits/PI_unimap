# TASKS 005 — Incremento do `loop-executor` para Baixa Automática no `TECH_DEBT.md` ao Finalizar Specs

- **Spec:** [SPEC.md](./SPEC.md)
- **Plano:** [PLAN.md](./PLAN.md)
- **Status Global:** CONCLUÍDO

---

## Fila de Execução (Loop Engineering)

### [x] T01 — [DOCS/SKILLS] Incrementar `loop-executor`, `spec-driven-workflow` e `_TEMPLATE/SPEC.md` com Fechamento Automático do `TECH_DEBT.md`
- **Depende de:** Aprovação do usuário no Portão de Aprovação
- **CAs atendidos:** CA-01, CA-02
- **Arquivos permitidos:**
  - `.agents/skills/loop-executor/SKILL.md`
  - `.agents/skills/spec-driven-workflow/SKILL.md`
  - `docs/specs/_TEMPLATE/SPEC.md`
- **Arquivos proibidos:** `backend/**`, `frontend/**`
- **O que fazer:**
  1. Em `docs/specs/_TEMPLATE/SPEC.md`, adicionar o campo `- **Débitos Alvo (\`TECH_DEBT.md\`):** {{Ex: Seção 1 (#1), Seção 4.1, Fila #04 | Nenhum (Nova Funcionalidade)}}` nos metadados do cabeçalho.
  2. Em `.agents/skills/spec-driven-workflow/SKILL.md`:
     - Na **Fase 1 — Exploração e `SPEC.md`** (item 4), instruir o preenchimento explícito de `Débitos Alvo (TECH_DEBT.md)` mapeando os IDs das Seções `1`, `1.1`, `2`, `3`, `4` e da Fila Ordenada `5` (`#01` a `#19`);
     - Na **Fase 4 — Fatiamento em `TASKS.md`**, registrar que a conclusão de todas as tarefas (`[x]`) pelo `loop-executor` dispara automaticamente a atualização de `docs/TECH_DEBT.md`.
  3. Em `.agents/skills/loop-executor/SKILL.md`:
     - Atualizar o título da Seção 1 para `## 1. Contrato do Loop (Select -> Act -> Check -> Retry -> Advance -> Close)`;
     - No **Passo 1 — SELECT**, item 3, definir que se houver tarefa `[!]` o loop para imediatamente para intervenção humana, e se **todas** as tarefas do escopo estiverem `[x]`, o agente deve executar o **Passo 6 — CLOSE (Fechamento da Spec e Sincronização do `TECH_DEBT.md`)** antes de encerrar o loop;
     - Adicionar o **Passo 6 — CLOSE (Fechamento da Spec e Sincronização Obrigatória do `TECH_DEBT.md`)** especificando:
       1. Atualização de `Status: CONCLUÍDO` em `SPEC.md`, `PLAN.md` e `TASKS.md` (`Status Global: CONCLUÍDO`);
       2. Leitura do campo `Débitos Alvo (TECH_DEBT.md)` no `SPEC.md` e auditoria via PowerShell das linhas físicas e não-vazias de todos os arquivos refatorados;
       3. Atualização completa de `docs/TECH_DEBT.md`:
          - Cabeçalho de escopo (`atualizada pós-Spec NNN`);
          - **Seção 1:** Mover arquivos refatorados que agora respeitam `<= 200` linhas físicas da tabela de ativos para `### Itens Resolvidos Recentemente` com `- **✅ RESOLVIDO (Spec NNN) — \`caminho\`:** ...` (citando linhas antes -> depois e submódulos criados), renumerar a tabela de ativos `> 200` linhas e sincronizar as referências `1.#N` na Seção 5;
          - **Seções 1.1, 2, 3 e 4:** Marcar os itens resolvidos com `✅ RESOLVIDO (Spec NNN)` (ou `✅ PARCIALMENTE RESOLVIDO (Spec NNN)` se restar escopo futuro);
          - **Seção 5 (Fila Ordenada `#01` a `#19` e Roadmap):** Marcar o item correspondente na fila/roadmap como concluído (`✅ RESOLVIDO (Spec NNN)`) ou parcialmente concluído;
       4. Caso a Spec tenha `Débitos Alvo (TECH_DEBT.md): Nenhum` (ex: nova feature sem débito associado), atualizar apenas o cabeçalho pós-Spec se aplicável e os status de `SPEC.md`, `PLAN.md` e `TASKS.md`.
- **Checker (Validação):** `cd backend; npx tsc --noEmit`
- **Mensagem de Commit sugerida:** `docs(skills): incrementa loop-executor e sdd para atualizar TECH_DEBT ao finalizar spec`

---

### [x] T02 — [DOCS] Executar Baixa Retroativa da Spec 004 (`seed.ts`) e Realinhar Roadmap em `docs/TECH_DEBT.md`
- **Depende de:** T01
- **CAs atendidos:** CA-03, CA-04
- **Arquivos permitidos:**
  - `docs/TECH_DEBT.md`
- **Arquivos proibidos:** `backend/**`, `frontend/**`
- **O que fazer:**
  1. Atualizar a linha 3 de `docs/TECH_DEBT.md` para `(atualizada pós-Spec 001, Spec 002, Spec 003, Spec 004 e Spec 005)`.
  2. Na **Seção 1** de `docs/TECH_DEBT.md`:
     - Renomear `### Item Resolvido Recentemente` para `### Itens Resolvidos Recentemente` e adicionar o registro de conclusão da Spec 004:
       - **`✅ RESOLVIDO (Spec 004) — backend/prisma/seed.ts`:** Reduzido de **671 linhas físicas (624 não-vazias)** para **20 linhas físicas (17 não-vazias)**, atuando como entrypoint para 6 submódulos declarativos e motor de execução (`<= 198` linhas físicas) em `backend/prisma/seed/`: `seedRunner.ts` (`198` / `174`), `schedulesCatalog.ts` (`161` / `157`), `types.ts` (`132` / `118`), `infrastructureCatalog.ts` (`121` / `116`), `academicCatalog.ts` (`80` / `76`) e `index.ts` (`5` / `5`);
     - Atualizar a tabela `### Arquivos Ativos Acima de 200 Linhas` de **12** para **11 arquivos de código ativos**, removendo `backend/prisma/seed.ts` e renumerando as posições de `1` (`frontend/src/pages/OperationsAdminPage.tsx`) a `11` (`frontend/src/services/api.ts`).
  3. Nas **Seções 3.2 e 3.5** de `docs/TECH_DEBT.md`:
     - Em `3.2`, atualizar a referência para `backend/prisma/seed/academicCatalog.ts` (linhas 8 e 13–23) e registrar que o comentário defasado das 8 vs. 9 turmas foi `✅ RESOLVIDO (Spec 004)`, permanecendo pendente a remoção de `OFFICIAL_CLASS_GROUPS` e credenciais hardcoded no frontend (`AuthContext.tsx` e `MapFilterBar.tsx`);
     - Em `3.5`, marcar a decomposição procedural de `backend/prisma/seed.ts` como `✅ PARCIALMENTE RESOLVIDO (Spec 004 — Modularização e Abstração Declarativa Concluídas: 671 -> 20 linhas físicas)`, restando apenas a futura sincronização automatizada com o ERP da UNIFIO.
  4. Na **Seção 5** de `docs/TECH_DEBT.md`:
     - Sincronizar as referências `Ref. TECH_DEBT` nos itens `#07` (`1.#2, 1.1`), `#08` (`1.#5, 1.#9, 1.1`), `#09` (`1.#1`), `#10` (`1.#4, 1.#6`) e `#11` (`1.#3, 1.#7, 1.#8, 1.#10, 1.#11`);
     - No item `#18`, registrar `✅ PARCIAL (Spec 004)` para a modularização de `seed.ts` (`<= 200` linhas) e correção do comentário das 9 turmas, mantendo ativo em `#18` o escopo de persistir coordenadas SVG reais (`mapPosition` + 11 pontos físicos `b1-sec` a `lasp`) no PostgreSQL e remover o placeholder em `CrudService.ts:162`;
     - Realinhar a coluna `Spec Sugerida` e o `Mapa de Agrupamento Sugerido para as Próximas Specs` de `Spec 004`–`009` para **`Spec 006` a `Spec 011`**, adicionando uma nota/tabela resumida das Specs já concluídas (`Spec 001` a `Spec 005`).
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npm test; cd ../frontend; npx tsc --noEmit; npm test`
- **Mensagem de Commit sugerida:** `docs(tech-debt): registra baixa da spec 004 (seed.ts) e realinha roadmap pos-spec 005`
