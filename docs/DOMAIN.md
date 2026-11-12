# Modelo de Domínio (`DOMAIN.md`)

> **Escopo deste Documento:** Mapeamento integral das entidades de domínio do **UNIFIO Occupancy System**, suas invariantes, estrutura relacional no banco de dados (`Prisma / PostgreSQL`), contratos em tempo de execução no motor de ocupação (`OccupancyEngineService`) e projeções para o frontend (`SpatialLandmarkInfo`, `StudentSmartGuideInfo`, `AgendaItemDTO`), integrando as regras de negócio oficiais (`RN01` a `RN12` e diretrizes `D07` a `D11`).

---

## 1. Pilares Arquiteturais do Domínio (Diretrizes D08, D09 e RN12)

O domínio foi concebido com base na **separação estrita entre três eixos conceituais independentes**, garantindo que exceções operacionais temporárias nunca sobrescrevam o planejamento acadêmico perene:

1. **Estado Físico Instantâneo do Ambiente (`EnvironmentPhysicalStatus`):**
   - Reflete a disponibilidade física de um espaço em determinado instante temporal (`FREE`, `OCCUPIED`, `BLOCKED`, `INACTIVE`, `UNUSABLE`).
   - **Regra de Ouro (`RN12`):** Este status **não é persistido como coluna na tabela `environments`**. Trata-se de um valor efêmero derivado em memória pelo `OccupancyEngineService` para qualquer `timestamp` avaliado no fuso horário `America/Sao_Paulo`.

2. **Planejamento Acadêmico e Curricular Oficial:**
   - Formalizado pela cadeia: `Course` → `ClassGroup` (Turma) + `Subject` (Disciplina) + `Professor` (Docente) → `Lesson` (Vínculo de Ensino) → `Schedule` (Grade Oficial).
   - Define a programação regular: qual turma cursa qual disciplina com qual docente, em qual dia da semana e faixa horária, e em qual sala previamente planejada.

3. **Exceções Operacionais e Impedimentos Físicos:**
   - `OperationalChange`: Trata de eventos transitórios (`ROOM_TRANSFER` ou `CANCELLATION`) vinculados a uma alocação da grade (`Schedule`), possuindo janela temporal delimitada (`startsAt` até `endsAt`), mantendo a grade original inalterada (`RN02`, `RN03`, `RN04`).
   - `Impediment`: Trata de bloqueios físicos, manutenção ou interdições aplicadas diretamente à estrutura física de um `Environment` (`BLOCKED` ou `UNUSABLE`).

---

## 2. Diagrama Entidade-Relacionamento (ERD)

O diagrama abaixo reflete os **12 modelos persistidos** em `backend/prisma/schema.prisma` e seus relacionamentos:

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
        string code UK "1º dígito do campus (Ex: '1', '2', '3', '7')"
        string name
        string description
        boolean isActive
    }

    Floor {
        uuid id PK
        int level "2º dígito (0=Térreo, 1=1º Andar, 2=2º Andar...)"
        string name
        uuid blockId FK
    }

    Environment {
        uuid id PK
        string code UK "Código de 3 dígitos (Ex: '208', '709')"
        string name
        EnvironmentType type "CLASSROOM | LABORATORY | AUDITORIUM | OTHER"
        int capacity
        boolean isActive "RN06 (Inativação Lógica)"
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
        uuid userId FK "Opcional (1:1 com User)"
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
        uuid environmentId FK "Ambiente Planejado Oficial"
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
        uuid destinationEnvironmentId FK "Nullable (Obrigatório em ROOM_TRANSFER)"
        string reason
        datetime startsAt
        datetime endsAt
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
        datetime releasedAt "Nullable (Liberação Antecipada)"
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
        uuid userId FK "Nullable (null se AUTOMATIC_ENGINE)"
        datetime occurredAt
    }
