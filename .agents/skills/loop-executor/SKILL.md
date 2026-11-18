---
name: loop-executor
description: Use quando o usuário pedir para executar as tarefas de um arquivo TASKS.md em loop autônomo (Loop Engineering), rodar agentes em sequência ou aplicar o ciclo Select-Act-Check-Retry-Commit.
---

# Executor de Loop Autônomo (Loop Engineering) — UNIFIO Occupancy System

Este protocolo executa um arquivo `docs/specs/NNN-slug/TASKS.md` já aprovado, processando **exatamente uma tarefa atômica por ciclo** com validação determinística e Circuit Breaker de segurança.

---

## 1. Contrato do Loop (Select -> Act -> Check -> Retry -> Advance -> Close)

Antes de iniciar, identifique:
- **Arquivo de Estado:** `docs/specs/NNN-slug/TASKS.md`
- **Referências:** `docs/specs/NNN-slug/SPEC.md` e `PLAN.md`
- **Escopo Ativo:** `TODOS` | `APENAS_BACKEND` | `APENAS_FRONTEND` (útil em worktrees paralelas conforme `.agents/skills/worktrees-backend-frontend/SKILL.md`).

### Passo 1 — SELECT (Leitura de Estado)
1. Leia `TASKS.md` do início ao fim.
2. Selecione a **primeira** tarefa marcada como `- [ ]` ou `### [ ]` que:
   - Pertença ao **Escopo Ativo** (`[BACKEND]` ou `[FRONTEND]`);
   - Tenha todas as tarefas listadas em `Depende de:` já marcadas como `[x]`.
3. Se houver tarefa `[!]` (Bloqueada) impedindo o progresso, acione o **STOPPER**, atualize o `Status Global` no `TASKS.md`, solicite intervenção humana e encerre o loop. Se **todas** as tarefas do escopo ativo estiverem marcadas como `[x]`, avance para o **Passo 6 — CLOSE (Fechamento da Spec e Sincronização do `TECH_DEBT.md`)** antes de encerrar o loop e entregar o relatório final.

### Passo 2 — ACT (Implementação Cirúrgica)
1. Altere **exclusivamente** os caminhos listados em `Arquivos permitidos` da tarefa atual.
2. **Nunca** edite nenhum arquivo listado em `Arquivos proibidos`.
3. Cumpra as regras de ouro do `AGENTS.md`:
   - Zero dados fixos (hardcoded) em componentes visuais do mapa;
   - Nenhum componente ou view novo/modificado acima de **200 linhas** (e nunca inflar arquivos legados que já passam de 200 linhas);
   - Mobile-first: toque `>= 44px`, zero dependência de `hover`, layout `100dvh`;
   - Zero instalação de dependências não aprovadas previamente;
   - Zero dados fakes em testes ou fixtures (usar apenas entidades reais do domínio UNIFIO).

### Passo 3 — CHECK (Validação Determinística)
Execute no PowerShell o comando exato de `Checker (Validação)` definido na tarefa, por exemplo:
- Backend: `cd backend; npx tsc --noEmit; npm test`
- Frontend: `cd frontend; npx tsc --noEmit; npm test; npm run build`

Para arquivos de UI/componente ou view modificados/criados no Frontend, valide também o limite de 200 linhas via PowerShell:
```powershell
(Get-Content <caminho-do-arquivo>).Count
```

### Passo 4 — RETRY (Auto-Correção Controlada e Circuit Breaker)
- Se o `CHECK` retornar código de saída diferente de `0` (ou violar o teto de 200 linhas):
  1. Leia o erro completo do terminal (`tsc`, `vitest`, `vite build`).
  2. Corrija apenas a causa raiz dentro dos `Arquivos permitidos`.
  3. Reexecute o `CHECK`.
- **Limite máximo: 3 tentativas (retries) na mesma tarefa.**
- **Circuit Breaker:** Se a 3ª tentativa ainda falhar:
  1. Reverta as alterações incompletas da tarefa atual (`git checkout -- <arquivos-da-tarefa>` apenas se seguro, ou informe os arquivos modificados sem avançar);
  2. Marque a tarefa no `TASKS.md` como `[!]` registrando o log resumido do erro;
  3. **PARE O LOOP** imediatamente e solicite intervenção humana.

### Passo 5 — ADVANCE (Persistência de Progresso)
1. Com o `CHECK` passando com exit code `0`, marque a tarefa no `TASKS.md` de `[ ]` para `[x]`.
2. Se o usuário autorizou commits automáticos nesta sessão, realize um commit atômico usando a mensagem sugerida na tarefa (Conventional Commits) incluindo apenas os arquivos da tarefa e a atualização do `TASKS.md`. Caso não haja autorização de commit, apenas registre o resumo da tarefa concluída.
3. Volte ao **Passo 1 (SELECT)** para a próxima tarefa `[ ]`.

