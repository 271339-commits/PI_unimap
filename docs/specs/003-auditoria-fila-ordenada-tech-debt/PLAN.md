# PLAN 003 — Auditoria Profunda do `TECH_DEBT.md` e Criação da Fila Ordenada de Execução

- **Spec de Referência:** [SPEC.md](./SPEC.md)
- **Status:** CONCLUÍDO
- **Porte da Mudança:** PEQUENO (`1 arquivo modificado: docs/TECH_DEBT.md`, zero alteração em código de produção)

---

## 1. Diagnóstico da Área Afetada (Verificado no Código)

A inspeção completa do código-fonte (`backend/` e `frontend/`) em confronto com `docs/TECH_DEBT.md` (166 linhas atuais) revelou as seguintes divergências e atualizações obrigatórias:

### 1.1. Divergências na Seção 1 (Arquivos Acima do Limite de 200 Linhas e Acoplamento)
1. **`OccupancyEngineService.ts` já foi refatorado na Spec 002:**
   - Em `docs/TECH_DEBT.md:19`, `backend/src/services/OccupancyEngineService.ts` aparece como item `#1` com **629 linhas** (709 linhas físicas antes da Spec 002).
   - **Estado real no código:** Possui hoje **85 linhas físicas** (**77 linhas não-vazias**), atuando como *Facade* para os submódulos em `backend/src/services/occupancy/`:
     - `occupancyChangeResolvers.ts`: `197` linhas físicas (`179` não-vazias);
     - `occupancyPrecedenceEvaluator.ts`: `147` linhas físicas (`134` não-vazias);
     - `occupancyAllocationValidator.ts`: `113` linhas físicas (`100` não-vazias);
     - `occupancySearchFilter.ts`: `97` linhas físicas (`83` não-vazias);
     - `occupancyPresentation.ts`: `50` linhas físicas (`46` não-vazias);
     - `index.ts`: `27` linhas físicas (`23` não-vazias).
2. **Corte de `> 250 linhas` vs. Regra de Ouro de `> 200 linhas` (`AGENTS.md`):**
   - `frontend/src/services/api.ts` possui **263 linhas físicas** (**236 linhas não-vazias**) e estava ausente da tabela da Seção 1.
   - Os **12 arquivos ativos** que hoje ultrapassam **200 linhas** no repositório são:
     1. `backend/prisma/seed.ts`: **671** linhas físicas (**624** não-vazias);
     2. `frontend/src/pages/OperationsAdminPage.tsx`: **640** linhas físicas (**601** não-vazias);
     3. `backend/src/services/OperationService.ts`: **508** linhas físicas (**452** não-vazias);
     4. `frontend/src/constants/mapConfig.ts`: **414** linhas físicas (**394** não-vazias);
     5. `frontend/src/pages/AgendaPage.tsx`: **382** linhas físicas (**359** não-vazias);
     6. `backend/src/services/CrudService.ts`: **362** linhas físicas (**324** não-vazias);
     7. `frontend/src/context/AuthContext.tsx`: **349** linhas físicas (**324** não-vazias);
     8. `frontend/src/components/map/useMapPanZoom.ts`: **342** linhas físicas (**312** não-vazias);
     9. `frontend/src/types/api.ts`: **338** linhas físicas (**317** não-vazias);
     10. `backend/src/services/ScheduleService.ts`: **337** linhas físicas (**306** não-vazias);
     11. `frontend/src/App.tsx`: **295** linhas físicas (**270** não-vazias);
     12. `frontend/src/services/api.ts`: **263** linhas físicas (**236** não-vazias).
