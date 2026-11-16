# PLAN 004 — Abstração Declarativa e Modularização do `backend/prisma/seed.ts`

- **Spec de Referência:** [SPEC.md](./SPEC.md)
- **Status:** AGUARDANDO REVISÃO
- **Porte da Mudança:** MÉDIO (`1 arquivo modificado + 7 arquivos criados em backend/`, zero alteração em schema Prisma, contratos de API ou frontend)

---

## 1. Diagnóstico da Área Afetada (Verificado no Código)

- **Monólito Procedural (`backend/prisma/seed.ts:1-671`):**
  - O arquivo possui **671 linhas físicas (624 linhas não-vazias)** e concentra em uma única função `main()` (`seed.ts:13-662`):
    1. **Limpeza sequencial (`seed.ts:16-28`):** 13 chamadas `prisma.<model>.deleteMany()` na ordem inversa de chave estrangeira;
    2. **Usuários (`seed.ts:30-71`):** Criação individual de 4 usuários (`adminUser`, `userCarlos`, `userHenrique` e aluno) compartilhando o hash bcrypt de `'Unifio@2026'`;
    3. **Infraestrutura física (`seed.ts:73-276`):** Criação manual de 4 blocos (`block1`, `block2`, `block3`, `block7`), 7 andares (`floor1_0` a `floor7_3`) e 12 ambientes (`env102` a `env730`), encadeando variáveis locais `.id`;
    4. **Catálogo acadêmico (`seed.ts:278-444`):** Criação do curso `courseES` (`seed.ts:279-285`), 9 turmas (`cg2A` a `cg8A` em `seed.ts:287-313`, com comentário defasado na linha `278` dizendo *"3. Curso e Todas as 8 Turmas Oficiais"*), 17 professores (`profHenrique` a `profPatricia` em `seed.ts:316-376`) e 22 disciplinas (`subjReq` a `subjMet` em `seed.ts:379-444`);
    5. **Helper e Alocações de Horários (`seed.ts:446-594`):** Define `validFrom` (`2026-01-01T00:00:00.000-03:00`), `validUntil` (`2026-12-31T23:59:59.999-03:00`), a função interna `scheduleClass` (`seed.ts:450-493`) e 59 chamadas imperativas distribuídas pelas 9 páginas do PDF da UNIFIO (`seed.ts:498-593`), guardando os 10 horários criados para a Sala `208` no array `schedulesRoom208` (`seed.ts:561-571`);
    6. **Cenário Operacional e Auditoria (`seed.ts:595-656`):** Cria `impediment208` (`BLOCKED` na Sala `208` de `now - 7d` até `now + 14d`), itera sobre `schedulesRoom208` criando 10 registros de `OperationalChange` (`ROOM_TRANSFER` para a Sala `210`) e insere 3 registros em `AuditHistory` (`SHIFT_START`, `IMPEDIMENT_CREATED`, `ROOM_TRANSFER_REGISTERED`).
- **Consumidores e Integração de Build:**
  - `backend/package.json:16,20`: executa `tsx prisma/seed.ts`;
  - `backend/tsconfig.json:27`: inclui `"prisma/**/*"` na compilação TypeScript com `"rootDir": "."` e `"outDir": "./dist"`;
  - `Dockerfile:72`: executa `node dist/prisma/seed.js` no container de produção quando o banco está vazio;
  - Nenhum arquivo em `backend/src/**` ou `backend/tests/**` importa `backend/prisma/seed.ts` diretamente hoje (`backend/tests/helpers/unifioFixtures.ts` define fixtures próprias em memória e `backend/tests/integration/techDebt.bugs.spec.ts` consulta os registros já semeados no banco via endpoints REST).
- **Colisão com `TECH_DEBT.md`:**
  - Resolve diretamente o item `#1` da Seção 1 (`backend/prisma/seed.ts` com 671 linhas), o comentário defasado apontado na Seção `3.2` (`seed.ts:278`) e a modularização estrutural da Seção `3.5`.
  - **Não colide** com nenhum dos bugs em runtime `4.1` a `4.6`, pois preserva 100% os dados semeados no banco que servem de base para `backend/tests/integration/techDebt.bugs.spec.ts`.