```

---

## 3. Dicionário Detalhado das Entidades e Relacionamentos no Código

### 3.1. Subdomínio de Infraestrutura Física (Convenção dos 3 Dígitos — D10 / D11)

No campus da UNIFIO, salas e laboratórios seguem o padrão numérico de **3 dígitos (`XYZ`)**, no qual `X` representa o Bloco, `Y` representa o Andar (ou dezena do andar) e `Z` representa a sala (ex: `208` = Bloco 2, Térreo 0, Sala 8; `712` = Bloco 7, 1º Andar, Sala 2). A modelagem no banco divide essa estrutura em três entidades relacionais:

1. **`Block` (Bloco — tabela `blocks`):**
   - **Papel:** Edifício físico do campus (`Bloco 1 - Central 01`, `Bloco 2 - Central 02`, `Bloco 3 - Central 03`, `Bloco 7 - Central 07`).
   - **Relacionamentos:** Possui relação `1:N` com `Floor` (`floors`). No frontend, sua geometria vetorial SVG é configurada em `CAMPUS_BLOCKS_CONFIG` (`mapConfig.ts`).

2. **`Floor` (Andar — tabela `floors`):**
   - **Papel:** Pavimento do edifício (`level = 0` para Térreo, `1` para 1º Andar, etc.).
   - **Invariante:** Restrição de unicidade composta `@@unique([blockId, level])`, impedindo duplicidade de pavimentos em um mesmo bloco.
   - **Relacionamentos:** Pertence a um `Block` (`blockId`) e possui relação `1:N` com `Environment` (`environments`).

3. **`Environment` (Sala / Laboratório / Auditório — tabela `environments`):**
   - **Papel:** Espaço físico alocável do campus (ex: `Sala 208`, `Sala 210`, `Lab. Inf. 709`, `Auditório 305`).
   - **Tipos (`EnvironmentType`):** `CLASSROOM` (Sala de aula teórica), `LABORATORY` (Laboratório de informática ou prático), `AUDITORIUM` (Anfiteatro), `OTHER` (Apoio).
   - **Invariantes:**
     - `code` único validado por expressão regular `/^\d{3}$/` no backend;
     - Exclusão física proibida (`isActive: boolean` — `RN06`). Se `isActive = false`, o motor classifica o espaço como `INACTIVE` (Cinza).
   - **Relacionamentos:**
     - Pertence a um `Floor` (`floorId`);
     - `officialSchedules`: Lista de alocações na grade regular onde a sala é a sede planejada;
     - `transferredChanges`: Lista de transferências operacionais nas quais a sala atua como destino receptor;
     - `impediments`: Lista de manutenções ou interdições físicas registradas contra o ambiente.

---

### 3.2. Subdomínio Acadêmico e Curricular

1. **`Course` (Curso — tabela `courses`):**
   - **Papel:** Graduação institucional (ex: `code: 'ES'`, `name: 'Engenharia de Software'`).
   - **Relacionamentos:** Possui relação `1:N` com `ClassGroup` (`classGroups`).

2. **`ClassGroup` (Turma / Termo — tabela `class_groups`):**
   - **Papel:** Grupo de alunos em um ano letivo e turno (ex: `6º Termo A`, `shift: 'NOTURNO'`, `year: 2026`).
   - **Relacionamentos:** Pertence a um `Course` (`courseId`) e possui relação `1:N` com `Lesson` (`lessons`). A turma ativa do aluno é selecionada no frontend em `AuthContext.studentClassGroup` para orientar o Guia do Estudante.

3. **`Subject` (Disciplina — tabela `subjects`):**
   - **Papel:** Componente curricular com código identificador único (ex: `ES-REQ` — *Requisitos de Software*, `ES-PI6` — *Projeto Integrador VI*).
   - **Relacionamentos:** Possui relação `1:N` com `Lesson` (`lessons`).

4. **`Professor` (Docente — tabela `professors`):**
   - **Papel:** Professor que ministra disciplinas, identificado por matrícula (`registration`, ex: `DOC-2015`).
   - **Relacionamentos:** Vínculo opcional `1:1` com `User` (`userId`) e relação `1:N` com `Lesson` (`lessons`).

5. **`Lesson` (Vínculo de Aula — tabela `lessons`):**
   - **Papel:** Entidade associativa ternária que define: **"Qual Professor leciona qual Disciplina para qual Turma"**.
   - **Invariante:** Restrição `@@unique([subjectId, professorId, classGroupId])` para evitar duplicidade de contratos pedagógicos.
   - **Relacionamentos:** Conecta `Subject` + `Professor` + `ClassGroup` e possui relação `1:N` com `Schedule` (`schedules`).

---

### 3.3. Subdomínio de Horários, Alterações Operacionais e Impedimentos

1. **`Schedule` (Horário / Grade Oficial — tabela `schedules`):**
   - **Papel:** Alocação de uma aula (`Lesson`) em um espaço físico (`Environment`) em determinado dia da semana e faixa horária (`RN01`).
   - **Atributos:** `dayOfWeek` (0 a 6), `startTime` e `endTime` (`HH:mm`), período de vigência (`validFrom` a `validUntil`).
   - **Invariantes:** Nunca é alterado ou sobrescrito em caso de transferências pontuais de sala (`RN02`), preservando a grade original para auditoria e histórico.

2. **`OperationalChange` (Alteração Operacional — tabela `operational_changes`):**
   - **Papel:** Exceção temporária sobre um horário da grade (`scheduleId`), ativa dentro da janela `startsAt <= timestamp <= endsAt` (`RN03`, `RN04`).
   - **Tipos (`OperationalChangeType`):**
     - `ROOM_TRANSFER`: Realoca a aula da sala original para uma sala de destino (`destinationEnvironmentId`). Libera a sala de origem (caso não possua impedimento físico) e ocupa a sala de destino.
     - `CANCELLATION`: Cancela a aula no período (`destinationEnvironmentId = null`), liberando a sala de origem para o status `FREE`, mas exibindo aviso contextual de cancelamento (`RN11`).

3. **`Impediment` (Impedimento Físico — tabela `impediments`):**
   - **Papel:** Registro de bloqueio técnico ou estrutural sobre um `Environment` (ex: `"Falha no ar-condicionado"`, `"Manutenção elétrica"`).
   - **Severidades (`ImpedimentSeverity`):**
     - `BLOCKED` (Amarelo — `RN05`): Bloqueio temporário que impede novas alocações ou aulas no período;
     - `UNUSABLE` (Vermelho — `RN07`): Interdição grave, com precedência superior a qualquer horário da grade.
   - **Encerramento:** A coordenação encerra um impedimento via preenchimento de `releasedAt` e `releasedByUserId`, podendo opcionalmente revogar as transferências atreladas ao evento.

---

### 3.4. Subdomínio de Governança e Auditoria

1. **`User` (Usuário — tabela `users`):**
   - **Papéis (`Role`):** `STUDENT` (consulta geral do mapa e agenda da sua turma), `PROFESSOR` (consulta com foco na agenda docente) e `ADMIN` (gestão de salas, transferências, impedimentos e CRUDs).
2. **`AuditHistory` (Histórico Auditável — tabela `audit_history`):**
   - **Papel:** Trilha de auditoria cronológica e imutável (`append-only`, `RN09`), registrando alterações manuais da administração (`origin: MANUAL_ADMIN`) e eventos automáticos de virada de horário noturno disparados pelo scheduler (`origin: AUTOMATIC_ENGINE`).

---

## 4. Motor de Ocupação e Árvore de Precedência de 6 Níveis

No backend (`backend/src/services/OccupancyEngineService.ts`), o cálculo do estado físico de cada ambiente para um determinado instante `timestamp` no fuso `America/Sao_Paulo` gera o contrato **`EvaluatedEnvironmentDTO`**, seguindo rigorosamente a **árvore de 6 níveis de precedência**:

```mermaid
flowchart TD
    Start(["Avaliar Ambiente (env, timestamp em America/Sao_Paulo)"]) --> L1{"Nível 1: !env.isActive?"}
    L1 -- Sim --> S_INACTIVE["status = INACTIVE<br/>Cor: Cinza (#6b7280) • Precedência 1 (RN06)"]
    L1 -- Não --> L2{"Nível 2: Possui Impediment ativo<br/>com severity == UNUSABLE?"}
    L2 -- Sim --> S_UNUSABLE["status = UNUSABLE<br/>Cor: Vermelho (#ef4444) • Precedência 2 (RN07)<br/>Anexa activeImpediment e transferências de saída"]
    L2 -- Não --> L3{"Nível 3: Possui Impediment ativo<br/>com severity == BLOCKED?"}
    L3 -- Sim --> S_BLOCKED["status = BLOCKED<br/>Cor: Amarelo (#eab308) • Precedência 3 (RN05)<br/>Anexa activeImpediment"]
    L3 -- Não --> L4{"Nível 4: Recebe ROOM_TRANSFER ativa<br/>(transferredChanges) no dia/horário?"}
    L4 -- Sim --> S_OCC_TRANS["status = OCCUPIED<br/>Cor: Azul (#3b82f6) • Precedência 4 (RN04)<br/>currentOccupation (isTransferred=true)"]
    L4 -- Não --> L5{"Nível 5: Possui Schedule oficial ativa<br/>neste dia/horário SEM OperationalChange ativa?"}
    L5 -- Sim --> S_OCC_OFF["status = OCCUPIED<br/>Cor: Azul (#3b82f6) • Precedência 5 (RN01)<br/>currentOccupation (isTransferred=false)"]
    L5 -- Não --> S_FREE["status = FREE<br/>Cor: Verde (#22c55e) • Precedência 6 (RN11)<br/>Ambiente disponível"]