3. **Atualização do Acoplamento (Seção 1.1):**
   - No backend, as cores hexadecimais e frases `formattedNotice` foram isoladas em `backend/src/services/occupancy/occupancyPresentation.ts` e marcadas como `@deprecated` em `backend/src/types/occupancy.types.ts` (Spec 002), mas ainda são lidas por `frontend/src/constants/spatial/buildSpatialNodes.ts` (linhas 83–84) e `frontend/src/components/map/MapRoomChangesAccordion.tsx`.
   - A busca textual no backend foi isolada em `backend/src/services/occupancy/occupancySearchFilter.ts`, mas continua duplicada no cliente em `frontend/src/components/map/useMapSearchAndGuide.ts` (linhas 68–105).

### 1.2. Verificação da Seção 2 (Responsividade Mobile vs. Desktop)
Todos os 7 itens (`2.1` a `2.7`) permanecem ativos no código e tiveram suas linhas exatas confirmadas:
- **`2.1` (`100vh` vs `100dvh`):** `frontend/src/pages/MapPage.tsx:99` e `frontend/src/App.tsx:114` (`className="relative w-screen h-screen overflow-hidden..."`).
- **`2.2` (Colisão de painéis `fixed`):** `MapFloatingHeader.tsx:77` (`fixed top-3.5`), `MapStudentGuideCard.tsx:30` (`fixed top-28 right-4`), `MapRoomDetailsCard.tsx:39,46` (`fixed bottom-4... max-h-[78vh]`), `MapZoomControls.tsx:15` (`fixed right-4 md:right-6 bottom-24`).
- **`2.3` (Tooltip de hover retido no touch):** `CampusMap2D.tsx:106-120,185-191` e `MapRoomNode.tsx:38-39`.
- **`2.4` (Reset de câmera ao abrir teclado virtual):** `useMapPanZoom.ts:157-162` (`window.addEventListener('resize', handleResize)` invocando `recenterCampus()`).
- **`2.5` (Legenda oculta em `< 1024px`):** `MapStatusLegend.tsx:6` (`hidden lg:flex`).
- **`2.6` (Alvos de toque e abas ocultas no modal):** `MapFloatingHeader.tsx:85` (`hidden sm:flex`), `MapHeaderQuickActions.tsx:38-122` e `App.tsx:214` (`hidden md:flex` nas abas `Agenda | Operações | Histórico & CRUD`).
- **`2.7` (Escala fixa em `traceRouteToNode`):** `useMapPanZoom.ts:124-142` (`MAP_CAMERA_CONFIG.routeScale.mobile = 0.5`, `desktop = 0.72`).

### 1.3. Verificação da Seção 3 (Dados Hardcoded vs. Banco Real)
- **`3.1` (Coordenadas e 11 pontos físicos fora do banco):** Confirmado em `frontend/src/constants/spatial/` (`centralBlocksRooms.ts`, `campusContextRooms.ts`, `block7Rooms.ts`, `rawSpatialCatalog.ts`) e `CrudService.ts:162` (que grava placeholder `{ x: 1, y: 1, width: 1, height: 1 }` em `mapPosition`).
- **`3.2` (`OFFICIAL_CLASS_GROUPS` e credenciais expostas):** Confirmado em `frontend/src/context/AuthContext.tsx:21-31,53-54,188-236` e `frontend/src/components/map/MapFilterBar.tsx:3,38`, que duplicam estaticamente as 9 turmas de `backend/prisma/seed.ts:287-313` ignorando `GET /api/v1/academic/catalog` (além do comentário desatualizado em `seed.ts:278` mencionando 8 turmas para 9 registros).
- **`3.3` (Turnos e Presets Noturnos):** Confirmado em `backend/src/websocket/shiftScheduler.ts:12-17`, `frontend/src/components/history-crud/historyCrudConstants.ts` e `frontend/src/constants/mapConfig.ts`.
- **`3.4` (Prazos e Segredos Fallback):** Confirmado em `OperationService.ts:43` (7 dias), `ScheduleService.ts:233-236` (`2026-01-01` a `2026-12-31`) e `backend/src/config/env.ts:8-11`.
- **`3.5` (Carga Procedural `seed.ts`):** Confirmado em `backend/prisma/seed.ts` (`671` linhas físicas / `624` não-vazias).