---

## 2. Abordagem Escolhida e Alternativas

Adotaremos o padrão **Catálogos Declarativos Tipados por Chaves Naturais + Motor de Resolução Indexado (`backend/prisma/seed/*`)**:
1. **Separação Dados vs. Execução (`Strangler Fig`):** Extrairemos todos os dados estáticos de `seed.ts` para 3 catálogos declarativos puros (`infrastructureCatalog.ts`, `academicCatalog.ts`, `schedulesCatalog.ts`) tipados por `types.ts`, referenciando entidades por suas chaves naturais únicas (`blockCode`, `floorLevel`, `environmentCode`, `classGroupName`, `professorRegistration`, `subjectCode`, `userEmail`).
2. **Motor de Resolução (`seedRunner.ts`):** Implementaremos `runOfficialSeed(prisma)` que executa o reset determinístico (`cleanupSeedDatabase`), popula os catálogos indexando os IDs gerados em mapas (`Map<string, string>`), cria as alocações horárias a partir de `SEED_SCHEDULE_PAGES` (lançando erro explícito se qualquer chave natural for inválida) e aplica o cenário operacional (`208 -> 210`) e os logs de auditoria.
3. **Zero Quebra de Infra/Contratos:** `backend/prisma/seed.ts` permanece no mesmo caminho como entrypoint CLI (`<= 60` linhas), mantendo `npm run prisma:seed` e `node dist/prisma/seed.js` (`Dockerfile`) 100% compatíveis.

---

## 3. Mapa de Arquivos Afetados

| Caminho | Camada | Linhas Atuais -> Estimadas | Ação | O que muda e por quê |
| :--- | :--- | :---: | :---: | :--- |
| `backend/prisma/seed/types.ts` | Backend (Seed) | `0 -> ~95` | Criar | Define tipos declarativos para usuários, blocos, andares, ambientes, cursos, turmas, docentes, disciplinas, páginas de horário, cenário operacional e mapas de IDs. |
| `backend/prisma/seed/infrastructureCatalog.ts` | Backend (Seed) | `0 -> ~155` | Criar | Declara `SEED_DEFAULT_PASSWORD`, `SEED_USERS` (4), `SEED_BLOCKS` (4), `SEED_FLOORS` (7) e `SEED_ENVIRONMENTS` (12 salas reais). |
| `backend/prisma/seed/academicCatalog.ts` | Backend (Seed) | `0 -> ~145` | Criar | Declara `SEED_COURSES` (`ES`), `SEED_CLASS_GROUPS` (9 turmas oficiais, corrigindo o comentário de 8 para 9), `SEED_PROFESSORS` (17) e `SEED_SUBJECTS` (22). |
| `backend/prisma/seed/schedulesCatalog.ts` | Backend (Seed) | `0 -> ~165` | Criar | Declara `SEED_VALID_FROM`, `SEED_VALID_UNTIL` (`-03:00`), `SEED_SCHEDULE_PAGES` (9 páginas do PDF) e `SEED_ACTIVE_OPERATIONAL_SCENARIO` (`208 -> 210` + auditoria). |
| `backend/prisma/seed/seedRunner.ts` | Backend (Seed) | `0 -> ~175` | Criar | Implementa `cleanupSeedDatabase`, helpers indexados por `Map<code, id>` e `runOfficialSeed(prisma)` retornando métricas e códigos das salas criadas. |
| `backend/prisma/seed/index.ts` | Backend (Seed) | `0 -> ~20` | Criar | Barrel file reexportando tipos, catálogos declarativos e `runOfficialSeed`. |
| `backend/prisma/seed.ts` | Backend (Seed) | `671 -> ~45` | Modificar | Substitui o script procedural monolítico pela chamada a `runOfficialSeed(prisma)`, mantendo logs e tratamento de erro/desconexão. |
| `backend/tests/unit/seedAbstraction.spec.ts` | Backend (Test) | `0 -> ~135` | Criar | Testa integridade referencial cruzada dos catálogos declarativos, contagens oficiais (4 blocos, 12 salas, 9 turmas, 17 docentes, 22 matérias, 90 slots em 59 alocações) e fuso `-03:00`. |

---

