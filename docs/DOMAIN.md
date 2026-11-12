# Modelo de Domínio (`DOMAIN.md`)

> **Escopo deste Documento:** Mapeamento completo das entidades de domínio do **UNIFIO Occupancy System**, seus atributos, invariantes, relacionamentos no banco de dados (`Prisma / PostgreSQL`), contratos de avaliação em tempo de execução (`OccupancyEngineService`) e *ViewModels* espaciais no frontend (`SpatialLandmarkInfo`, `StudentSmartGuideInfo`, `AgendaItemDTO`), incluindo as regras de negócio oficiais (`RN01` a `RN12` e diretrizes `D07` a `D11`).

---

## 1. Pilares Conceituais do Domínio (Diretrizes D08, D09 e RN12)

A modelagem do sistema baseia-se na **separação estrita entre três conceitos independentes** que jamais se sobrescrevem no banco de dados:

1. **Estado Físico do Ambiente (`EnvironmentPhysicalStatus`):**
   - Representa a disponibilidade física instantânea de uma sala ou laboratório (`FREE`, `OCCUPIED`, `BLOCKED`, `INACTIVE`, `UNUSABLE`).
   - **Regra de Ouro (`RN12`):** Este status **não existe como coluna na tabela `environments`**. Ele é 100% efêmero e calculado em tempo de execução pelo `OccupancyEngineService` para qualquer instante `T` (`timestamp` avaliado no fuso `America/Sao_Paulo`).
2. **Contexto da Ocupação Acadêmica (`Course` + `ClassGroup` + `Subject` + `Professor` → `Lesson` → `Schedule`):**
   - Representa o planejamento letivo oficial da faculdade: qual `ClassGroup` (Turma) cursa qual `Subject` (Disciplina) com qual `Professor` (Docente), em qual dia da semana (`dayOfWeek`) e faixa de horário (`startTime`–`endTime`), e em qual `Environment` planejado.
3. **Exceções Operacionais e Físicas (`OperationalChange` e `Impediment`):**
   - `OperationalChange`: Eventos temporários (`ROOM_TRANSFER` ou `CANCELLATION`) vinculados a um horário oficial (`Schedule`) com janela de vigência (`startsAt` a `endsAt`), preservando a grade original intacta (`RN02`, `RN03`, `RN04`).
   - `Impediment`: Restrições físicas ou de manutenção aplicadas diretamente a um `Environment` (`BLOCKED` ou `UNUSABLE`).

---

## 2. Diagrama Entidade-Relacionamento (ERD)

O diagrama abaixo reflete fielmente os **12 modelos** persistidos em `backend/prisma/schema.prisma`:

```mermaid
erDiagram
    User ||--o| Professor : "professorProfile (0..1)"
    User ||--o{ OperationalChange : "createdBy"
    User ||--o{ Impediment : "createdBy / releasedBy"
    User ||--o{ AuditHistory : "auditLogs"

    Block ||--|{ Floor : "floors (1..N)"
    Floor ||--|{ Environment : "environments (1..N)"

    Course ||--|{ ClassGroup : "classGroups (1..N)"
    ClassGroup ||--|{ Lesson : "lessons"
    Subject ||--|{ Lesson : "lessons"
    Professor ||--|{ Lesson : "lessons"

    Lesson ||--|{ Schedule : "schedules"
    Environment ||--o{ Schedule : "officialSchedules"

    Schedule ||--o{ OperationalChange : "changes"
    Environment ||--o{ OperationalChange : "transferredChanges (destino)"
    Environment ||--o{ Impediment : "impediments"

    User {
        uuid id PK
        string name
        string email UK
        string passwordHash
        Role role "STUDENT | PROFESSOR | ADMIN"
        boolean isActive
    }

    Block {
        uuid id PK
        string code UK "1º dígito (Ex: '1', '2', '3', '7')"
        string name
        string description
        boolean isActive
    }

    Floor {
        uuid id PK
        int level "2º dígito (0=Térreo, 1=1º Andar...)"
        string name
        uuid blockId FK
    }

    Environment {
        uuid id PK
        string code UK "3 dígitos D10/D11 (Ex: '208', '709')"
        string name
        EnvironmentType type "CLASSROOM | LABORATORY | AUDITORIUM | OTHER"
        int capacity
        boolean isActive "RN06 (Exclusão/Inativação lógica)"
        uuid floorId FK
        json mapPosition
    }

    Course {
        uuid id PK
        string code UK "Ex: 'ES'"
        string name UK "Ex: 'Engenharia de Software'"
        boolean isActive
    }

    ClassGroup {
        uuid id PK
        string name "Ex: '6º Termo A'"
        int semester "Ex: 2, 4, 6, 8"
        string shift "Ex: 'NOTURNO'"
        int year "Ex: 2026"
        boolean isActive
        uuid courseId FK
    }

    Professor {
        uuid id PK
        string name
        string email UK
        string registration UK "Ex: 'DOC-2015'"
        boolean isActive
        uuid userId FK
    }

    Subject {
        uuid id PK
        string code UK "Ex: 'ES-PI6'"
        string name
        boolean isActive
    }

    Lesson {
        uuid id PK
        uuid subjectId FK
        uuid professorId FK
        uuid classGroupId FK
        boolean isActive
    }

    Schedule {
        uuid id PK
        uuid lessonId FK
        uuid environmentId FK "Ambiente Oficial Planejado"
        int dayOfWeek "0 (Dom) a 6 (Sáb)"
        string startTime "HH:mm (Ex: '19:15')"
        string endTime "HH:mm (Ex: '20:55')"
        datetime validFrom
        datetime validUntil
        boolean isActive
    }

    OperationalChange {
        uuid id PK
        uuid scheduleId FK
        OperationalChangeType type "ROOM_TRANSFER | CANCELLATION"
        uuid destinationEnvironmentId FK "Nullable (Obrigatório se ROOM_TRANSFER)"
        string reason
        datetime startsAt "RN03"
        datetime endsAt "RN03"
        uuid createdByUserId FK
        boolean isActive
    }

    Impediment {
        uuid id PK
        uuid environmentId FK
        ImpedimentSeverity severity "BLOCKED | UNUSABLE"
        string reason
        datetime startsAt
        datetime endsAt "Nullable"
        datetime releasedAt "Nullable (Liberação antecipada)"
        uuid createdByUserId FK
        uuid releasedByUserId FK
    }

    AuditHistory {
        uuid id PK
        AuditOrigin origin "MANUAL_ADMIN | AUTOMATIC_ENGINE"
        string actionType
        string entityName
        string entityId
        string description
        json metadata
        uuid userId FK
        datetime occurredAt
    }
```

---

## 3. Dicionário Detalhado das Entidades e Relacionamentos no Código

### 3.1. Subdomínio de Infraestrutura Física (Regra dos 3 Dígitos — D10 / D11)

Na UNIFIO, toda sala ou laboratório segue a convenção numérica de **3 dígitos (`XYZ`)**, onde `X` = Bloco, `Y` = Andar e `Z` = Sala (ou sequência de 2 dígitos do andar/sala, ex: `712` = Bloco `7`, `1º` Andar, Sala `2`; `208` = Bloco `2`, Térreo `0`, Sala `8`). No banco de dados, as entidades são normalizadas em três tabelas:

1. **`Block` (Bloco — tabela `blocks`):**
   - **Papel:** Edifício físico do campus (ex: `Bloco 1 - Central 01`, `Bloco 2 - Central 02`, `Bloco 3 - Central 03`, `Bloco 7 - Central 07`).
   - **Relacionamentos:** Possui `1:N` com `Floor` (`floors`). No frontend, sua geometria visual é representada por `CampusBlockSvgConfig` em `frontend/src/constants/mapConfig.ts`.

2. **`Floor` (Andar — tabela `floors`):**
   - **Papel:** Pavimento dentro de um bloco (`level = 0` para Térreo, `1` para 1º Andar, `2` para 2º Andar, `3` para 3º Andar).
   - **Invariante de Domínio:** Restrição de unicidade composta `@@unique([blockId, level])` — um bloco não pode ter dois andares de mesmo nível.
   - **Relacionamentos:** Pertence a um `Block` (`blockId`) e possui `1:N` com `Environment` (`environments`).

3. **`Environment` (Sala / Laboratório / Auditório — tabela `environments`):**
   - **Papel:** Unidade física alocável do campus (ex: `Sala 208`, `Sala 210`, `Lab. Inf. 709`, `Sala Multiuso 305`).
   - **Classificação (`EnvironmentType`):**
     - `CLASSROOM`: Sala de aula teórica tradicional.
     - `LABORATORY`: Laboratório de informática ou didático.
     - `AUDITORIUM`: Anfiteatro / auditório.
     - `OTHER`: Demais ambientes de apoio.
   - **Invariantes:**
     - `code` único validado por regex `/^\d{3}$/` no `CrudController` e `CrudService`.
     - Exclusão física proibida: utiliza `isActive: boolean` (`RN06`). Quando `isActive = false`, o motor classifica a sala imediatamente como `INACTIVE` (Cinza) e bloqueia novas alocações.
   - **Relacionamentos:**
     - Pertence a um `Floor` (`floorId`).
     - `officialSchedules`: Lista de `Schedule[]` onde este ambiente é a sala planejada oficial (`@relation("OfficialEnvironment")`).
     - `transferredChanges`: Lista de `OperationalChange[]` onde este ambiente é a sala de destino de uma transferência (`@relation("DestinationEnvironment")`).
     - `impediments`: Lista de `Impediment[]` registrados contra a estrutura física desta sala.

