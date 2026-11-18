# SPEC 006 — Correção de Bugs Críticos de Backend em Runtime e Falhas Lógicas

- **Status:** CONCLUÍDO
- **Autor / Solicitante:** Agente Planejador (Spec Architect) — Onda 1 (`auto-tech-debt-loop` + `spec-driven-workflow`)
- **Débitos Alvo (`TECH_DEBT.md`):** Seção 4.1, Seção 4.2, Seção 4.4, Seção 4.5, Seção 4.6, Fila #01, Fila #02, Fila #03, Fila #04
- **Referências:** [AGENTS.md](../../../AGENTS.md) · [ARCHITECTURE.md](../../ARCHITECTURE.md) · [DOMAIN.md](../../DOMAIN.md) · [TECH_DEBT.md](../../TECH_DEBT.md)

---

## 1. Problema e Objetivo
- **Problema atual:** O backend apresenta 5 falhas críticas em runtime documentadas na Seção 4 de `docs/TECH_DEBT.md` e reproduzidas em `backend/tests/integration/techDebt.bugs.spec.ts`:
  1. **Erros Prisma `P2025` e `P2003` sem tratamento (`4.6` / Fila `#01`):** `backend/src/middlewares/error.middleware.ts:34-45` intercepta apenas `P2002`, deixando `P2025` (registro não encontrado) e `P2003` (violação de chave estrangeira) caírem em `500 INTERNAL_SERVER_ERROR` com vazamento de mensagem interna.
  2. **Inativação de bloco ignorada e sem endpoint (`4.5` / Fila `#02`):** `occupancyPrecedenceEvaluator.ts:79` e `occupancyAllocationValidator.ts:29` verificam apenas `!env.isActive` sem checar `!env.floor.block.isActive`, e embora `CrudService.toggleBlockActive` exista (`CrudService.ts:53-75`), não há handler em `CrudController.ts` nem rota `PATCH /api/v1/blocks/:id/active` em `routes/index.ts`.
  3. **Bloqueio pontual impede grade semestral (`4.4` / Fila `#03`):** `ScheduleService.createSchedule` (`ScheduleService.ts:231-245`) aciona `validateEnvironmentAvailabilityForAllocation` sobre `[2026-01-01, 2026-12-31]` sem diferenciar manutenção pontual finita (ex: 2 dias) de interdição permanente/recorrente, bloqueando o cadastro da grade com `409 SCHEDULE_CONFLICT`.
  4. **Fallback para Segunda–Sexta em `OperationService` (`4.1` / Fila `#04`):** Ao registrar operação sem `scheduleId` em dia sem aulas (`OperationService.ts:57-74`), o fallback busca todas as aulas ativas da sala na semana inteira, gerando `409 DESTINATION_CONFLICT` indevido contra aulas de outros dias da semana na sala de destino.
  5. **Dessincronia entre simulador temporal e relógio real (`4.2` / Fila `#04`):** `OperationService.ts` (`39-43, 321, 346, 412, 453`) usa `new Date()` sem suportar `referenceAt`, e `environment.repository.ts:10-13` filtra `impediments: { where: { releasedAt: null } }`, contradizendo a regra `(imp.releasedAt === null || imp.releasedAt > ts)` de `occupancyChangeResolvers.ts:21`.
- **Objetivo esperado:** Eliminar integralmente os 5 bugs de backend da Onda 1 (`#01`, `#02`, `#03`, `#04`) no fuso horário `America/Sao_Paulo` (`RN12`), mantendo 100% de retrocompatibilidade nos contratos HTTP `/api/v1/*` e Socket.IO (`occupancy:updated`) consumidos pelo frontend, e atualizar `backend/tests/integration/techDebt.bugs.spec.ts` para validar os comportamentos corrigidos.
- **Perfis impactados:** `ADMIN` (operações, impedimentos, ativação/inativação de blocos e cadastro de grades) · `PROFESSOR` · `STUDENT` (consulta consistente do mapa e agenda em tempo real ou simulado).

---

