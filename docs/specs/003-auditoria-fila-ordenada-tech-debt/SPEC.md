# SPEC 003 — Auditoria Profunda do `TECH_DEBT.md` e Criação da Fila Ordenada de Execução

- **Status:** CONCLUÍDO
- **Autor / Solicitante:** Engenharia UNIFIO (`/grill-me` + `spec-driven-workflow`)
- **Referências:** [AGENTS.md](../../../AGENTS.md) · [ARCHITECTURE.md](../../ARCHITECTURE.md) · [DOMAIN.md](../../DOMAIN.md) · [TECH_DEBT.md](../../TECH_DEBT.md)

---

## 1. Problema e Objetivo
- **Problema atual:** O documento `docs/TECH_DEBT.md` apresenta defasagens em relação ao estado real do repositório após a execução das Specs `001` e `002`: (1) ainda lista `backend/src/services/OccupancyEngineService.ts` com 629 linhas como o maior monólito do sistema (quando já foi decomposto em `backend/src/services/occupancy/*` com 85 linhas físicas); (2) utiliza um corte arbitrário de `> 250 linhas` na Seção 1 em vez da Regra de Ouro de `> 200 linhas` do `AGENTS.md`, omitindo `frontend/src/services/api.ts` (`263` linhas físicas / `236` não-vazias) e divergindo entre linhas físicas totais e linhas não-vazias; (3) cita caminhos antigos nos bugs `4.4` e `4.5` e omite detalhes de banco no bug `4.2`; e (4) não possui uma **lista ordenada e priorizada de execução** que oriente o ciclo autônomo de engenharia.
- **Objetivo esperado:** Revisar e atualizar `docs/TECH_DEBT.md` com base em auditoria verificada linha a linha no código-fonte atual e consolidar uma **Fila Ordenada de Execução (`#01` a `#19`)** estruturada por ondas de prioridade (`1º Bugs Críticos Seção 4 -> 2º Arquivos >200 linhas e Acoplamento Seção 1 -> 3º Responsividade Mobile Seção 2 -> 4º Dados Hardcoded Seção 3`), com metadados completos de camada (`[BACKEND]` / `[FRONTEND]`), severidade, pré-requisitos, checker de validação e agrupamento sugerido nas próximas Specs (`Spec 004` a `Spec 009`).
- **Perfis impactados:** Governança de Engenharia e Arquitetura (impacto indireto em `STUDENT`, `PROFESSOR` e `ADMIN` ao ordenar a resolução de bugs operacionais, responsividade mobile e cadastros).

## 2. Regras de Domínio e Diretrizes Aplicáveis
- **Regras de Negócio (`DOMAIN.md`):**
  - `RN01` a `RN12` e diretrizes `D07` a `D11` preservadas como referência de cada item da fila ordenada (com destaque para `RN12` em `America/Sao_Paulo`, `RN05`/`RN07` no bug `4.4`, `RN06` no bug `4.5` e `RN10` no bug `4.1`).
- **Regras de Arquitetura (`AGENTS.md` e `spec-driven-workflow`):**
  - **Prioridade Inviolável (`AGENTS.md`):** Sempre corrigir bugs conhecidos (Seção 4) antes de refatorar arquivos grandes (Seção 1);
  - **Limite de Tamanho (`AGENTS.md` Regra 2):** Auditar todos os arquivos do repositório sob o teto real de **200 linhas**, reportando de forma transparente tanto a contagem de **linhas físicas totais** quanto a de **linhas não-vazias**;
  - **Separação Estrita (`worktrees-backend-frontend`):** Cada item da lista ordenada deve ser classificado exclusivamente como `[BACKEND]` ou `[FRONTEND]`, permitindo execução paralela ou sequencial sem colisão de worktrees;
  - **Zero Alteração de Código de Produção nesta Spec:** Esta Spec atualiza exclusivamente a documentação de auditoria e planejamento em `docs/TECH_DEBT.md`, sem tocar em arquivos `.ts` ou `.tsx`.

