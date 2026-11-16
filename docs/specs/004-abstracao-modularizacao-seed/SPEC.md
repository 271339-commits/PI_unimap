# SPEC 004 — Abstração Declarativa e Modularização do `backend/prisma/seed.ts`

- **Status:** RASCUNHO (AGUARDANDO APROVAÇÃO)
- **Autor / Solicitante:** Engenharia UNIFIO (`/grill-me` + `spec-driven-workflow`)
- **Referências:** [AGENTS.md](../../../AGENTS.md) · [ARCHITECTURE.md](../../ARCHITECTURE.md) · [DOMAIN.md](../../DOMAIN.md) · [TECH_DEBT.md](../../TECH_DEBT.md)

---

## 1. Problema e Objetivo
- **Problema atual:** O arquivo `backend/prisma/seed.ts` é atualmente o maior arquivo do repositório (**671 linhas físicas / 624 linhas não-vazias**, item `#1` da Seção 1 e item `3.5` de `docs/TECH_DEBT.md`). Ele mistura em um único script procedural a limpeza do banco, a definição estática de dados e a lógica imperativa de criação de 4 usuários, 4 blocos, 7 andares, 12 ambientes, 1 curso, 9 turmas (com comentário defasado na linha 278 citando *"8 Turmas Oficiais"*), 17 docentes, 22 disciplinas, 9 grades horárias encadeadas por variáveis locais (`env709.id`, `cg2A.id`, `subjReq.id`, `profHenrique.id`), além do cenário operacional ativo (`208 -> 210`) e logs de auditoria.
- **Objetivo esperado:** Decompor e abstrair `backend/prisma/seed.ts` em submódulos declarativos e um motor de execução tipado em `backend/prisma/seed/`, garantindo que **nenhum arquivo ultrapasse 200 linhas físicas** (`AGENTS.md`), eliminando o acoplamento por variáveis locais via resolução por chaves naturais de domínio (`code`, `registration`, `email`, `name` mapeados em `Map<string, string>`), exportando `runOfficialSeed(prisma)` para uso programático/testes e mantendo **100% de paridade nos dados persistidos** e compatibilidade com `npm run prisma:seed` e `Dockerfile` (`dist/prisma/seed.js`).
- **Perfis impactados:** Governança de Engenharia e Infraestrutura de Dados (impacto indireto em `STUDENT`, `PROFESSOR` e `ADMIN` ao garantir integridade determinística da carga oficial da UNIFIO).

## 2. Regras de Domínio e Diretrizes Aplicáveis
- **Regras de Negócio (`DOMAIN.md`):**
  - `RN01` (alocação de grade oficial em dias e faixas horárias válidas);
  - `RN02`, `RN03`, `RN04` e `RN05` (preservação da grade oficial de `208` frente ao impedimento `BLOCKED` e transferência ativa para `210`);
  - `RN06` (preservação do flag `isActive: true` nas entidades criadas);
  - `RN09` (registro inicial imutável na trilha `AuditHistory` com origens `AUTOMATIC_ENGINE` e `MANUAL_ADMIN`);
  - `RN12` e diretrizes `D10`/`D11` (convenção dos 3 dígitos `XYZ` de bloco/andar/sala e vigências explícitas no fuso `America/Sao_Paulo` `-03:00`).
- **Regras de Arquitetura (`AGENTS.md` e Skills):**
  - **Refatoração Segura (`refatoracao-segura`):** Separar dados declarativos da lógica de persistência sem alterar o estado resultante no banco de dados (zero regressão funcional nas suítes de integração existentes);
  - **Limite de Tamanho (`AGENTS.md` Regra 2):** Todos os arquivos criados ou modificados em `backend/prisma/` e `backend/tests/` devem ter **`<= 200` linhas físicas**;
  - **Isolamento de Camada (`worktrees-backend-frontend`):** Escopo estritamente contido em `backend/**` (proibido tocar em `frontend/**`);
  - **Proibição de Dependências Surpresa (`AGENTS.md` Regra 4):** Nenhuma biblioteca externa nova será adicionada ao `package.json`.