## 2. Regras de Domínio e Diretrizes Aplicáveis
- **Regras de Negócio (`DOMAIN.md`):**
  - `RN01` e `RN10`: Alocação oficial na grade preserva prevenção estrita de conflito recorrente de horário/dia da semana;
  - `RN02`, `RN03`, `RN04`: Alterações operacionais (`ROOM_TRANSFER` / `CANCELLATION`) preservam a grade oficial e respeitam janela `startsAt <= timestamp <= endsAt`;
  - `RN05` e `RN07`: Impedimentos `BLOCKED` e `UNUSABLE` têm precedência sobre aulas e impedem transferências pontuais para a sala afetada;
  - `RN06`: Exclusão física proibida; inativação lógica de ambiente (`env.isActive === false`) **ou** de bloco (`env.floor.block.isActive === false`) classifica o espaço como `INACTIVE` (`precedenceLevel = 1`, `#6b7280`) e bloqueia alocações;
  - `RN08` e `RN09`: Operações administrativas restritas a `ADMIN` e trilha `AuditHistory` imutável (`append-only`);
  - `RN12`: Status físico efêmero derivado em memória no fuso oficial `America/Sao_Paulo` (`UTC-3`), sem perda de dia da semana nas aulas noturnas (`19:15–20:55` e `21:10–22:50`).
- **Regras de Arquitetura (`AGENTS.md`):**
  - Escopo estrito `[BACKEND]` (`backend/**`); proibida alteração em `frontend/**` (o consumo de `dayOfWeek` dinâmico e `referenceAt` no cliente pertence à **Spec 007**);
  - Nenhum arquivo novo ou submódulo/controller/repositório modificado pode ultrapassar `200 linhas` físicas; arquivos legados `> 200` linhas (`OperationService.ts` e `ScheduleService.ts`, agendados para decomposição na **Spec 008**) não devem ser inflados;
  - Zero novas dependências em `backend/package.json`;
  - Zero alterações em `backend/prisma/schema.prisma` ou `backend/prisma/seed.ts`;
  - Nota de responsividade (`360x800` / `1366x768`): Esta Spec não altera código de UI; entretanto, preserva integralmente todos os campos do DTO `EvaluatedEnvironmentDTO` e dos payloads REST/Socket.IO consumidos pelas telas mobile (`360x800`) e desktop (`1366x768`) do frontend atual.

---

## 3. Escopo e Fora de Escopo

### Dentro do escopo
- **`#01` (`4.6`):** Mapear `PrismaClientKnownRequestError` `P2025` (`404 RECORD_NOT_FOUND`), `P2003` (`400 FOREIGN_KEY_VIOLATION`) e `P2023` (`400 INVALID_IDENTIFIER`) em `backend/src/middlewares/error.middleware.ts`, preservando `P2002` (`409 UNIQUE_CONSTRAINT_VIOLATION`).
- **`#02` (`4.5`):** Atualizar `occupancyPrecedenceEvaluator.ts` e `occupancyAllocationValidator.ts` para considerar `!env.floor.block.isActive` (classificando como `INACTIVE` / bloqueando alocações por `RN06`); adicionar `toggleBlockActive` em `CrudController.ts` e registrar `PATCH /api/v1/blocks/:id/active` (`authenticate`, `requireAdmin`) em `backend/src/routes/index.ts`.
- **`#03` (`4.4`):** Diferenciar alocação de grade oficial (`allocationMode: 'OFFICIAL_SCHEDULE'`) de transferência operacional (`'OPERATIONAL_TRANSFER'`) em `occupancy.types.ts`, `occupancyAllocationValidator.ts` e `ScheduleService.createSchedule`, permitindo cadastro de grade semestral sob manutenção pontual finita enquanto preserva bloqueio para impedimentos indefinidos (`endsAt === null`), impedimentos que cubram 100% da vigência `[validFrom, validUntil]` (`RN05`/`RN07`) e conflitos de grade (`RN10`).
- **`#04` (`4.1` e `4.2`):**
  - Remover o fallback para Segunda–Sexta em `OperationService.ts:67-73` e suportar `dayOfWeek` opcional derivado em `America/Sao_Paulo` a partir de `startsAt` ou `referenceAt`;
  - Adicionar `resolveSaoPauloReferenceDate` em `backend/src/utils/timezone.ts` e suportar `referenceAt` (opcional, com fallback para `new Date()`) em `OperationController.ts` e `OperationService.ts` (`registerOperation`, `releaseImpediment`, `revokeOperationalChange`, `listActiveOperationsAndImpediments`);
  - Alinhar `backend/src/repositories/environment.repository.ts`, `OccupancyEngineService.ts`, `occupancyChangeResolvers.ts` e `occupancyAllocationValidator.ts` para que a consulta de impedimentos no banco use `{ OR: [{ releasedAt: null }, { releasedAt: { gt: at } }] }` em total simetria com `(imp.releasedAt === null || imp.releasedAt > ts)`.
