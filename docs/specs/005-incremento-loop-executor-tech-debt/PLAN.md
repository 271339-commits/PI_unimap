# PLAN 005 — Incremento do `loop-executor` para Baixa Automática no `TECH_DEBT.md` ao Finalizar Specs

- **Spec de Referência:** [SPEC.md](./SPEC.md)
- **Status:** CONCLUÍDO
- **Porte da Mudança:** PEQUENO (`4 arquivos de governança/documentação modificados`, zero alteração em código de produção `.ts`/`.tsx`)

---

## 1. Diagnóstico da Área Afetada (Verificado no Código)

A inspeção direta das skills em `.agents/skills/`, dos templates em `docs/specs/_TEMPLATE/` e do estado atual de `docs/TECH_DEBT.md` revelou os seguintes pontos exatos:

1. **Lacuna de Fechamento em `.agents/skills/loop-executor/SKILL.md` (66 linhas físicas):**
   - Na Seção 1, o contrato atual (`Select -> Act -> Check -> Retry -> Advance`) encerra no **Passo 1 — SELECT**, item 3 (linha 24):
     > *"Se houver tarefa `[!]` (Bloqueada) impedindo o progresso ou se **todas** as tarefas do escopo estiverem `[x]`, acione o **STOPPER**, atualize o `Status Global` no `TASKS.md` e entregue o relatório final."*
   - Não existe instrução para:
     - Atualizar `Status: CONCLUÍDO` em `SPEC.md` e `PLAN.md`;
     - Ler os débitos técnicos endereçados pela Spec e atualizar `docs/TECH_DEBT.md` (Seção 1 `Itens Resolvidos Recentemente`, tabela de arquivos `> 200` linhas, Seções `1.1/2/3/4` e Seção 5 `Fila Ordenada #01 a #19`).

2. **Ausência de Metadado de Rastreabilidade em `.agents/skills/spec-driven-workflow/SKILL.md` (78 linhas físicas) e `docs/specs/_TEMPLATE/SPEC.md` (36 linhas físicas):**
   - `docs/specs/_TEMPLATE/SPEC.md` (linhas 3–5) contém apenas `Status`, `Autor / Solicitante` e `Referências`, sem um campo estruturado `- **Débitos Alvo (\`TECH_DEBT.md\`):**` que vincule deterministicamente a Spec aos IDs de `docs/TECH_DEBT.md`.
   - `.agents/skills/spec-driven-workflow/SKILL.md` (Fase 1, linhas 29–40, e Fase 4, linhas 63–69) consulta `docs/TECH_DEBT.md`, mas não exige o registro explícito dos IDs de débito no cabeçalho do `SPEC.md`.

3. **Defasagem Pós-Spec 004 em `docs/TECH_DEBT.md` (240 linhas físicas):**
   - **Linha 3:** Declara `(atualizada pós-Spec 001 e pós-Spec 002)`, omitindo as Specs `003`, `004` e `005`.
   - **Seção 1 (linhas 16–42):** Lista `backend/prisma/seed.ts` como item `#1` da tabela de arquivos ativos `> 200` linhas com **671 linhas físicas / 624 não-vazias**, quando na realidade a **Spec 004** já reduziu `backend/prisma/seed.ts` para **20 linhas físicas / 17 não-vazias** e extraiu 6 submódulos `<= 198` linhas físicas em `backend/prisma/seed/`:
     - `seedRunner.ts`: `198` físicas / `174` não-vazias;
     - `schedulesCatalog.ts`: `161` físicas / `157` não-vazias;
     - `types.ts`: `132` físicas / `118` não-vazias;
     - `infrastructureCatalog.ts`: `121` físicas / `116` não-vazias;
     - `academicCatalog.ts`: `80` físicas / `76` não-vazias;
     - `index.ts`: `5` físicas / `5` não-vazias.
   - **Seção 3.2 (linhas 126–128):** Cita `backend/prisma/seed.ts (linhas 278 e 287–313)` e o comentário defasado *"8 Turmas Oficiais"*, que já foi corrigido na Spec 004 em `backend/prisma/seed/academicCatalog.ts` (linha 8: `/** 3. Curso e Todas as 9 Turmas Oficiais de Engenharia de Software (PDF UNIFIO). */`, linhas 13–23: `SEED_CLASS_GROUPS`).
   - **Seção 3.5 (linhas 141–143):** Ainda descreve `backend/prisma/seed.ts (671 linhas físicas / 624 não-vazias)` como script procedural monolítico.
   - **Seção 5 (linhas 190–240):**
     - Os itens `#07` a `#11` referenciam as posições antigas da tabela da Seção 1 (`1.#2` a `1.#12`);
     - O item `#18` (`linha 226`) ainda inclui a modularização de `backend/prisma/seed.ts` (`671 / 624`) e a correção do comentário da linha 278 como pendentes;
     - As colunas `Spec Sugerida` e a tabela `Mapa de Agrupamento Sugerido para as Próximas Specs` (linhas 231–240) numeram as próximas entregas como `Spec 004` a `Spec 009`, colidindo com a `Spec 004` (já concluída para o seed) e com esta `Spec 005`.