## 3. Escopo e Fora de Escopo

### Dentro do escopo
- Criação do módulo `backend/prisma/seed/` contendo:
  - `types.ts`: Contratos TypeScript para catálogos declarativos (usuários, blocos, andares, salas, cursos, turmas, docentes, disciplinas, páginas de horário por turma, cenário operacional e mapas de resolução de IDs);
  - `infrastructureCatalog.ts`: Catálogo declarativo dos 4 usuários (`coord.es@unifio.edu.br`, `carlos.mendes@unifio.edu.br`, `henrique.almeida@unifio.edu.br`, `aluno.es@unifio.edu.br`), 4 blocos (`1`, `2`, `3`, `7`), 7 andares e 12 salas/laboratórios (`102`, `104`, `208`, `210`, `305`, `705`, `709`, `711`, `712`, `713`, `725`, `730`);
  - `academicCatalog.ts`: Catálogo declarativo do curso de Engenharia de Software (`ES`), das **9 turmas oficiais** (`2º Termo A` a `8º Termo`, corrigindo a documentação interna de 8 para 9 turmas), dos 17 docentes (`DOC-2001` a `DOC-2017`) e das 22 disciplinas (`ES-REQ` a `ES-MET`);
  - `schedulesCatalog.ts`: Catálogo declarativo das 9 páginas de grade horária oficial (`validFrom: 2026-01-01T00:00:00.000-03:00` a `validUntil: 2026-12-31T23:59:59.999-03:00`) e do cenário operacional ativo (impedimento `BLOCKED` na sala `208` com transferência das aulas do `6º Termo A` para a sala `210` e 3 registros de `AuditHistory`);
  - `seedRunner.ts`: Motor abstrato de seed (`cleanupSeedDatabase`, `runOfficialSeed`) que consome os catálogos declarativos, resolve relacionamentos por chaves naturais (`Map<code, id>`) e retorna um resumo estruturado da carga;
  - `index.ts`: Barrel export do módulo de seed.
- Redução de `backend/prisma/seed.ts` para um entrypoint enxuto (`<= 60` linhas físicas) que invoca `runOfficialSeed(prisma)`.
- Criação da suíte de testes unitários `backend/tests/unit/seedAbstraction.spec.ts` (`<= 200` linhas físicas) para validar a integridade referencial dos catálogos declarativos, a ausência de conflitos de alocação na grade e a conformidade de fuso horário (`-03:00`).

### Fora do escopo (NÃO alterar)
- Qualquer arquivo em `frontend/**`.
- Alteração de modelos ou colunas em `backend/prisma/schema.prisma`.
- Adição dos 11 pontos físicos não-acadêmicos (`b1-sec` a `lasp`) ou alteração do formato atual de `mapPosition` no banco (reservado para a Onda 4 / Spec 009 conforme `docs/TECH_DEBT.md` item `#18`).
- Alteração de `Dockerfile`, `docker-compose.yml`, `nginx.conf` ou `backend/package.json`.

## 4. Política de Dados Reais (Zero Fake Data)
- Os catálogos declarativos e a suíte `seedAbstraction.spec.ts` devem conter e validar **exclusivamente** os dados reais do domínio UNIFIO atualmente presentes em `backend/prisma/seed.ts`:
  - **Usuários:** `coord.es@unifio.edu.br`, `carlos.mendes@unifio.edu.br`, `henrique.almeida@unifio.edu.br`, `aluno.es@unifio.edu.br`;
  - **Blocos e Salas:** Blocos `1`, `2`, `3` e `7`; Salas `102`, `104`, `208`, `210`, `305`, `705`, `709`, `711`, `712`, `713`, `725` e `730`;
  - **Curso e Turmas (9):** `Engenharia de Software` (`ES`) — `2º Termo A`, `2º Termo B`, `2º Termo C`, `4º Termo A`, `4º Termo B`, `4º Termo C`, `6º Termo A`, `6º Termo B` e `8º Termo`;
  - **Docentes (17):** `DOC-2001` (`Henrique Almeida Prado`) a `DOC-2017` (`Patrícia Dantas Rezende`);
  - **Disciplinas (22):** `ES-REQ`, `ES-PI2`, `ES-LPC`, `ES-RDP`, `ES-EMP`, `ES-DIR`, `ES-PDW`, `ES-PI4`, `ES-ABD`, `ES-FRS`, `ES-CAP`, `ES-VVS`, `ES-CCS`, `ES-GCE`, `ES-PI6`, `ES-SCD`, `ES-TG`, `ES-PI8`, `ES-SDC`, `ES-OPT`, `ES-FIL`, `ES-MET`.

