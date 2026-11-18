---
name: auto-tech-debt-loop
description: Use quando o usuário pedir para rodar o loop autônomo de resolução do TECH_DEBT.md ("auto loop", "resolver débitos automaticamente", "rodar loop de specs"), orquestrando agentes separados de Planejamento, Revisão Crítica (Auto-Grill), Implementação, Testes e Fechamento via run_workflow.
---

# Orquestrador Autônomo de Dívida Técnica (`auto-tech-debt-loop`)

Esta skill aciona o motor autônomo `.agents/workflows/tech_debt_loop.py` através da ferramenta `run_workflow`, automatizando de ponta a ponta o ciclo que antes exigia `/grill-me` manual + revisão humana + `/goal`:

1. **`Planner` (`model: inherit`):** Lê a próxima Spec pendente do Roadmap (`Spec 006` a `Spec 011` em `docs/TECH_DEBT.md`) e gera `SPEC.md`, `PLAN.md` e `TASKS.md`.
2. **`Critic / Auto-Grill` (`model: inherit`):** Em contexto isolado e cético, audita a Spec contra o código-fonte real e as regras de `AGENTS.md` / `DOMAIN.md` (até 2 rodadas de revisão automática). Aprovada a Spec, realiza commit local atômico (`docs(spec): ...`).
3. **`Implementer` (`model: inherit`) + `Tester / QA` (`model: flash`):** Para cada tarefa `T01..Tn` do `TASKS.md`, o `Implementer` codifica nos `Arquivos permitidos` e o `Tester` (em contexto limpo e modelo rápido `flash`) audita `git status`, limite de `<= 200` linhas via PowerShell, testes dos `CAs` e executa o `Checker` (com até 3 tentativas e Circuit Breaker). A cada tarefa aprovada, marca `[x]` e realiza commit local atômico.
4. **`Closer` (`model: flash`):** Quando 100% das tarefas da Spec atingem `[x]`, executa o **Passo 6 — CLOSE** do `loop-executor`, atualizando `SPEC.md`, `PLAN.md`, `TASKS.md` e dando baixa completa em `docs/TECH_DEBT.md` com commit local.
5. **Proteção de Cota e Retomada Automática (*Resume*):** Se o limite de uso (quota) for atingido no meio de uma tarefa, o bloco `try/except` do workflow reverte apenas as alterações não comitadas da tarefa em andamento (`git checkout -- .`) e preserva todas as tarefas `[x]` anteriores já comitadas. Na próxima execução, o script detecta automaticamente o estado em disco e retoma da exata tarefa `[ ]` onde parou.

---

## Como Disparar o Loop

Sempre que o usuário pedir para rodar o loop de dívida técnica (ex: *"Rode o loop de tech debt"*, *"Resolva a Spec 006 no loop"*, *"Continue o loop de onde parou"*), invoque a ferramenta `run_workflow`:

```json
{
  "ScriptPath": "c:/Users/Usuario/Documents/codes/ProjetoIntegrador/.agents/workflows/tech_debt_loop.py",
  "Description": "Executar Loop Autônomo de Resolução do TECH_DEBT.md (Planner -> Critic -> Implementer -> Tester -> Closer)",
  "Args": {
    "max_specs": 6,
    "max_tasks": 100
  }
}
```

### Parâmetros Opcionais em `Args`

| Parâmetro | Tipo | Padrão | Quando usar |
| :--- | :---: | :---: | :--- |
| `max_specs` | `int` | `6` | Limita quantas Specs completas (`006`..`011`) rodar na sessão atual (ex: `1` para resolver apenas a próxima Spec). |
| `max_tasks` | `int` | `100` | Limita quantas tarefas atômicas (`T0n`) executar na sessão antes de pausar com checkpoint limpo. |
| `target_spec` | `str` | `null` | Filtra uma Spec específica (ex: `"006"` ou `"007"`). |
| `retry_blocked` | `bool` | `false` | Se `true`, reseta tarefas marcadas com `[!]` pelo Circuit Breaker para tentar novamente. |
| `planner_model` | `str` | `"inherit"` | Modelo do Agente Planejador (`"inherit"`, `"pro"`, `"flash"`). |
| `critic_model` | `str` | `"inherit"` | Modelo do Agente Crítico / Auto-Grill. |
| `implementer_model` | `str` | `"inherit"` | Modelo do Agente Implementador. |
| `tester_model` | `str` | `"flash"` | Modelo do Agente Testador/Verificador (padrão `"flash"` para economizar cota). |
| `closer_model` | `str` | `"flash"` | Modelo do Agente Finalizador do `TECH_DEBT.md` (padrão `"flash"`). |

---

## Regras de Operação
- Após chamar `run_workflow`, **não faça polling**: encerre o turno e aguarde a notificação automática de término do workflow.
- Nunca faça `git push` automático a menos que o usuário peça explicitamente. Todos os commits gerados pelo loop são locais na máquina do usuário.