---

### 3.2. Subdomínio Acadêmico e Curricular

1. **`Course` (Curso — tabela `courses`):**
   - **Papel:** Curso de graduação da instituição (atualmente populado com `code: 'ES'`, `name: 'Engenharia de Software'`).
   - **Relacionamentos:** Possui `1:N` com `ClassGroup` (`classGroups`).

2. **`ClassGroup` (Turma / Termo — tabela `class_groups`):**
   - **Papel:** Agrupamento semestral de alunos de um curso em determinado turno e ano letivo (ex: `2º Termo A`, `2º Termo B`, `2º Termo C`, `4º Termo A/B/C`, `6º Termo A/B`, `8º Termo`, todos com `shift: 'NOTURNO'` e `year: 2026`).
   - **Relacionamentos:** Pertence a um `Course` (`courseId`) e possui `1:N` com `Lesson` (`lessons`). No frontend, a turma ativa do estudante é armazenada em `AuthContext.studentClassGroup` e usada por `useMapSearchAndGuide` para alimentar o `MapStudentGuideCard`.

3. **`Subject` (Disciplina — tabela `subjects`):**
   - **Papel:** Componente curricular identificado por código único (ex: `ES-REQ` — *Engenharia de Requisitos*, `ES-PI6` — *[PR] Projeto Integrador VI*).
   - **Relacionamentos:** Possui `1:N` com `Lesson` (`lessons`).

4. **`Professor` (Docente — tabela `professors`):**
   - **Papel:** Professor responsável por ministrar disciplinas, com matrícula institucional (`registration`, ex: `DOC-2015`) e e-mail opcional.
   - **Relacionamentos:** Possui vínculo opcional `1:1` com `User` (`userId`) para login no sistema e `1:N` com `Lesson` (`lessons`).

5. **`Lesson` (Vínculo de Aula — tabela `lessons`):**
   - **Papel:** Entidade associativa ternária que formaliza **"Qual Professor leciona qual Disciplina para qual Turma"**.
   - **Invariante de Domínio:** `@@unique([subjectId, professorId, classGroupId])` — impede duplicidade do mesmo vínculo pedagógico.
   - **Relacionamentos:** Une `Subject` + `Professor` + `ClassGroup` e possui `1:N` com `Schedule` (`schedules`), pois uma mesma disciplina/turma pode ter múltiplos horários na semana (ex: 1º e 2º horários da noite ou em dias distintos).

---

### 3.3. Subdomínio de Horários, Alterações Operacionais e Impedimentos

1. **`Schedule` (Horário / Grade Oficial — tabela `schedules`):**
   - **Papel:** Alocação espaço-temporal oficial de uma `Lesson` em um `Environment` planejado (`RN01`).
   - **Atributos Temporais:**
     - `dayOfWeek`: Inteiro de `0` (Domingo) a `6` (Sábado). Na grade padrão da UNIFIO, varia de `1` (Segunda) a `5` (Sexta).
     - `startTime` e `endTime`: Strings no formato `HH:mm` (ex: `'19:15'` às `'20:55'` para o 1º horário noturno; `'21:10'` às `'22:50'` para o 2º horário noturno).
     - `validFrom` e `validUntil`: Janela de vigência semestral/anual do horário.
   - **Invariantes (`RN02`, `RN09`, `RN10`):**
     - Nunca é sobrescrito quando ocorre uma mudança pontual de sala (`RN02`).
     - Não pode sofrer `DELETE` físico; utiliza `isActive = false` (`deactivateSchedule`).
     - Ao ser criado, passa por `validateEnvironmentAvailabilityForAllocation` para impedir duas aulas simultâneas na mesma sala (`RN10`).

