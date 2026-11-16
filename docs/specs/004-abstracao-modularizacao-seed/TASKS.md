# TASKS 004 — Abstração Declarativa e Modularização do `backend/prisma/seed.ts`

- **Spec:** [SPEC.md](./SPEC.md)
- **Plano:** [PLAN.md](./PLAN.md)
- **Status Global:** AGUARDANDO APROVAÇÃO

---

## Fila de Execução (Loop Engineering)

### [ ] T01 — [BACKEND] Criar Contratos Tipados e Catálogo Declarativo de Infraestrutura (`types.ts` e `infrastructureCatalog.ts`)
- **Depende de:** Aprovação do usuário no Portão de Aprovação
- **CAs atendidos:** CA-01, CA-02
- **Arquivos permitidos:**
  - `backend/prisma/seed/types.ts`
  - `backend/prisma/seed/infrastructureCatalog.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/src/**`, `backend/prisma/schema.prisma`
- **O que fazer:**
  1. Criar `backend/prisma/seed/types.ts` (`<= 200` linhas físicas) definindo as interfaces e tipos estritos para o seed declarativo: `SeedTimeSlot` (`'19:15-20:55' | '21:10-22:50'`), `SeedUserDefinition`, `SeedBlockDefinition`, `SeedFloorDefinition` (referenciando `blockCode`), `SeedEnvironmentDefinition` (referenciando `blockCode` e `floorLevel`), `SeedCourseDefinition`, `SeedClassGroupDefinition` (referenciando `courseCode`), `SeedProfessorDefinition` (referenciando `userEmail?`), `SeedSubjectDefinition`, `SeedScheduleAllocationEntry`, `SeedClassGroupSchedulePage`, `SeedOperationalTransferScenario` e `SeedExecutionSummary`.
  2. Criar `backend/prisma/seed/infrastructureCatalog.ts` (`<= 200` linhas físicas) exportando `SEED_DEFAULT_PASSWORD` (`'Unifio@2026'`), `SEED_USERS` (os 4 usuários oficiais de `seed.ts:33-71`), `SEED_BLOCKS` (os 4 blocos `1`, `2`, `3`, `7` de `seed.ts:74-108`), `SEED_FLOORS` (os 7 andares de `seed.ts:111-131`) e `SEED_ENVIRONMENTS` (as 12 salas `102`, `104`, `208`, `210`, `305`, `705`, `709`, `711`, `712`, `713`, `725`, `730` de `seed.ts:134-276` com seus `mapPosition` idênticos).
- **Checker (Validação):** `cd backend; npx tsc --noEmit`
- **Mensagem de Commit sugerida:** `refactor(backend): extrai tipos e catalogo declarativo de infraestrutura do seed`

---

### [ ] T02 — [BACKEND] Criar Catálogos Declarativos Acadêmico e de Grades Horárias (`academicCatalog.ts` e `schedulesCatalog.ts`)
- **Depende de:** T01
- **CAs atendidos:** CA-01, CA-02
- **Arquivos permitidos:**
  - `backend/prisma/seed/academicCatalog.ts`
  - `backend/prisma/seed/schedulesCatalog.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/src/**`, `backend/prisma/schema.prisma`
- **O que fazer:**
  1. Criar `backend/prisma/seed/academicCatalog.ts` (`<= 200` linhas físicas) exportando `SEED_COURSES` (`ES - Engenharia de Software`), `SEED_CLASS_GROUPS` (as **9 turmas oficiais** de `seed.ts:287-313`: `2º Termo A`, `2º Termo B`, `2º Termo C`, `4º Termo A`, `4º Termo B`, `4º Termo C`, `6º Termo A`, `6º Termo B`, `8º Termo`, corrigindo a documentação para 9 turmas), `SEED_PROFESSORS` (os 17 docentes `DOC-2001` a `DOC-2017` de `seed.ts:316-376`, preservando o vínculo `userEmail` de `DOC-2001` e `DOC-2015`) e `SEED_SUBJECTS` (as 22 disciplinas de `seed.ts:379-444`).
  2. Criar `backend/prisma/seed/schedulesCatalog.ts` (`<= 200` linhas físicas) exportando:
     - `SEED_VALID_FROM = '2026-01-01T00:00:00.000-03:00'` e `SEED_VALID_UNTIL = '2026-12-31T23:59:59.999-03:00'`;
     - `SEED_SCHEDULE_PAGES`: as 9 páginas do PDF de Engenharia de Software (`seed.ts:498-593`), totalizando 59 alocações de aula e 90 slots de `Schedule` (10 slots semanais por turma) referenciados exclusivamente por chaves naturais (`classGroupName`, `defaultEnvironmentCode`, `dayOfWeek`, `subjectCode`, `professorRegistration`, `slots`);
     - `SEED_ACTIVE_OPERATIONAL_SCENARIO`: configuração declarativa do cenário ativo da Sala `208` (`6º Termo A`) bloqueada (`BLOCKED`, `'Manutenção no projetor'`) e transferida para a Sala `210` (`seed.ts:595-656`).