- **Testes:** Atualizar `backend/tests/integration/techDebt.bugs.spec.ts` para validar os comportamentos corrigidos e adicionar testes unitários/regressivos da Spec 006 em `backend/tests/`.

### Fora do escopo (NÃO alterar)
- Qualquer arquivo em `frontend/**` (a integração frontend de `4.1`, `4.2` e `4.3` pertence à **Spec 007**);
- Decomposição estrutural de `OperationService.ts`, `CrudService.ts` e `ScheduleService.ts` em `<= 200` linhas (pertence à **Spec 008**);
- Alterações em `backend/prisma/schema.prisma`, `backend/prisma/seed.ts`, `backend/prisma/seed/**`, `Dockerfile`, `docker-compose.yml`, `nginx.conf` ou `backend/package.json`.

---

## 4. Política de Dados Reais (Zero Fake Data)
- Todos os cenários e testes utilizam exclusivamente entidades reais do seed oficial em `backend/prisma/seed/`:
  - **Usuários:** `coord.es@unifio.edu.br` (`ADMIN`), `carlos.mendes@unifio.edu.br` (`PROFESSOR`), `aluno.es@unifio.edu.br` (`STUDENT`);
  - **Blocos e Salas:** `Bloco 1` (`102`, `104`), `Bloco 2` (`208`, `210`), `Bloco 3` (`305`), `Bloco 7` (`705`, `709`, `711`, `712`, `713`, `725`, `730`);
  - **Turmas, Disciplinas e Horários:** `6º Termo A` (`ES-VVS`, Sala `208` -> `210`), `6º Termo B` (`ES-CCS`, Sala `725`), `8º Termo` (`ES-TG`, Sala `102`), turnos `19:15-20:55` e `21:10-22:50`.

---

## 5. Critérios de Aceitação (Verificáveis)

- **CA-01 — Mapeamento Determinístico de Erros Prisma `P2025` e `P2003` (`#01` / `4.6`):**
  - **Dado** um cliente autenticado como `ADMIN` (`coord.es@unifio.edu.br`) requisitando operações sobre IDs inexistentes
  - **Quando** disparar `PATCH /api/v1/environments/00000000-0000-0000-0000-000000000000/active` (ou `PATCH /api/v1/blocks/00000000-0000-0000-0000-000000000000/active`) gerando `P2025`, ou `POST /api/v1/floors` com `blockId` inexistente gerando `P2003`
  - **Então** `errorHandler` deve retornar HTTP `404` (`error.code = 'RECORD_NOT_FOUND'`) para `P2025` e HTTP `400` (`error.code = 'FOREIGN_KEY_VIOLATION'`) para `P2003`, preservando `P2002` como `409` (`UNIQUE_CONSTRAINT_VIOLATION`) e sem vazar `500 INTERNAL_SERVER_ERROR`.

- **CA-02 — Propagação de `Block.isActive = false` no Motor e Exposição do Endpoint HTTP (`#02` / `4.5`):**
  - **Dado** o `Bloco 3` (Sala `305`) cadastrado no seed oficial da UNIFIO e uma consulta no fuso `America/Sao_Paulo` (`at=2026-11-16T19:30:00.000-03:00`)
  - **Quando** um administrador enviar `PATCH /api/v1/blocks/:id/active` com `{ isActive: false }` (protegido por `authenticate` + `requireAdmin`)
  - **Então** `GET /api/v1/environments/occupancy?at=2026-11-16T19:30:00.000-03:00&blockCode=3` deve classificar a Sala `305` como `status: 'INACTIVE'` (`precedenceLevel: 1`, `hexColor: '#6b7280'`, `isActive: false`), novas alocações/transferências para a Sala `305` devem ser bloqueadas por `RN06`, o evento Socket.IO `occupancy:updated` deve ser emitido e a reativação (`{ isActive: true }`) deve restaurar o estado `FREE`.

