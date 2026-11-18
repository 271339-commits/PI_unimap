---
name: spec-driven-workflow
description: Use quando o usuário pedir para criar uma nova feature, corrigir bugs do TECH_DEBT.md, planejar mudanças com Spec-Driven Development (SDD) ou gerar arquivos SPEC.md, PLAN.md e TASKS.md.
---

# Fluxo Spec-Driven Development (SDD) — UNIFIO Occupancy System

Este fluxo garante que toda demanda (nova funcionalidade, correção de bug ou refatoração) passe por especificação formal, planejamento arquitetural e fatiamento atômico antes de qualquer alteração em código-fonte.

---

## 1. Estrutura de Diretórios e Artefatos

Cada demanda recebe uma pasta numerada em `docs/specs/NNN-slug/`:

```text
docs/specs/NNN-slug/
├── SPEC.md     # O QUE construir: problema, regras RN01–RN12, escopo e Critérios de Aceitação (CA)
├── PLAN.md     # COMO construir: diagnóstico no código, arquivos, contratos, revisão crítica e rollback
└── TASKS.md    # Checklist atômico fatiado em [BACKEND] vs [FRONTEND] com Checkers para Loop
```

> **Templates base:** Utilize os modelos em `docs/specs/_TEMPLATE/` (`SPEC.md`, `PLAN.md`, `TASKS.md`) como ponto de partida.

---

## 2. Etapas Obrigatórias (Somente Leitura até o Portão de Aprovação)

### Fase 1 — Exploração e `SPEC.md`
1. Leia obrigatoriamente `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/DOMAIN.md` e `docs/TECH_DEBT.md`.
2. Verifique as skills aplicáveis em `.agents/skills/`:
   - `refatoracao-segura` (Strangler Fig Pattern: isolar dados -> quebrar 1 subcomponente por vez -> zero regressão visual);
   - `ui-mapa-responsivo` (responsividade dual desktop/mobile, toque sem depender de `hover`);
   - `worktrees-backend-frontend` (fronteiras `backend/**` vs `frontend/**` e retrocompatibilidade de DTOs).
3. Se houver ambiguidades bloqueantes que alterem o desenho da solução, pare e faça no máximo **5 perguntas objetivas** ao usuário antes de gerar `SPEC.md`.
4. Redija `SPEC.md` com:
   - Metadado obrigatório `- **Débitos Alvo (\`TECH_DEBT.md\`):**` mapeando explicitamente os IDs das Seções `1` (`1.#N`), `1.1`, `2` (`2.x`), `3` (`3.x`), `4` (`4.x`) e `5` (`Fila #01` a `#19`), ou `Nenhum (Nova Funcionalidade)`;
   - Problema, objetivo e perfis impactados (`STUDENT`, `PROFESSOR`, `ADMIN`);
   - Regras de domínio aplicáveis (`RN01–RN12` e diretrizes `D07–D11`);
   - Política de **Zero Dados Fakes** (usar entidades reais de `backend/prisma/seed.ts` / `backend/prisma/seed/`);
   - Critérios de Aceitação (`CA-01`, `CA-02`...) no formato estrito **`Dado ... / Quando ... / Então ...`**, explicitando fuso `America/Sao_Paulo` em fluxos temporais e viewports `360x800` / `1366x768` em UI.

### Fase 2 — Arquitetura e `PLAN.md`
1. Inspecione no código-fonte real cada arquivo citado (caminhos, símbolos e linhas exatas).
2. Verifique se a demanda colide com algum bug aberto da Seção 4 de `docs/TECH_DEBT.md` (`4.1` a `4.6`). **Regra:** corrija bugs lógicos antes de refatorar a estrutura.
3. Redija `PLAN.md` contendo:
   - Diagnóstico verificado no código;
   - Abordagem (com garantia de retrocompatibilidade em API `/api/v1/*` e Socket.IO `occupancy:updated`);
   - Tabela de arquivos afetados com contagem de linhas atuais vs. estimadas (`<= 200` linhas para componentes/views);
   - Impacto em schema Prisma (`prisma db push`, sem migrations automáticas), `seed.ts`, rotas e infraestrutura (`Dockerfile`, `docker-compose.yml`, `nginx.conf`);
   - Estratégia de verificação para cada `CA` (comandos `tsc --noEmit`, `npm test`, `npm run build` e roteiro manual/browser);
   - Análise de riscos e plano de rollback.