- **Checker (Validação):** `cd backend; npx tsc --noEmit`
- **Mensagem de Commit sugerida:** `refactor(backend): extrai catalogos declarativos academico e de grades do seed`

---

### [ ] T03 — [BACKEND] Implementar Motor Abstrato `seedRunner.ts`, Barrel `index.ts` e Simplificar `backend/prisma/seed.ts`
- **Depende de:** T02
- **CAs atendidos:** CA-01, CA-03, CA-04
- **Arquivos permitidos:**
  - `backend/prisma/seed/seedRunner.ts`
  - `backend/prisma/seed/index.ts`
  - `backend/prisma/seed.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/src/**`, `backend/prisma/schema.prisma`
- **O que fazer:**
  1. Criar `backend/prisma/seed/seedRunner.ts` (`<= 200` linhas físicas) contendo:
     - `cleanupSeedDatabase(prisma)`: executa os 13 `deleteMany()` na mesma ordem de `seed.ts:16-28`;
     - `runOfficialSeed(prisma)`: popula usuários, blocos, andares, salas, cursos, turmas, docentes e disciplinas mantendo mapas `Map<string, string>` por chave natural (com helper de resolução segura que lança erro caso uma chave referenciada não exista), executa o `upsert` de `Lesson` e `create` de `Schedule` para cada página de `SEED_SCHEDULE_PAGES`, aplica `SEED_ACTIVE_OPERATIONAL_SCENARIO` (impedimento `208`, 10 transferências para `210` e 3 logs de `AuditHistory`) e retorna `SeedExecutionSummary`.
  2. Criar `backend/prisma/seed/index.ts` (`<= 200` linhas físicas) reexportando os tipos, catálogos e `runOfficialSeed`.
  3. Substituir o corpo procedural de `backend/prisma/seed.ts` (`671 -> <= 60` linhas físicas) para delegar a `runOfficialSeed(prisma)`, preservando as mensagens de console e desconexão do `PrismaClient`.
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npm run build; npm run prisma:seed`
- **Mensagem de Commit sugerida:** `refactor(backend): implementa seedRunner abstrato e reduz seed.ts para entrypoint enxuto`

---

### [ ] T04 — [BACKEND] Criar Suíte de Testes `seedAbstraction.spec.ts` e Auditar Contagem de Linhas e Regressão
- **Depende de:** T03
- **CAs atendidos:** CA-01, CA-02, CA-03, CA-04
- **Arquivos permitidos:**
  - `backend/tests/unit/seedAbstraction.spec.ts`
- **Arquivos proibidos:** `frontend/**`, `backend/src/**`
- **O que fazer:**
  1. Criar `backend/tests/unit/seedAbstraction.spec.ts` (`<= 200` linhas físicas) validando:
     - Contagens exatas dos catálogos (`4` usuários, `4` blocos, `7` andares, `12` salas, `1` curso, `9` turmas oficiais, `17` docentes, `22` disciplinas, `9` páginas de horário com `59` alocações e `90` slots totais);
     - Unicidade de todas as chaves naturais (`email`, `block.code`, `environment.code`, `professor.registration`, `subject.code`, `classGroup.name`);
     - Integridade referencial cruzada (todo `blockCode`, `floorLevel`, `environmentCode`, `subjectCode`, `professorRegistration`, `classGroupName` e `userEmail` referenciado nos catálogos existe no respectivo catálogo base);
     - Inexistência de choque de horário na própria grade oficial (nenhuma sala ou docente alocado em duas turmas no mesmo `dayOfWeek` e `slot`);
     - Presença explícita do offset `-03:00` (`America/Sao_Paulo`) em `SEED_VALID_FROM` e `SEED_VALID_UNTIL`.
  2. Executar a bateria completa de verificação (`npx tsc --noEmit`, `npm run build`, `npm run prisma:seed`, `npm test` e auditoria PowerShell de `<= 200` linhas físicas em todos os arquivos do seed).
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npm run build; npm run prisma:seed; npm test`
- **Mensagem de Commit sugerida:** `test(backend): adiciona suite unitaria de integridade para a abstracao do seed`