- **CA-03 — Cadastro de Grade Semestral sob Manutenção Pontual com Preservação de `RN05`/`RN07`/`RN10` (`#03` / `4.4`):**
  - **Dado** o `Lab. Inf. 713` com um impedimento temporário `BLOCKED` de 2 dias (`2026-11-16T08:00:00.000-03:00` até `2026-11-18T22:50:00.000-03:00` no fuso `America/Sao_Paulo`)
  - **Quando** o coordenador enviar `POST /api/v1/schedules` alocando uma aula semestral/anual (`2026-01-01` a `2026-12-31`, Quinta-feira `dayOfWeek: 4`, `19:15`–`20:55`) no `Lab. Inf. 713`
  - **Então** o cadastro deve ser aceito com HTTP `201 Created`, enquanto o motor de ocupação continua exibindo o `Lab. Inf. 713` como `BLOCKED` durante os 2 dias de manutenção (`RN05`), rejeita (`409 SCHEDULE_CONFLICT`) apenas impedimentos sem fim definido (`endsAt: null`) ou que cubram toda a vigência da grade, rejeita conflitos recorrentes de horário (`RN10`) e continua bloqueando (`409 DESTINATION_CONFLICT`) transferências operacionais (`ROOM_TRANSFER`) que colidam com o impedimento pontual.

- **CA-04 — Escopo Estrito por Dia da Semana em `OperationService` sem Fallback Semanal (`#04` / `4.1`):**
  - **Dado** a Sala `305` com aula oficial apenas na Terça-feira (`dayOfWeek: 2`, `19:15`–`20:55`) e a Sala `725` com aulas na Segunda (`1`) e Terça (`2`)
  - **Quando** uma operação `ROOM_TRANSFER` (`725 -> 305`) sem `scheduleId` for registrada no fuso `America/Sao_Paulo` para Domingo (`startsAt: '2026-11-15T14:00:00.000-03:00'`, sem `applyOriginImpediment`) ou para Segunda-feira (`startsAt: '2026-11-16T19:00:00.000-03:00'`, `endsAt: '2026-11-20T23:00:00.000-03:00'`) ou Terça-feira noturna após `21:00` (`2026-11-17T21:15:00.000-03:00` / `2026-11-18T00:15:00.000Z`)
  - **Então** no Domingo sem impedimento a API deve responder `400 SCHEDULE_REQUIRED` (sem varrer aulas de Segunda a Sexta nem gerar `409 DESTINATION_CONFLICT`), na Segunda-feira deve transferir apenas as aulas de Segunda-feira da Sala `725` para a Sala `305` com `201 Created` sem colidir com a aula de Terça da Sala `305`, e na Terça-feira noturna o `dayOfWeek` resolvido em `America/Sao_Paulo` deve ser `2` (Terça-feira).

- **CA-05 — Sincronia Temporal entre `referenceAt` (Simulador) e Janela de `releasedAt` (`#04` / `4.2`):**
  - **Dado** um timestamp simulado arbitrário `simulatedAt` no fuso `America/Sao_Paulo` (ex: `2 horas atrás` ou `2026-11-16T19:30:00.000-03:00`), distinto do relógio real do servidor
  - **Quando** o administrador registrar impedimento/operação enviando `referenceAt: simulatedAt`, consultar `GET /api/v1/operations/active?at=<simulatedAt>` e posteriormente liberar via `PATCH /api/v1/impediments/:id/release` com `{ revertAssociatedTransfers: true, referenceAt: simulatedAt }` (ou revogar via `PATCH /api/v1/operations/:id/revoke` com `{ referenceAt: simulatedAt }`)
  - **Então** `GET /api/v1/environments/occupancy?at=<simulatedAt>` deve retornar `BLOCKED` imediatamente após o registro e `FREE` (ou `OCCUPIED` pela grade restaurada) imediatamente após a liberação, `GET /api/v1/environments/occupancy?at=<instante_anterior_a_liberacao>` deve manter consistência histórica (`BLOCKED`) alinhada entre `environment.repository.ts` (`OR: [{ releasedAt: null }, { releasedAt: { gt: at } }]`) e `occupancyChangeResolvers.ts:21`, e chamadas sem `referenceAt` devem preservar fallback para `new Date()` sem quebrar clientes legados.