## 4. Impacto em Schema, Contratos, Dependências e Infra
- **Prisma (`schema.prisma` / `seed.ts`):** `schema.prisma` permanece inalterado (zero necessidade de `prisma db push` ou migration). `seed.ts` mantém exatamente o mesmo entrypoint e o mesmo estado final no PostgreSQL.
- **API `/api/v1/*` & Socket.IO (`occupancy:updated`):** Sem alterações de contrato HTTP ou WebSocket.
- **Novas Dependências (`AGENTS.md` Regra 4):** Nenhuma.
- **Deploy (`Dockerfile`, `docker-compose.yml`, `nginx.conf`):** Sem alterações (`npm run build` compila `prisma/seed.ts` e `prisma/seed/*.ts` para `dist/prisma/seed.js` e `dist/prisma/seed/*.js`, mantendo o comando do `Dockerfile` na linha 72 intacto).

---

## 5. Estratégia de Verificação (Por Critério de Aceitação)

| CA | Tipo de Verificação | Comando / Roteiro Exato | O que será validado |
| :--- | :--- | :--- | :--- |
| CA-01 | Auditoria de Linhas (PowerShell) | `Get-ChildItem -Path backend/prisma/seed.ts, backend/prisma/seed/*.ts, backend/tests/unit/seedAbstraction.spec.ts \| ForEach-Object { [PSCustomObject]@{ File = $_.Name; Lines = (Get-Content $_.FullName).Count } }` | Confirma que todos os arquivos criados/modificados possuem `<= 200` linhas físicas. |
| CA-02 | Teste Unitário de Catálogos Declarativos | `cd backend; npx vitest run tests/unit/seedAbstraction.spec.ts` | Valida chaves naturais, integridade referencial cruzada (blocos, andares, salas, 9 turmas, 17 docentes, 22 disciplinas), inexistência de choque de horário e fuso `-03:00`. |
| CA-03 | Execução Real do Seed no PostgreSQL | `cd backend; npm run prisma:seed` | Confirma que o banco é limpo e populado com as 12 salas (`102` a `730`), 9 turmas, grades, impedimento da sala `208` -> `210` e histórico de auditoria. |
| CA-04 | Typecheck, Build Docker/TSC e Suíte Completa | `cd backend; npx tsc --noEmit; npm run build; npm test` | Garante zero erros de compilação, geração de `dist/prisma/seed.js` e 100% dos testes unitários e de integração passando. |

---

## 6. Riscos e Plano de Rollback

| Risco | Probabilidade | Impacto | Mitigação |
| :--- | :---: | :---: | :--- |
| Divergência sutil em algum código ou relacionamento natural durante a extração das 9 páginas de horários | Baixa | Alto | Validar com `seedAbstraction.spec.ts` que todas as 59 entradas de aula (90 slots `Schedule` no total, sendo 10 por turma, incluindo os 10 slots da Sala `208`) correspondem exatamente ao `seed.ts` original. |
| Caminho compilado em `dist/prisma/seed.js` falhar ao resolver imports relativos no estágio de produção do Docker | Baixa | Médio | Usar imports relativos padrão CommonJS/TS (`./seed`) e verificar a geração de `backend/dist/prisma/seed.js` via `cd backend; npm run build`. |

- **Rollback:** Executar `git checkout -- backend/prisma/seed.ts` e remover a pasta `backend/prisma/seed/` e `backend/tests/unit/seedAbstraction.spec.ts`. Como não há mudanças em `schema.prisma`, o rollback é imediato.

---

## 7. Revisão Crítica Adversarial (Auditoria Pré-Execução)
- [x] Todos os arquivos, símbolos e rotas citados foram verificados no código real?
- [x] Todos os arquivos consumidores/importadores foram incluídos no mapa (`package.json`, `tsconfig.json`, `Dockerfile`)?
- [x] Respeita `AGENTS.md` (`<= 200` linhas físicas por arquivo, separação estrita dados vs. execução, zero dependências surpresa)?
- [x] Respeita `DOMAIN.md` (`RN01–RN12`, fuso `America/Sao_Paulo` `-03:00`, dados reais da UNIFIO)?
- [x] Nível de Confiança: `ALTA`