---

## 2. Abordagem Escolhida

1. **Evolução do Contrato do `loop-executor` (`.agents/skills/loop-executor/SKILL.md`):**
   - Expandir o ciclo para `Select -> Act -> Check -> Retry -> Advance -> Close`;
   - Definir o **Passo 6 — CLOSE (Fechamento da Spec e Sincronização Obrigatória do `TECH_DEBT.md`)**, executado automaticamente quando o `SELECT` constatar que todas as tarefas da Spec estão `[x]`, padronizando a atualização de `SPEC.md`, `PLAN.md`, `TASKS.md` e `docs/TECH_DEBT.md` (cabeçalho, Seção 1 com auditoria PowerShell de linhas, Seções `1.1/2/3/4` e Seção 5).
2. **Alinhamento do `spec-driven-workflow` e `_TEMPLATE/SPEC.md`:**
   - Incluir o campo `- **Débitos Alvo (\`TECH_DEBT.md\`):**` no template `docs/specs/_TEMPLATE/SPEC.md` e nas instruções de Fase 1 e Fase 4 de `.agents/skills/spec-driven-workflow/SKILL.md`.
3. **Saneamento e Baixa Retroativa da Spec 004 em `docs/TECH_DEBT.md`:**
   - Aplicar exatamente as regras do novo Passo 6 do `loop-executor` para registrar `backend/prisma/seed.ts` como `✅ RESOLVIDO (Spec 004)` na Seção 1, renumerar os **11 arquivos ativos `> 200` linhas** (`#1` a `#11`), atualizar as Seções `3.2`, `3.5` e `5.#18` e realinhar o Roadmap da Seção 5 para **`Spec 006` a `Spec 011`** (documentando também o resumo das Specs concluídas `Spec 001` a `Spec 005`).

---

## 3. Mapa de Arquivos Afetados

| Caminho | Camada | Linhas Atuais -> Estimadas | Ação | O que muda e por quê |
| :--- | :--- | :---: | :---: | :--- |
| `.agents/skills/loop-executor/SKILL.md` | Governança / Skill | `66 -> ~105` | Modificar | Adiciona o **Passo 6 — CLOSE (Fechamento da Spec e Sincronização do `TECH_DEBT.md`)** ao atingir 100% de tarefas `[x]`. |
| `.agents/skills/spec-driven-workflow/SKILL.md` | Governança / Skill | `78 -> ~88` | Modificar | Exige o campo `Débitos Alvo (TECH_DEBT.md)` no `SPEC.md` (Fase 1) e referencia a baixa automática no `TECH_DEBT.md` (Fase 4). |
| `docs/specs/_TEMPLATE/SPEC.md` | Governança / Template | `36 -> ~38` | Modificar | Adiciona `- **Débitos Alvo (\`TECH_DEBT.md\`):**` nos metadados do template oficial. |
| `docs/TECH_DEBT.md` | Documentação / Auditoria | `240 -> ~258` | Modificar | Registra baixa retroativa da Spec 004 (`seed.ts`: `671 -> 20` linhas), renumera os 11 arquivos ativos `> 200` linhas e realinha o Roadmap para `Spec 006` a `Spec 011`. |

---

