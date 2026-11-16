# SPEC 005 — Incremento do `loop-executor` para Baixa Automática no `TECH_DEBT.md` ao Finalizar Specs

- **Status:** CONCLUÍDO
- **Autor / Solicitante:** Engenharia UNIFIO (`/grill-me` + `spec-driven-workflow`)
- **Débitos Alvo (`TECH_DEBT.md`):** Governança do Loop (`loop-executor` + `spec-driven-workflow`) e baixa retroativa da Spec 004 (`Seção 1.#1`, `Seção 3.2` parcial, `Seção 3.5` parcial e `Seção 5.#18` parcial — `backend/prisma/seed.ts`)
- **Referências:** [AGENTS.md](../../../AGENTS.md) · [ARCHITECTURE.md](../../ARCHITECTURE.md) · [DOMAIN.md](../../DOMAIN.md) · [TECH_DEBT.md](../../TECH_DEBT.md)

---

## 1. Problema e Objetivo
- **Problema atual:** O protocolo `.agents/skills/loop-executor/SKILL.md` (linha 24) encerra o ciclo (`STOPPER`) atualizando apenas o `Status Global` no `TASKS.md` quando todas as tarefas estão marcadas como `[x]`, sem sincronizar `docs/TECH_DEBT.md`. Como consequência direta, após a conclusão da **Spec 004** (`004-abstracao-modularizacao-seed`), `backend/prisma/seed.ts` caiu de **671 linhas físicas (624 não-vazias)** para **20 linhas físicas (17 não-vazias)** (distribuído em 6 submódulos `<= 198` linhas em `backend/prisma/seed/`), mas `docs/TECH_DEBT.md` continua listando `seed.ts` com `671` linhas como o item `#1` da Seção 1, mantém referências antigas nas Seções `3.2` e `3.5` e apresenta numeração defasada no Roadmap da Seção 5 (`Spec 004` a `Spec 009`).
- **Objetivo esperado:**
  1. Incrementar `.agents/skills/loop-executor/SKILL.md` com a etapa obrigatória **Passo 6 — CLOSE (Fechamento da Spec e Sincronização do `TECH_DEBT.md`)** acionada pelo `STOPPER` quando 100% das tarefas da Spec atingirem `[x]`, atualizando `SPEC.md`, `PLAN.md`, `TASKS.md` e `docs/TECH_DEBT.md`;
  2. Alinhar `.agents/skills/spec-driven-workflow/SKILL.md` e `docs/specs/_TEMPLATE/SPEC.md` com o metadado explícito **`Débitos Alvo (TECH_DEBT.md)`** para rastreabilidade determinística;
  3. Aplicar imediatamente esse protocolo em `docs/TECH_DEBT.md` para dar baixa retroativa nos débitos resolvidos pela **Spec 004** (`backend/prisma/seed.ts`) e realinhar o Roadmap da Seção 5 (`Spec 006` a `Spec 011`).
- **Perfis impactados:** Governança de Engenharia e Automação de Agentes (impacto indireto em `STUDENT`, `PROFESSOR` e `ADMIN` ao manter a auditoria de dívida técnica 100% fiel ao código-fonte).

## 2. Regras de Domínio e Diretrizes Aplicáveis
- **Regras de Negócio (`DOMAIN.md`):**
  - Preservação integral das referências `RN01` a `RN12` (incluindo `RN12` no fuso `America/Sao_Paulo`) e diretrizes `D07` a `D11` mapeadas no `docs/TECH_DEBT.md`.
- **Regras de Arquitetura (`AGENTS.md`):**
  - **Prioridade Inviolável (`AGENTS.md`):** Preservar a ordem da fila de execução (`1º Bugs Seção 4 -> 2º Arquivos >200 linhas Seção 1 -> 3º Responsividade Mobile Seção 2 -> 4º Dados Hardcoded Seção 3`);
  - **Limite de Tamanho (`AGENTS.md` Regra 2):** Toda baixa de arquivo na Seção 1 do `TECH_DEBT.md` deve ser comprovada por contagem real via PowerShell (`<= 200` linhas físicas em todos os módulos resultantes);
  - **Zero Alteração de Código de Produção:** Esta Spec altera exclusivamente definições de skills (`.agents/skills/**`), template (`docs/specs/_TEMPLATE/SPEC.md`) e documentação de governança (`docs/TECH_DEBT.md`), sem modificar arquivos `.ts` ou `.tsx`.

## 3. Escopo e Fora de Escopo