## 5. Critérios de Aceitação (Verificáveis)

- **CA-01 — Limite Estrito de 200 Linhas Físicas em Todos os Módulos do Seed:**
  - **Dado** o arquivo `backend/prisma/seed.ts` (atualmente com 671 linhas físicas) e os novos arquivos em `backend/prisma/seed/*.ts` e `backend/tests/unit/seedAbstraction.spec.ts`
  - **Quando** a contagem de linhas físicas for auditada via PowerShell (`(Get-Content <arquivo>).Count`)
  - **Então** `backend/prisma/seed.ts` e cada arquivo em `backend/prisma/seed/*.ts` e `backend/tests/unit/seedAbstraction.spec.ts` devem possuir **`<= 200` linhas físicas**.

- **CA-02 — Abstração Declarativa por Chaves Naturais e Correção Documental das 9 Turmas:**
  - **Dado** os catálogos declarativos em `backend/prisma/seed/infrastructureCatalog.ts`, `academicCatalog.ts` e `schedulesCatalog.ts`
  - **Quando** as definições de salas, turmas, vínculos e grades horárias forem inspecionadas e validadas pela suíte `backend/tests/unit/seedAbstraction.spec.ts`
  - **Então** todas as relações devem ser declaradas por chaves naturais de domínio (`blockCode`, `floorLevel`, `environmentCode`, `courseCode`, `classGroupName`, `professorRegistration`, `subjectCode`, `userEmail`) sem depender de variáveis imperativas de IDs, o catálogo deve declarar exatamente as **9 turmas oficiais** (corrigindo a referência defasada de 8 turmas), e as datas de vigência da grade (`validFrom` e `validUntil`) devem preservar explicitamente o offset `-03:00` (`America/Sao_Paulo`).

- **CA-03 — Paridade Total de Persistência e Reset Determinístico (`runOfficialSeed`):**
  - **Dado** um banco PostgreSQL acessível e a função exportada `runOfficialSeed(prisma)` acionada por `npm run prisma:seed`
  - **Quando** o seed for executado
  - **Então** deve realizar o reset determinístico (`deleteMany` ordenado) e recriar exatamente: `4` usuários, `4` blocos, `7` andares, `12` ambientes, `1` curso (`ES`), `9` turmas, `17` docentes, `22` disciplinas, os horários das 9 páginas do PDF, `1` impedimento `BLOCKED` na sala `208`, `10` transferências operacionais (`ROOM_TRANSFER` da sala `208` para `210` referentes aos 10 slots semanais do `6º Termo A`) e `3` registros em `AuditHistory`.

- **CA-04 — Compatibilidade de Compilação (`dist/prisma/seed.js`) e Suíte Completa de Testes:**
  - **Dado** a configuração do `backend/tsconfig.json` e o estágio de runner do `Dockerfile` que executa `node dist/prisma/seed.js`
  - **Quando** forem executados `cd backend; npx tsc --noEmit`, `cd backend; npm run build`, `cd backend; npm run prisma:seed` e `cd backend; npm test`
  - **Então** todos os comandos devem finalizar com exit code `0`, o arquivo `backend/dist/prisma/seed.js` deve ser gerado corretamente e todas as suítes de testes (unitárias e de integração) devem passar sem regressões.