### Passo 6 — CLOSE (Fechamento da Spec e Sincronização Obrigatória do `TECH_DEBT.md`)
Acionado pelo **Passo 1 (SELECT)** quando todas as tarefas do escopo ativo atingirem `[x]`:
1. **Fechamento dos Artefatos da Spec:**
   - Se **100% das tarefas** de `TASKS.md` estiverem `[x]`, atualize `Status: CONCLUÍDO` em `SPEC.md` e `PLAN.md`, e `Status Global: CONCLUÍDO` em `TASKS.md`.
   - Em execução de escopo parcial (`APENAS_BACKEND` ou `APENAS_FRONTEND`) onde ainda existam tarefas `[ ]` do outro escopo, registre o status parcial do escopo concluído no `TASKS.md`; a baixa global da Spec e do `docs/TECH_DEBT.md` será executada quando **100%** do `TASKS.md` atingir `[x]`.
2. **Auditoria de Débitos e Contagem de Linhas:**
   - Leia o campo `- **Débitos Alvo (\`TECH_DEBT.md\`):**` no cabeçalho do `SPEC.md`.
   - Audite via PowerShell as linhas físicas e não-vazias de todos os arquivos criados ou refatorados na Spec (`<= 200` linhas físicas para componentes/views/submódulos).
3. **Atualização Ponta a Ponta de `docs/TECH_DEBT.md`:**
   - Atualize o cabeçalho de escopo do documento (`atualizada pós-Spec NNN`);
   - **Seção 1:** Mova arquivos refatorados que agora respeitam `<= 200` linhas físicas da tabela de ativos para `### Itens Resolvidos Recentemente` com `- **✅ RESOLVIDO (Spec NNN) — \`caminho\`:** ...` (listando métricas antes -> depois de linhas físicas e não-vazias e os submódulos criados com suas contagens auditadas), renumere a tabela de arquivos ativos `> 200` linhas (`#1` a `#N`) e sincronize as referências cruzadas `1.#N` na Seção 5;
   - **Seções 1.1, 2, 3 e 4:** Marque os itens ou subitens resolvidos com `✅ RESOLVIDO (Spec NNN)` (ou `✅ PARCIALMENTE RESOLVIDO (Spec NNN)` quando restar escopo futuro, preservando o resumo histórico e o escopo remanescente);
   - **Seção 5 (Fila Ordenada `#01` a `#19` e Mapa de Specs):** Atualize o status do item correspondente na fila (`✅ RESOLVIDO (Spec NNN)` ou `✅ PARCIAL (Spec NNN)`) e mantenha o Mapa de Agrupamento / Roadmap das Specs alinhado.
4. **Specs sem Débitos Associados:** Se `Débitos Alvo (TECH_DEBT.md)` for `Nenhum`, atualize `SPEC.md`, `PLAN.md` e `TASKS.md` para `CONCLUÍDO` (e o cabeçalho `atualizada pós-Spec NNN` em `docs/TECH_DEBT.md`, se aplicável) sem alterar os itens pendentes.
5. **Encerramento:** Entregue o relatório final consolidado das tarefas concluídas, verificações executadas e baixas aplicadas no `TECH_DEBT.md`.

---

## 2. Regras para Execução Paralela e Orquestração Multi-Agente (`auto-tech-debt-loop`)
- **Orquestração Multi-Agente (`run_workflow`):** Quando acionado via `.agents/workflows/tech_debt_loop.py` (skill `auto-tech-debt-loop`), este contrato é dividido entre agentes com contextos isolados e escalonamento de modelos para proteção de cota:
  1. **`Implementer` (`model: inherit`):** Executa o **Passo 2 (ACT)** para a tarefa `T0n` atual.
  2. **`Tester / QA` (`model: flash`):** Executa os **Passos 3, 4 e 5 (CHECK, RETRY e ADVANCE)** em contexto limpo, auditando `git status`, teto de `<= 200` linhas via PowerShell, cobertura dos `CAs` e rodando o `Checker`. A cada tarefa aprovada (`[x]`), o orquestrador realiza um **commit local atômico** (sem `git push`), garantindo rollback cirúrgico (`git checkout -- .`) caso a tarefa seguinte falhe no Circuit Breaker ou atinja limite de cota.
  3. **`Closer` (`model: flash`):** Executa o **Passo 6 (CLOSE)** quando 100% das tarefas atingem `[x]` e realiza o commit local de fechamento da Spec e baixa no `docs/TECH_DEBT.md`.
- **Execução Paralela com Worktrees (`worktrees-backend-frontend`):** Cada instância roda filtrando seu próprio escopo (`APENAS_BACKEND` vs `APENAS_FRONTEND`) para eliminar conflitos de arquivo e porta. Tarefas que dependem de contratos do Backend só entram em execução no Frontend após a conclusão da tarefa `[BACKEND]` correspondente.