## 3. Escopo e Fora de Escopo
### Dentro do escopo
- Atualização da **Seção 1** de `docs/TECH_DEBT.md`:
  - Ajustar o critério de auditoria de `> 250 linhas` para **`> 200 linhas`** (conforme `AGENTS.md`);
  - Registrar o status **`✅ RESOLVIDO (Spec 002)`** para `backend/src/services/OccupancyEngineService.ts` (reduzido de `709` linhas físicas / `629` não-vazias para **`85` linhas físicas / `77` não-vazias**, distribuído em 6 submódulos `<= 197` linhas em `backend/src/services/occupancy/`);
  - Incluir `frontend/src/services/api.ts` (**`263` linhas físicas / `236` não-vazias**) na tabela de arquivos acima de 200 linhas e exibir ambas as métricas (`Linhas Físicas / Não-Vazias`) para os 12 arquivos ativos acima do limite;
  - Atualizar a Seção `1.1` indicando o que já foi isolado na Spec 002 (`occupancyPresentation.ts` e `occupancySearchFilter.ts`) e o que permanece pendente no frontend e nos serviços que acessam `prisma.*` diretamente.
- Revisão e validação exata de linhas e arquivos nas **Seções 2, 3 e 4** de `docs/TECH_DEBT.md`:
  - Na Seção `3.2`, detalhar as referências exatas de `OFFICIAL_CLASS_GROUPS` em `frontend/src/context/AuthContext.tsx:21-31` e `frontend/src/components/map/MapFilterBar.tsx:3,38` (que duplicam estaticamente as 9 turmas do `backend/prisma/seed.ts:287-313` ignorando `GET /api/v1/academic/catalog`, além do comentário defasado em `seed.ts:278`) e as credenciais expostas (`AuthContext.tsx:53-54,188-236`);
  - Na Seção `4.2`, detalhar também o filtro `where: { releasedAt: null }` em `backend/src/repositories/environment.repository.ts` (linhas 10–13) frente à avaliação temporal em `backend/src/services/occupancy/occupancyChangeResolvers.ts` (linha 21);
  - Nas Seções `4.4` e `4.5`, atualizar as referências de código para os novos submódulos `backend/src/services/occupancy/occupancyAllocationValidator.ts` (linhas 29 e 38–54) e `backend/src/services/occupancy/occupancyPrecedenceEvaluator.ts` (linha 79), além da ausência da rota `PATCH /api/v1/blocks/:id/active` em `backend/src/routes/index.ts` e `backend/src/controllers/CrudController.ts`.
- Adição da **Seção 5 — Fila Ordenada de Execução e Roadmap de Specs (`#01` a `#19`)** em `docs/TECH_DEBT.md`:
  - Lista numerada sequencialmente de `#01` a `#19` seguindo estritamente a ordem:
    1. **Onda 1 — Bugs em Runtime e Falhas Lógicas (Seção 4: `#01` a `#06`)**;
    2. **Onda 2 — Arquivos `> 200` Linhas e Desacoplamento Arquitetural (Seção 1: `#07` a `#12`)**;
    3. **Onda 3 — Responsividade Mobile-First e Touch UI (Seção 2: `#13` a `#15`)**;
    4. **Onda 4 — Dinamização de Dados Hardcoded e Produção (Seção 3: `#16` a `#19`)**.
  - Cada item `#01` a `#19` deve conter: **Posição (`#NN`)**, **Camada (`[BACKEND]` ou `[FRONTEND]`)**, **Ref. `TECH_DEBT`**, **Severidade**, **Arquivos Alvo Verificados**, **Pré-requisitos**, **Checker de Verificação** e **Spec Futura Sugerida (`Spec 004` a `Spec 009`)**.

### Fora de escopo (NÃO alterar)
- Modificar qualquer arquivo de código-fonte em `backend/**` ou `frontend/**`.
- Alterar `backend/prisma/schema.prisma`, `backend/prisma/seed.ts`, `Dockerfile`, `docker-compose.yml` ou `nginx.conf`.
- Instalar ou remover pacotes em `package.json`.