4. **Proporcionalidade:** Para demandas pequenas (`<= 3` arquivos, sem alteração de schema Prisma nem contrato de API/Socket), gere um plano enxuto mantendo apenas Diagnóstico, Abordagem, Arquivos Afetados, Verificação e Rollback.

### Fase 3 — Revisão Crítica Adversarial
Antes de pedir aprovação, audite o `PLAN.md` sob perspectiva cética (preferencialmente em contexto limpo via subagente `research`):
- Todos os arquivos, rotas e símbolos citados existem realmente no código?
- Todos os arquivos que importam os módulos alterados foram mapeados?
- Nenhuma biblioteca nova está sendo adicionada sem solicitação explícita (`AGENTS.md` Regra 4)?
- Nenhum componente/view novo ou modificado ultrapassa **200 linhas** (arquivos legados >200 linhas não devem ser inflados)?
- Todas as interações de mapa/UI funcionam sem `hover` exclusivo, com alvo `>= 44px` e altura `100dvh`?
- O `OccupancyEngineService` mantém o status físico efêmero (`RN12`) no fuso `America/Sao_Paulo`?

### Fase 4 — Fatiamento em `TASKS.md` e Portão de Aprovação (Manual vs. Auto-Grill)
1. Quebre o `PLAN.md` aprovado em tarefas atômicas (`T01`, `T02`...) no `TASKS.md`:
   - Máximo de 1 a 3 arquivos coesos por tarefa;
   - Separação estrita entre `[BACKEND]` (`backend/**`) e `[FRONTEND]` (`frontend/**`), nunca misturando ambos na mesma tarefa;
   - Tarefas de Backend que definem contratos precedem as de Frontend;
   - Toda tarefa possui um `Checker` determinístico com exit code `0`.
2. **Fechamento Automático pós-Execução:** Ao atingir 100% das tarefas marcadas como `[x]` no `TASKS.md` durante a execução via `loop-executor` ou `auto-tech-debt-loop`, o **Passo 6 — CLOSE** atualizará automaticamente `SPEC.md`, `PLAN.md` e `TASKS.md` para `CONCLUÍDO` e dará baixa sincronizada dos `Débitos Alvo` em `docs/TECH_DEBT.md`.
3. **Portão de Aprovação:**
   - **Modo Interativo Manual:** PARE no Portão de Aprovação e aguarde o aval explícito do usuário antes de editar arquivos `.ts`, `.tsx`, `package.json` ou `schema.prisma`.
   - **Modo Autônomo (`auto-tech-debt-loop` / `.agents/workflows/tech_debt_loop.py`):** O **Agente Crítico (`Critic / Auto-Grill`)** audita os artefatos em contexto isolado (até 2 revisões com o `Planner`) e aprova automaticamente para implementação, pausando para intervenção humana **apenas** se a Spec exigir nova dependência em `package.json`, tiver ambiguidade de domínio bloqueante ou reprovar 2 vezes seguidas.

---

## 3. Regras Invioláveis

1. **Proibido inventar:** Nunca cite arquivo, função, endpoint ou dado que não tenha sido verificado no código. Marque qualquer inferência como `[SUPOSIÇÃO]`.
2. **Proibido dados fakes:** Em especificações e planos de teste, utilize exclusivamente salas, blocos, turmas, disciplinas e usuários reais do domínio UNIFIO (`backend/prisma/seed.ts`).
3. **Respeito ao Windows/PowerShell:** Escreva comandos de terminal compatíveis com PowerShell (ex: `cd backend; npx tsc --noEmit` ou comandos em linhas separadas).
4. **Proibido alterar estado antes da aprovação:** Durante a elaboração de `SPEC.md`, `PLAN.md` e `TASKS.md`, execute apenas leituras, buscas e checagens de tipo (`npx tsc --noEmit`).