### 1.4. Verificação da Seção 4 (Bugs Latentes `4.1` a `4.6` e Cobertura Diagnóstica)
Todos os 6 bugs permanecem ativos e já contam com testes diagnósticos automatizados criados na Spec 001 (`backend/tests/integration/techDebt.bugs.spec.ts` e `frontend/src/constants/spatial/__tests__/spatialNodes.spec.ts`):
- **Bug `4.1`:** `OperationsAdminPage.tsx:62-65` (`dayOfWeek: 1` fixo) e `OperationService.ts:57-74` (fallback sem `dayOfWeek` buscando aulas da semana inteira).
- **Bug `4.2`:** `App.tsx:19-42`, `OperationService.ts:39-43,321,346,412,453`, `environment.repository.ts:10-13` (`where: { releasedAt: null }`) e `occupancyChangeResolvers.ts:21` (`imp.releasedAt === null || imp.releasedAt > ts`).
- **Bug `4.3`:** `buildSpatialNodes.ts:133-153` (itera exclusivamente sobre `RAW_SPATIAL_DEFINITIONS`).
- **Bug `4.4`:** `ScheduleService.ts:231-245` e `backend/src/services/occupancy/occupancyAllocationValidator.ts:38-54` (atualizado de `OccupancyEngineService.ts:630` após a Spec 002).
- **Bug `4.5`:** `backend/src/services/occupancy/occupancyPrecedenceEvaluator.ts:79` e `occupancyAllocationValidator.ts:29` (checam apenas `!env.isActive` sem `!env.floor.block.isActive`), além da ausência da rota `PATCH /api/v1/blocks/:id/active` em `backend/src/controllers/CrudController.ts` e `backend/src/routes/index.ts` para acionar `crudService.toggleBlockActive` (`CrudService.ts:53-75`).
- **Bug `4.6`:** `backend/src/middlewares/error.middleware.ts:34-58` (trata apenas `P2002`, deixando `P2025` e `P2003` retornarem `500 INTERNAL_SERVER_ERROR`).

---

## 2. Abordagem Escolhida

Atualizar `docs/TECH_DEBT.md` em duas frentes coesas:
1. **Revisão das Seções 1 a 4:** Atualizar a tabela da Seção 1 para o corte de `200 linhas` (com colunas `Linhas Físicas / Não-Vazias`, inclusão de `frontend/src/services/api.ts` e registro da conclusão de `OccupancyEngineService.ts` na Spec 002) e ajustar todas as referências de código, linhas e diagnósticos das Seções `1.1`, `2`, `3` e `4`.
2. **Criação da Seção 5 — Fila Ordenada de Execução (`#01` a `#19`) e Mapa de Specs (`Spec 004` a `Spec 009`):** Consolidar todos os débitos pendentes em uma lista numerada de `#01` a `#19` ordenada rigorosamente segundo a diretriz do `AGENTS.md`:
   - **Onda 1 (`#01` a `#06` — Bugs em Runtime Seção 4):** `Spec 004` (Backend Bugs `4.6`, `4.5`, `4.4`, `4.1/4.2`) e `Spec 005` (Frontend Bugs `4.1/4.2`, `4.3`);
   - **Onda 2 (`#07` a `#12` — Arquivos >200 Linhas e Desacoplamento Seção 1):** `Spec 006` (Backend Services & Repositories) e `Spec 007` (Frontend Views, Context, Hooks e Configs);
   - **Onda 3 (`#13` a `#15` — Responsividade Mobile e Touch Seção 2):** `Spec 008` (Viewport `100dvh`, Resize/Teclado, Touch Hover, Enquadramento de Rotas, HUD Mobile, Legenda e Alvos `>= 44px`);
   - **Onda 4 (`#16` a `#19` — Dados Hardcoded e Produção Seção 3):** `Spec 009` (Catálogo dinâmico de turmas, parametrização de turnos/vigências/env e persistência geoespacial no PostgreSQL/seed).