2. **`OperationalChange` (Alteração Operacional — tabela `operational_changes`):**
   - **Papel:** Exceção operacional temporária aplicada sobre um `Schedule` (`scheduleId`), prevalecendo sobre a programação oficial enquanto `startsAt <= timestamp <= endsAt` e `isActive = true` (`RN03`, `RN04`).
   - **Tipos (`OperationalChangeType`):**
     - `ROOM_TRANSFER`: Transfere a aula da sala planejada (`schedule.environmentId`) para uma sala de destino (`destinationEnvironmentId`). Libera a sala de origem (se não houver `Impediment`) e ocupa a sala de destino (`OCCUPIED`).
     - `CANCELLATION`: Cancela a aula no período (`destinationEnvironmentId = null`), liberando o estado físico da sala planejada para `FREE` (Verde), mas preservando o alerta contextual de cancelamento (`RN11`).
   - **Relacionamentos:** Pertence a um `Schedule` (`scheduleId`), aponta opcionalmente para um `Environment` de destino (`destinationEnvironmentId`) e registra o administrador autor (`createdByUserId`).

3. **`Impediment` (Impedimento Físico — tabela `impediments`):**
   - **Papel:** Registro de indisponibilidade física ou técnica de um `Environment` (ex: `"Manutenção no projetor"`, `"Problema elétrico"`).
   - **Severidades (`ImpedimentSeverity`):**
     - `BLOCKED` (Amarelo `#eab308` — `RN05`): Indisponibilidade temporária (ex: manutenção de equipamento). Impede alocações no período.
     - `UNUSABLE` (Vermelho `#ef4444` — `RN07`): Interdição física grave. Tem precedência sobre `BLOCKED` e sobre qualquer aula.
   - **Ciclo de Vida:** Está ativo no instante `T` se `startsAt <= T`, `(endsAt === null || endsAt >= T)` e `(releasedAt === null || releasedAt > T)`. Quando encerrado pela coordenação (`PATCH /api/v1/impediments/:id/release`), preenche `releasedAt` e `releasedByUserId` e, opcionalmente, revoga (`isActive = false`) as transferências associadas àquela sala.

---

### 3.4. Subdomínio de Governança, Autenticação e Auditoria

1. **`User` (Usuário — tabela `users`):**
   - **Perfis (`Role`):**
     - `STUDENT`: Consulta pública/personalizada do mapa, agenda e seleção de turma no Guia Inteligente.
     - `PROFESSOR`: Consulta de mapa e agenda docente (vinculado a `Professor` via `professorProfile`).
     - `ADMIN`: Permissão exclusiva (`requireAdmin` — `RN08`) para registrar `OperationalChange`, aplicar/liberar `Impediment`, executar CRUDs estruturais/acadêmicos e auditar o histórico.
2. **`AuditHistory` (Histórico Auditável — tabela `audit_history`):**
   - **Papel:** Trilha de auditoria *append-only* (`RN09`, `US51`) que registra tanto intervenções humanas (`origin: MANUAL_ADMIN`, com `userId`) quanto eventos disparados pelo agendador temporal (`origin: AUTOMATIC_ENGINE`, `userId: null`, gerados por `shiftScheduler.ts` às `19:15`, `20:55`, `21:10` e `22:50`).

---

## 4. Motor de Ocupação, Status Derivado e Contratos de Runtime

### 4.1. Árvore de Precedência do Status de Ocupação (`OccupancyEngineService`)

No código (`backend/src/services/OccupancyEngineService.ts` e `backend/src/types/occupancy.types.ts`), o resultado da avaliação de cada `Environment` em um `timestamp` (convertido para `America/Sao_Paulo` via `extractSaoPauloParts`) produz o contrato **`EvaluatedEnvironmentDTO`**, cuja propriedade `status` (`EnvironmentPhysicalStatus`) obedece à seguinte **árvore estrita de 6 níveis de precedência**:

```mermaid
flowchart TD
    Start(["Avaliar Ambiente (env, timestamp em America/Sao_Paulo)"]) --> L1{"Nível 1: !env.isActive?"}
    L1 -- Sim --> S_INACTIVE["status = INACTIVE<br/>Cor: GRAY (#6b7280) • Precedência 1 (RN06)"]
    L1 -- Não --> L2{"Nível 2: Possui Impediment ativo<br/>com severity == UNUSABLE?"}
    L2 -- Sim --> S_UNUSABLE["status = UNUSABLE<br/>Cor: RED (#ef4444) • Precedência 2 (RN07)<br/>Anexa activeImpediment + activeChange de saída"]
    L2 -- Não --> L3{"Nível 3: Possui Impediment ativo<br/>com severity == BLOCKED?"}
    L3 -- Sim --> S_BLOCKED["status = BLOCKED<br/>Cor: YELLOW (#eab308) • Precedência 3 (RN05)<br/>Anexa activeImpediment + activeChange de saída"]
    L3 -- Não --> L4{"Nível 4: Recebe ROOM_TRANSFER ativa<br/>(transferredChanges) neste dia/horário?"}
    L4 -- Sim --> S_OCC_TRANS["status = OCCUPIED<br/>Cor: BLUE (#3b82f6) • Precedência 4 (RN04)<br/>currentOccupation (isTransferred=true) + activeChange (INCOMING_TRANSFER)"]
    L4 -- Não --> L5{"Nível 5: Possui Schedule oficial ativa<br/>neste dia/horário SEM OperationalChange ativa?"}
    L5 -- Sim --> S_OCC_OFF["status = OCCUPIED<br/>Cor: BLUE (#3b82f6) • Precedência 5<br/>currentOccupation (isTransferred=false) + activeChange = null"]
    L5 -- Não --> S_FREE["status = FREE<br/>Cor: GREEN (#22c55e) • Precedência 6 (RN11)<br/>currentOccupation = null (mantém activeChange se houve saída/cancelamento)"]
```

