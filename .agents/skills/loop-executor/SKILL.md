---
name: loop-executor
description: Use quando o usuário pedir para executar as tarefas de um arquivo TASKS.md em loop autônomo (Loop Engineering), rodar agentes em sequência ou aplicar o ciclo Select-Act-Check-Retry-Commit.
---

# Executor de Loop Autônomo (Loop Engineering) — UNIFIO Occupancy System

Este protocolo executa um arquivo `docs/specs/NNN-slug/TASKS.md` já aprovado, processando **exatamente uma tarefa atômica por ciclo** com validação determinística e Circuit Breaker de segurança.

---

## 1. Contrato do Loop (`Select -> Act -> Check -> Retry -> Advance`)

Antes de iniciar, identifique:
- **Arquivo de Estado:** `docs/specs/NNN-slug/TASKS.md`
- **Referências:** `docs/specs/NNN-slug/SPEC.md` e `PLAN.md`
- **Escopo Ativo:** `TODOS` | `APENAS_BACKEND` | `APENAS_FRONTEND` (útil em worktrees paralelas conforme `.agents/skills/worktrees-backend-frontend/SKILL.md`).

### Passo 1 — SELECT (Leitura de Estado)
1. Leia `TASKS.md` do início ao fim.
2. Selecione a **primeira** tarefa marcada como `- [ ]` ou `### [ ]` que:
   - Pertença ao **Escopo Ativo** (`[BACKEND]` ou `[FRONTEND]`);
   - Tenha todas as tarefas listadas em `Depende de:` já marcadas como `[x]`.
3. Se houver tarefa `[!]` (Bloqueada) impedindo o progresso ou se **todas** as tarefas do escopo estiverem `[x]`, acione o **STOPPER**, atualize o `Status Global` no `TASKS.md` e entregue o relatório final.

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

---

## 2. Regras para Execução Paralela (Worktrees ou Workflows)
- Em execução paralela com duas worktrees (`worktrees-backend-frontend`), cada instância roda este loop filtrando seu próprio escopo (`APENAS_BACKEND` vs `APENAS_FRONTEND`) para eliminar conflitos de arquivo e porta.
- Tarefas que dependem de contratos do Backend só entram em execução no Frontend após o merge/rebase da branch de Backend ou após a conclusão da tarefa `[BACKEND]` correspondente no repositório compartilhado.