## 4. Política de Dados Reais (Zero Fake Data)
- Todos os exemplos, contagens de linhas, caminhos de arquivos, nomes de turmas (`2º Termo A`, `4º Termo A`, `6º Termo A`, `8º Termo`), códigos de salas (`102`, `208`, `210`, `305`, `709`, `713`, `725`) e rotas citados na revisão do `docs/TECH_DEBT.md` devem refletir **exclusivamente** o código real do repositório e o `backend/prisma/seed.ts`.

## 5. Critérios de Aceitação (Verificáveis)

- **CA-01 — Auditoria Fiel de Linhas (`> 200` linhas) e Status Pós-Spec 002 na Seção 1:**
  - **Dado** a contagem física e não-vazia atual de todos os arquivos `.ts` e `.tsx` em `backend/` e `frontend/`
  - **Quando** a Seção 1 de `docs/TECH_DEBT.md` for revisada
  - **Então** o teto de auditoria deve estar alinhado a `200 linhas` (`AGENTS.md`), `OccupancyEngineService.ts` (`85` linhas físicas / `77` não-vazias) deve constar como `✅ RESOLVIDO (Spec 002)` com seus submódulos em `backend/src/services/occupancy/`, e os **12 arquivos ativos acima de 200 linhas** (incluindo `frontend/src/services/api.ts` com `263` linhas físicas / `236` não-vazias) devem exibir suas contagens reais verificadas.

- **CA-02 — Precisão de Caminhos, Linhas e Diagnósticos nas Seções 2, 3 e 4:**
  - **Dado** os pontos de responsividade (Seção 2), dados hardcoded (Seção 3) e bugs em runtime (Seção 4)
  - **Quando** cada item for confrontado com os arquivos reais do repositório
  - **Então** todas as citações de arquivos e linhas devem corresponder ao código atual (incluindo `occupancyAllocationValidator.ts` no bug `4.4`, `occupancyPrecedenceEvaluator.ts` + `CrudController.ts` + `routes/index.ts` no bug `4.5`, `environment.repository.ts` no bug `4.2` e as linhas exatas de `AuthContext.tsx` / `MapFilterBar.tsx` / `seed.ts` no item `3.2`).

- **CA-03 — Fila Ordenada de Execução (`#01` a `#19`) e Agrupamento em Specs (`Spec 004` a `Spec 009`):**
  - **Dado** a diretriz de priorização aprovada (`1º Seção 4 Bugs -> 2º Seção 1 Monólitos/Acoplamento -> 3º Seção 2 Mobile/Touch -> 4º Seção 3 Hardcoded/DB`)
  - **Quando** a Seção 5 (`Fila Ordenada de Execução e Roadmap de Specs`) for adicionada ao `docs/TECH_DEBT.md`
  - **Então** deve conter a lista ordenada `#01` a `#19` sem misturar `[BACKEND]` e `[FRONTEND]` no mesmo item atômico, especificando para cada item: camada, referência cruzada (`1.x`, `2.x`, `3.x`, `4.x`), severidade, arquivos afetados, pré-requisitos, comando `Checker` determinístico (considerando fuso `America/Sao_Paulo` e viewports `360x800` / `1366x768` quando aplicável) e o mapa de agrupamento de `Spec 004` a `Spec 009`.

- **CA-04 — Integridade do Repositório (Zero Regressão em Typecheck e Testes):**
  - **Dado** a atualização documental em `docs/TECH_DEBT.md` e os artefatos em `docs/specs/003-auditoria-fila-ordenada-tech-debt/`
  - **Quando** forem executados os checkers de integridade em `backend/` e `frontend/`
  - **Então** `npx tsc --noEmit` e `npm test` devem passar com exit code `0` em ambos os pacotes sem nenhuma alteração não autorizada em código-fonte.