```

### 4.1. Matriz de Estados e Apresentação

| Nível | Status Físico | Rótulo | Cor no Mapa | Regra de Negócio | Conteúdo Anexado no DTO (`EvaluatedEnvironmentDTO`) |
| :---: | :--- | :--- | :---: | :--- | :--- |
| **1** | `INACTIVE` | Inativo | Cinza (`#6b7280`) | `RN06` | `currentOccupation: null`, `activeImpediment: null`, `activeChange: null` |
| **2** | `UNUSABLE` | Inutilizável | Vermelho (`#ef4444`) | `RN07` | `activeImpediment` (`UNUSABLE`), transferências ativas de saída vinculadas |
| **3** | `BLOCKED` | Impedido | Amarelo (`#eab308`) | `RN05` | `activeImpediment` (`BLOCKED`), transferências ativas de saída vinculadas |
| **4** | `OCCUPIED` | Ocupado | Azul (`#3b82f6`) | `RN04` | `currentOccupation` (`isTransferred: true`, apontando sala de origem), `activeChange` (`INCOMING_TRANSFER`) |
| **5** | `OCCUPIED` | Ocupado | Azul (`#3b82f6`) | `RN01` | `currentOccupation` (`isTransferred: false`, aula regular), `activeChange: null` |
| **6** | `FREE` | Livre | Verde (`#22c55e`) | `RN11` | `currentOccupation: null`, `activeChange` (preenchido caso liberada por transferência ou cancelamento) |

---

## 5. Projeções e ViewModels no Frontend

No frontend, esses dados do domínio são adaptados em três modelos de apresentação principais:

1. **`SpatialLandmarkInfo` (`spatialTypes.ts` + `buildSpatialNodes.ts`):**
   - Combina a geometria do nó SVG (`originX`, `originY`, `rotationDeg`, `localX`, `localY`, waypoints de rota) com o DTO `EvaluatedEnvironmentDTO`, expondo propriedades prontas para o nó vetorial (`MapRoomNode`) e para o card de detalhes (`MapRoomDetailsCard`).
2. **`StudentSmartGuideInfo` (`useMapSearchAndGuide.ts`):**
   - Projeta a situação da turma do estudante logado (`HAPPENING_NOW` ou `UPCOMING_TODAY`), facilitando a localização da sala e traçado de rotas.
3. **`AgendaItemDTO` (`ScheduleService.ts` / `types/api.ts`):**
   - Projeta cada alocação oficial da semana na visão do estudante/docente, diferenciando claramente a sala planejada (`plannedEnvironment`) da sala efetiva (`effectiveEnvironment`) e indicando o status operacional (`NORMAL`, `TRANSFERRED`, `CANCELLED`).