## 4. Impacto em Schema, Contratos, Dependências e Infra
- **Prisma (`schema.prisma` / `seed.ts`):** Sem alterações.
- **API `/api/v1/*` & Socket.IO (`occupancy:updated`):** Sem alterações.
- **Novas Dependências (`AGENTS.md` Regra 4):** Nenhuma.
- **Deploy (`Dockerfile`, `docker-compose.yml`, `nginx.conf`):** Sem alterações.

---

## 5. Estratégia de Verificação (Por Critério de Aceitação)

| CA | Tipo de Verificação | Comando / Roteiro Exato | O que será validado |
| :--- | :--- | :--- | :--- |
| CA-01 | Inspeção de Contrato em `loop-executor` | `Get-Content .agents/skills/loop-executor/SKILL.md` | Presença do Passo 6 (CLOSE) detalhando atualização de `SPEC.md`, `PLAN.md`, `TASKS.md` e das Seções 1, 1.1/2/3/4 e 5 de `docs/TECH_DEBT.md`. |
| CA-02 | Inspeção de Template e `spec-driven-workflow` | `Get-Content .agents/skills/spec-driven-workflow/SKILL.md, docs/specs/_TEMPLATE/SPEC.md` | Presença do metadado `Débitos Alvo (TECH_DEBT.md)` em ambos os arquivos. |
| CA-03 | Auditoria PowerShell de Linhas vs. `TECH_DEBT.md` | `Get-ChildItem -Path backend/src, backend/prisma, frontend/src -Recurse -File -Include *.ts,*.tsx \| ForEach-Object { $c = Get-Content $_.FullName; [PSCustomObject]@{ Path = $_.FullName; Physical = $c.Count; NonEmpty = ($c \| Where-Object { $_.Trim() -ne '' }).Count } } \| Where-Object { $_.Physical -gt 200 }` | Confirma que os 11 arquivos `> 200` linhas coincidem com a Seção 1, que `seed.ts` (`20/17`) e `backend/prisma/seed/*.ts` (`<= 198`) constam como resolvidos na Spec 004 e que o Roadmap está alinhado para `Spec 006`–`011`. |
| CA-04 | Typecheck & Suítes Automatizadas | `cd backend; npx tsc --noEmit; npm test` e `cd frontend; npx tsc --noEmit; npm test` | Exit code `0` em ambos os pacotes sem regressões. |

---

## 6. Riscos e Plano de Rollback

| Risco | Probabilidade | Impacto | Mitigação |
| :--- | :---: | :---: | :--- |
| Uma Spec resolver apenas parte de um item composto do `TECH_DEBT.md` (ex: Spec 004 resolveu a modularização de `seed.ts` em `#18`, mas não a persistência dos 11 pontos físicos no banco) | Alta | Médio | Documentar explicitamente no `loop-executor` a distinção entre baixa total (`✅ RESOLVIDO (Spec NNN)`) e baixa parcial (`✅ PARCIALMENTE RESOLVIDO (Spec NNN)`), preservando na fila o escopo remanescente. |
| Renumeração da tabela da Seção 1 (`#1` a `#11`) dessincronizar as referências cruzadas `1.#N` na Fila Ordenada da Seção 5 | Média | Baixo | Incluir no Passo 6 do `loop-executor` e na Tarefa T02 a revisão cruzada das referências `1.#N` da Seção 5 sempre que um item da Seção 1 for movido para `Itens Resolvidos Recentemente`. |

- **Rollback:** `git checkout -- .agents/skills/loop-executor/SKILL.md .agents/skills/spec-driven-workflow/SKILL.md docs/specs/_TEMPLATE/SPEC.md docs/TECH_DEBT.md`

---

## 7. Revisão Crítica Adversarial (Auditoria Pré-Execução)
- [x] Todos os arquivos, símbolos e rotas citados foram verificados no código real?
- [x] Todos os arquivos consumidores/importadores foram incluídos no mapa?
- [x] Respeita `AGENTS.md` (<= 200 linhas para componentes, sem dados fixos na view, touch `>= 44px`, `100dvh`, sem dependências surpresa)?
- [x] Respeita `DOMAIN.md` (`RN01–RN12`, fuso `America/Sao_Paulo`, status efêmero)?
- [x] Nível de Confiança: `ALTA`