### 4.2. Matriz de Estados Físicos (`EnvironmentPhysicalStatus`)

| Nível | Status (`status`) | Rótulo (`statusLabel`) | Cor Visual (`visualColor` / `hexColor`) | Regra de Domínio | Contexto Anexado no DTO (`EvaluatedEnvironmentDTO`) |
| :---: | :--- | :--- | :--- | :---: | :--- |
| **1** | `INACTIVE` | `Inativo` | `GRAY` (`#6b7280`) | `RN06` | `currentOccupation: null`, `activeChange: null`, `activeImpediment: null`, `nextScheduledOccupation: null` |
| **2** | `UNUSABLE` | `Inutilizável` | `RED` (`#ef4444`) | `RN07` | `activeImpediment` (`UNUSABLE`), `activeChange` (`OUTGOING_TRANSFER` ou `CANCELLATION` se houver) |
| **3** | `BLOCKED` | `Impedido` | `YELLOW` (`#eab308`) | `RN05` | `activeImpediment` (`BLOCKED`), `activeChange` (`OUTGOING_TRANSFER` se aula foi realocada), `nextScheduledOccupation` |
| **4** | `OCCUPIED` | `Ocupado` | `BLUE` (`#3b82f6`) | `RN04` | `currentOccupation` (`isTransferred: true`, apontando `originEnvironmentCode`), `activeChange` (`INCOMING_TRANSFER`) |
| **5** | `OCCUPIED` | `Ocupado` | `BLUE` (`#3b82f6`) | `RN01` | `currentOccupation` (`isTransferred: false`, aula da grade oficial), `activeChange: null` |
| **6** | `FREE` | `Livre` | `GREEN` (`#22c55e`) | `RN11` | `currentOccupation: null`, `activeChange` (preenchido caso a sala esteja livre por `CANCELLATION` ou `OUTGOING_TRANSFER` sem bloqueio físico) |

### 4.3. Contratos e *ViewModels* Derivados no Frontend

Além dos 12 modelos persistidos no Prisma e do `EvaluatedEnvironmentDTO` retornado pelo motor, o frontend transforma essas entidades em três contratos de visualização principais:

1. **`SpatialLandmarkInfo` (`frontend/src/constants/spatial/spatialTypes.ts` / `buildSpatialNodes.ts`):**
   - Une `RawSpatialRoomDef` (geometria SVG `[bx, by, deg]`, `[lx, ly]`, `targetX`, `targetY`, `routeWaypoints`) com `EvaluatedEnvironmentDTO` (`evaluatedEnv`), expondo campos prontos para renderização nas bolinhas (`MapRoomNode`), no tooltip (`MapHoverTooltip`) e no card lateral (`MapRoomDetailsCard`).
2. **`StudentSmartGuideInfo` (`frontend/src/components/map/useMapSearchAndGuide.ts`):**
   - Representa o estado contextual da turma selecionada pelo estudante (`mode: 'HAPPENING_NOW' | 'UPCOMING_TODAY'`), vinculando o `EvaluatedEnvironmentDTO` efetivo com `subjectName`, `professorName`, `startTime`, `endTime`, `isTransferred` e `originRoomCode`.
3. **`AgendaItemDTO` & `AgendaAlertBanner` (`frontend/src/types/api.ts` + `backend/src/services/ScheduleService.ts`):**
   - Projetam cada `Schedule` para a visão de grade semanal (`AgendaPage.tsx`), diferenciando explicitamente `plannedEnvironment` (sala original da grade) de `effectiveEnvironment` (sala efetiva após `ROOM_TRANSFER`) com `operationalStatus: 'NORMAL' | 'TRANSFERRED' | 'CANCELLED'`.