### Dentro do escopo
- **`.agents/skills/loop-executor/SKILL.md`:**
  - Atualizar o **Passo 1 — SELECT (Leitura de Estado)** para redirecionar ao **Passo 6 — CLOSE (Fechamento da Spec)** quando todas as tarefas da Spec estiverem `[x]`;
  - Adicionar o **Passo 6 — CLOSE (Fechamento da Spec e Sincronização do `TECH_DEBT.md`)**, determinando que, ao concluir 100% das tarefas de uma Spec, o agente deve:
    1. Atualizar o status de `SPEC.md`, `PLAN.md` e `TASKS.md` para `CONCLUÍDO`;
    2. Identificar os débitos resolvidos a partir do campo `Débitos Alvo (TECH_DEBT.md)` do `SPEC.md`;
    3. Auditar via PowerShell as novas contagens de linhas físicas e não-vazias de quaisquer arquivos refatorados;
    4. Atualizar `docs/TECH_DEBT.md` de ponta a ponta:
       - Atualizar o cabeçalho de escopo (`atualizada pós-Spec NNN`);
       - **Seção 1:** Mover arquivos refatorados que agora têm `<= 200` linhas físicas da tabela de ativos para a subseção `### Itens Resolvidos Recentemente` com `- **✅ RESOLVIDO (Spec NNN) — \`caminho\`:** ...` (listando métricas antes -> depois e submódulos criados) e renumerar a tabela de arquivos ativos `> 200` linhas;
       - **Seções 1.1, 2, 3 e 4:** Marcar o item/subitem resolvido com `✅ RESOLVIDO (Spec NNN)` (ou `✅ PARCIALMENTE RESOLVIDO (Spec NNN)` quando aplicável), mantendo o resumo histórico da solução;
       - **Seção 5 (Fila Ordenada `#01` a `#19` e Mapa de Specs):** Atualizar o status do item correspondente na fila e no Mapa de Agrupamento de Specs;
    5. Em modo de escopo parcial (`APENAS_BACKEND` ou `APENAS_FRONTEND`), atualizar o status das tarefas do escopo ativo e executar a baixa global da Spec quando todas as tarefas de `TASKS.md` estiverem `[x]`.
- **`.agents/skills/spec-driven-workflow/SKILL.md` e `docs/specs/_TEMPLATE/SPEC.md`:**
  - Adicionar o campo obrigatório `- **Débitos Alvo (\`TECH_DEBT.md\`):**` no cabeçalho do template `SPEC.md` e nas instruções da Fase 1 e Fase 4 do `spec-driven-workflow`.
- **`docs/TECH_DEBT.md` (Baixa Retroativa da Spec 004 e Realinhamento do Roadmap):**
  - Atualizar o cabeçalho da linha 3 para `(atualizada pós-Spec 001, Spec 002, Spec 003, Spec 004 e Spec 005)`;
  - Na **Seção 1**, mover `backend/prisma/seed.ts` para `### Itens Resolvidos Recentemente` como `✅ RESOLVIDO (Spec 004) — backend/prisma/seed.ts` (de `671` físicas / `624` não-vazias para **`20` físicas / `17` não-vazias**, detalhando os 6 submódulos em `backend/prisma/seed/` com suas contagens reais `<= 198` linhas) e renumerar a tabela de **11 arquivos de código ativos** acima de 200 linhas (`#1` a `#11`);
  - Na **Seção 3.2**, atualizar a referência de `backend/prisma/seed.ts:287-313` para `backend/prisma/seed/academicCatalog.ts:13-23` e registrar como `✅ RESOLVIDO NA SPEC 004` o ajuste do comentário das 9 turmas oficiais (`academicCatalog.ts:8`);
  - Na **Seção 3.5**, registrar `✅ PARCIALMENTE RESOLVIDO (Spec 004)` para a decomposição e abstração declarativa de `backend/prisma/seed.ts` (`671 -> 20` linhas físicas), mantendo pendente apenas a futura sincronização automatizada com o ERP institucional;
  - Na **Seção 5**, atualizar as referências cruzadas `1.#1` a `1.#11` nos itens `#07` a `#11`, registrar no item `#18` que a modularização de `seed.ts` (`<= 200` linhas) e o comentário das 9 turmas já foram concluídos na **Spec 004**, e realinhar a numeração das Specs sugeridas na fila e no Mapa de Agrupamento para **`Spec 006` a `Spec 011`** (registrando o histórico concluído de `Spec 001` a `Spec 005`).