---

## 3. Mapa de Arquivos Afetados

| Caminho | Camada | Linhas Atuais -> Estimadas | Ação | O que muda e por quê |
| :--- | :--- | :---: | :---: | :--- |
| `docs/TECH_DEBT.md` | Documentação / Governança | `166 -> ~295` | Modificar | Atualiza auditoria das Seções 1 a 4 com dados reais pós-Spec 002 (corte `>200` linhas) e adiciona a Seção 5 com a Fila Ordenada `#01`–`#19` e agrupamento `Spec 004`–`009`. |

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
| CA-01 | Auditoria de Linhas (PowerShell) | `Get-ChildItem -Path backend/src, backend/prisma, frontend/src -Recurse -File -Include *.ts,*.tsx \| ForEach-Object { $c = Get-Content $_.FullName; [PSCustomObject]@{ Path = $_.FullName; Physical = $c.Count; NonEmpty = ($c \| Measure-Object -Line).Lines } } \| Where-Object { $_.Physical -gt 200 }` | Confirma que todos os 12 arquivos ativos `> 200` linhas estão na Seção 1 e que `OccupancyEngineService.ts` consta como concluído (`85 / 77` linhas). |
| CA-02 | Inspeção Cruzada de Caminhos e Símbolos | Revisão de `docs/TECH_DEBT.md` Seções 2, 3 e 4 contra os arquivos reais e `backend/tests/integration/techDebt.bugs.spec.ts` | Confirma que todos os caminhos (`occupancyAllocationValidator.ts`, `occupancyPrecedenceEvaluator.ts`, `environment.repository.ts`, `AuthContext.tsx`, etc.) e linhas batem com o código. |
| CA-03 | Validação Estrutural da Fila Ordenada | Inspeção da Seção 5 de `docs/TECH_DEBT.md` | Confirma numeração sequencial `#01` a `#19`, separação `[BACKEND]` vs `[FRONTEND]`, ondas de prioridade 1 a 4 e mapeamento `Spec 004` a `Spec 009`. |
| CA-04 | Typecheck & Suíte de Testes | `cd backend; npx tsc --noEmit; npm test` e `cd frontend; npx tsc --noEmit; npm test` | Garante zero regressão e integridade total do repositório. |

---

## 6. Riscos e Plano de Rollback

| Risco | Probabilidade | Impacto | Mitigação |
| :--- | :---: | :---: | :--- |
| Divergência entre número de linhas físicas (com linhas em branco) e linhas não-vazias (`Measure-Object -Line`) gerar dúvida em auditorias futuras | Média | Baixo | Explicitar ambas as colunas (`Linhas Físicas` e `Linhas Não-Vazias`) na tabela da Seção 1 de `docs/TECH_DEBT.md`. |
| Item da fila ordenada misturar arquivos de `backend/**` e `frontend/**` na mesma tarefa | Baixa | Médio | Fatiar itens híbridos (como Bugs `4.1`/`4.2` e Coordenadas `3.1`) em entradas separadas de `[BACKEND]` (`#04`, `#18`) e `[FRONTEND]` (`#05`, `#19`). |

- **Rollback:** `git checkout -- docs/TECH_DEBT.md` (reverte instantaneamente o documento para a versão anterior sem qualquer efeito colateral no código).

---

## 7. Revisão Crítica Adversarial (Auditoria Pré-Execução)
- [x] Todos os arquivos, símbolos e rotas citados foram verificados no código real?
- [x] Todos os arquivos consumidores/importadores foram incluídos no mapa?
- [x] Respeita `AGENTS.md` (<= 200 linhas para componentes, sem dados fixos na view, touch `>= 44px`, `100dvh`, sem dependências surpresa)?
- [x] Respeita `DOMAIN.md` (`RN01–RN12`, fuso `America/Sao_Paulo`, status efêmero)?
- [x] Nível de Confiança: `ALTA`