### Fora do escopo (NÃO alterar)
- Qualquer arquivo de código-fonte em `backend/**` ou `frontend/**`.
- Alteração de `backend/prisma/schema.prisma`, `Dockerfile`, `docker-compose.yml`, `nginx.conf` ou `package.json`.

## 4. Política de Dados Reais (Zero Fake Data)
- Todas as métricas, contagens de linhas e caminhos documentados em `docs/TECH_DEBT.md` e nos exemplos das skills devem refletir **exclusivamente** os arquivos reais verificados no repositório:
  - `backend/prisma/seed.ts`: `20` linhas físicas / `17` não-vazias;
  - Submódulos em `backend/prisma/seed/`: `seedRunner.ts` (`198` / `174`), `schedulesCatalog.ts` (`161` / `157`), `types.ts` (`132` / `118`), `infrastructureCatalog.ts` (`121` / `116`), `academicCatalog.ts` (`80` / `76`) e `index.ts` (`5` / `5`);
  - Os 11 arquivos ativos `> 200` linhas liderados por `frontend/src/pages/OperationsAdminPage.tsx` (`640` / `601`) e `backend/src/services/OperationService.ts` (`508` / `452`).

## 5. Critérios de Aceitação (Verificáveis)

- **CA-01 — Protocolo de Fechamento e Atualização Automática do `TECH_DEBT.md` no `loop-executor`:**
  - **Dado** o arquivo `.agents/skills/loop-executor/SKILL.md`
  - **Quando** todas as tarefas de uma Spec em `docs/specs/NNN-slug/TASKS.md` estiverem marcadas como `[x]`
  - **Então** o contrato do `loop-executor` deve definir explicitamente o **Passo 6 — CLOSE (Fechamento da Spec e Sincronização do `TECH_DEBT.md`)**, instruindo a atualização de `SPEC.md`, `PLAN.md` e `TASKS.md` para `CONCLUÍDO` e a atualização completa de `docs/TECH_DEBT.md` (cabeçalho, Seção 1 `Itens Resolvidos Recentemente` + renumeração da tabela de ativos `> 200` linhas com métricas auditadas no PowerShell, marcação `✅ RESOLVIDO (Spec NNN)` nas Seções `1.1/2/3/4` e atualização da Fila Ordenada/Roadmap na Seção 5).

- **CA-02 — Rastreabilidade de Débitos no `spec-driven-workflow` e `_TEMPLATE/SPEC.md`:**
  - **Dado** os arquivos `.agents/skills/spec-driven-workflow/SKILL.md` e `docs/specs/_TEMPLATE/SPEC.md`
  - **Quando** uma nova Spec for planejada pelo fluxo SDD
  - **Então** o template e a skill devem exigir o preenchimento do metadado **`Débitos Alvo (TECH_DEBT.md)`** (citando as seções `1.#N`, `1.1`, `2.x`, `3.x`, `4.x` e itens `#01`–`#19` da fila, ou `Nenhum`), além de prever na Fase 4 a sincronização do `docs/TECH_DEBT.md` no fechamento da Spec.

- **CA-03 — Baixa Retroativa da Spec 004 (`seed.ts`) e Realinhamento do Roadmap em `docs/TECH_DEBT.md`:**
  - **Dado** a conclusão da Spec 004 (`backend/prisma/seed.ts` reduzido de `671/624` para `20/17` linhas e modularizado em `backend/prisma/seed/*`) e a criação da Spec 005
  - **Quando** `docs/TECH_DEBT.md` for inspecionado
  - **Então** `backend/prisma/seed.ts` deve constar em `### Itens Resolvidos Recentemente` na Seção 1 com seus 6 submódulos (`<= 198` linhas físicas), a tabela da Seção 1 deve listar exatamente os **11 arquivos ativos `> 200` linhas** renumerados de `1` a `11`, as Seções `3.2`, `3.5` e `5.#18` devem refletir a entrega da Spec 004, e o Roadmap da Seção 5 deve estar realinhado para `Spec 006` a `Spec 011` (com histórico de `Spec 001` a `Spec 005`).

- **CA-04 — Integridade do Repositório (Zero Regressão em Typecheck e Testes):**
  - **Dado** as atualizações nas skills, template e `docs/TECH_DEBT.md`
  - **Quando** forem executados os checkers em `backend/` e `frontend/` no fuso `America/Sao_Paulo`
  - **Então** `cd backend; npx tsc --noEmit; npm test` e `cd frontend; npx tsc --noEmit; npm test` devem finalizar com exit code `0`.
