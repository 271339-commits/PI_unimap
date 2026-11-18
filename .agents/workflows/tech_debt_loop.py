# -*- coding: utf-8 -*-
"""
Orquestrador Autônomo de Dívida Técnica (Auto Tech-Debt Loop) — UNIFIO Occupancy System.

Executa o ciclo completo por Spec do Roadmap (Spec 006 a Spec 011):
1. Planner (model: inherit) -> Gera SPEC.md, PLAN.md e TASKS.md
2. Critic / Auto-Grill (model: inherit) -> Audita e aprova a Spec sem intervenção humana (até 2 revisões)
3. Loop de Tarefas T01..Tn:
   - Implementer (model: inherit) -> Codifica a tarefa atômica T0n nos Arquivos permitidos
   - Tester / QA (model: flash) -> Audita git status, <= 200 linhas, testes dos CAs e roda Checker (até 3 retries)
   - Checkpoint Git -> Marca [x] no TASKS.md e realiza git commit atômico local (sem git push)
4. Closer (model: flash) -> Executa o Passo 6 (CLOSE), atualizando SPEC/PLAN/TASKS e dando baixa em docs/TECH_DEBT.md
5. Proteção de Cota e Retomada (Resume):
   - Se interrompido por limite de uso (quota) ou Circuit Breaker, reverte apenas a tarefa incompleta atual
     e preserva todos os commits anteriores para retomada imediata na próxima execução.
"""

import json
import os
import pathlib
import re
import subprocess

# Parâmetros opcionais passados via run_workflow(Args={...})
workflow_args = globals().get("args") or {}

MAX_SPECS = int(workflow_args.get("max_specs", 6))
MAX_TASKS = int(workflow_args.get("max_tasks", 100))
TARGET_SPEC = workflow_args.get("target_spec")  # Ex: "006"
RETRY_BLOCKED = bool(workflow_args.get("retry_blocked", False))

AGENT_TYPE = workflow_args.get("agent_type", "workflow-worker")
PLANNER_MODEL = workflow_args.get("planner_model", "pro")
CRITIC_MODEL = workflow_args.get("critic_model", "pro")
IMPLEMENTER_MODEL = workflow_args.get("implementer_model", "pro")
TESTER_MODEL = workflow_args.get("tester_model", "flash")
CLOSER_MODEL = workflow_args.get("closer_model", "flash")

MAX_CRITIC_REVISIONS = 2
MAX_TASK_RETRIES = 3

WORKSPACE_ROOT = pathlib.Path(WORKSPACES[0]) if globals().get("WORKSPACES") else pathlib.Path.cwd()
SPECS_ROOT = WORKSPACE_ROOT / "docs" / "specs"
TECH_DEBT_PATH = WORKSPACE_ROOT / "docs" / "TECH_DEBT.md"

ROADMAP_SPECS = [
    {
        "num": "006",
        "default_slug": "006-correcao-bugs-criticos-backend",
        "wave": "Onda 1",
        "layer": "[BACKEND]",
        "queue_items": ["#01", "#02", "#03", "#04"],
        "debt_refs": ["Seção 4.1", "Seção 4.2", "Seção 4.4", "Seção 4.5", "Seção 4.6", "Fila #01", "Fila #02", "Fila #03", "Fila #04"],
        "title": "Correção de Bugs Críticos de Backend em Runtime e Falhas Lógicas",
        "focus": (
            "Resolver integralmente os itens #01 (4.6: Prisma P2025 -> 404 e P2003 -> 400/409 em error.middleware.ts), "
            "#02 (4.5: considerar !env.floor.block.isActive no motor de ocupação/alocação e expor PATCH /api/v1/blocks/:id/active), "
            "#03 (4.4: impedir que bloqueios pontuais impeçam cadastro de grade semestral em ScheduleService e occupancyAllocationValidator) "
            "e #04 (4.1 e 4.2: corrigir escopo de dia da semana sem fallback para Seg-Sex e sincronizar referenceAt/releasedAt com America/Sao_Paulo "
            "em OperationService, OperationController, environment.repository e occupancyChangeResolvers), "
            "atualizando os testes diagnósticos em backend/tests/integration/techDebt.bugs.spec.ts para validar os comportamentos corrigidos."
        ),
    },
    {
        "num": "007",
        "default_slug": "007-correcao-bugs-criticos-frontend",
        "wave": "Onda 1",
        "layer": "[FRONTEND]",
        "queue_items": ["#05", "#06"],
        "debt_refs": ["Seção 4.1", "Seção 4.2", "Seção 4.3", "Fila #05", "Fila #06"],
        "title": "Correção dos Bugs de Frontend (Dia Dinâmico, Simulador Temporal e Nós Criados no CRUD)",
        "focus": (
            "Resolver os itens #05 (4.1 e 4.2 no Frontend: enviar dayOfWeek dinâmico calculado em America/Sao_Paulo em OperationsAdminPage.tsx "
            "e propagar referenceAt/simulatedAt nas mutações de api.ts, App.tsx e MapPage.tsx) e #06 (4.3: garantir renderização e foco focusNode "
            "para novas salas criadas via CRUD fora de RAW_SPATIAL_DEFINITIONS em buildSpatialNodes.ts, mapConfig.ts e CampusMap2D.tsx, "
            "atualizando spatialNodes.spec.ts)."
        ),
    },
    {
        "num": "008",
        "default_slug": "008-modularizacao-servicos-backend",
        "wave": "Onda 2",
        "layer": "[BACKEND]",
        "queue_items": ["#07", "#08"],
        "debt_refs": ["Seção 1.#2", "Seção 1.#5", "Seção 1.#9", "Seção 1.1", "Fila #07", "Fila #08"],
        "title": "Decomposição de OperationService, CrudService e ScheduleService (<= 200 Linhas) e Camada de Repositórios",
        "focus": (
            "Resolver os itens #07 (modularizar backend/src/services/OperationService.ts em sub-serviços <= 200 linhas físicas e mover queries "
            "diretas prisma.* para repositórios em backend/src/repositories/) e #08 (modularizar backend/src/services/CrudService.ts e "
            "backend/src/services/ScheduleService.ts em módulos <= 200 linhas físicas e isolar todo acesso prisma.* na camada repositories/)."
        ),
    },
    {
        "num": "009",
        "default_slug": "009-modularizacao-componentes-frontend",
        "wave": "Onda 2",
        "layer": "[FRONTEND]",
        "queue_items": ["#09", "#10", "#11", "#12"],
        "debt_refs": [
            "Seção 1.#1", "Seção 1.#3", "Seção 1.#4", "Seção 1.#6", "Seção 1.#7",
            "Seção 1.#8", "Seção 1.#10", "Seção 1.#11", "Seção 1.1",
            "Fila #09", "Fila #10", "Fila #11", "Fila #12",
        ],
        "title": "Decomposição de Páginas, Contextos e Hooks Acima de 200 Linhas no Frontend e Desacoplamento de Apresentação",
        "focus": (
            "Resolver os itens #09 (decompor OperationsAdminPage.tsx <= 200 linhas), #10 (decompor AgendaPage.tsx e AuthContext.tsx <= 200 linhas), "
            "#11 (fatiar App.tsx, useMapPanZoom.ts, mapConfig.ts, types/api.ts e services/api.ts em módulos <= 200 linhas) e "
            "#12 (remover leitura de campos @deprecated statusLabel/hexColor/formattedNotice e consolidar busca/guia do estudante)."
        ),
    },
    {
        "num": "010",
        "default_slug": "010-responsividade-mobile-first-mapa",
        "wave": "Onda 3",
        "layer": "[FRONTEND]",
        "queue_items": ["#13", "#14", "#15"],
        "debt_refs": ["Seção 2.1", "Seção 2.2", "Seção 2.3", "Seção 2.4", "Seção 2.5", "Seção 2.6", "Seção 2.7", "Fila #13", "Fila #14", "Fila #15"],
        "title": "Responsividade Mobile-First, Proteção de Câmera, Touch UI e HUD sem Colisões",
        "focus": (
            "Resolver os itens #13 (2.1 e 2.4: migrar h-screen para h-[100dvh] em MapPage.tsx e App.tsx; blindar useMapPanZoom.ts contra reset ao abrir "
            "teclado virtual), #14 (2.3 e 2.7: suprimir MapHoverTooltip em touch/pointer:coarse e calcular bounding box dinâmico em traceRouteToNode) "
            "e #15 (2.2, 2.5 e 2.6: eliminar colisões de cards fixed em 360x800, expor legenda sob demanda no mobile e garantir alvos >= 44x44px e abas mobile)."
        ),
    },
    {
        "num": "011",
        "default_slug": "011-dinamizacao-dados-hardcoded-producao",
        "wave": "Onda 4",
        "layer": "[BACKEND] + [FRONTEND]",
        "queue_items": ["#16", "#17", "#18", "#19"],
        "debt_refs": ["Seção 3.1", "Seção 3.2", "Seção 3.3", "Seção 3.4", "Seção 3.5", "Fila #16", "Fila #17", "Fila #18", "Fila #19"],
        "title": "Dinamização de Turmas, Turnos, Variáveis de Ambiente e Coordenadas Espaciais via API/Banco",
        "focus": (
            "Resolver os itens #16 ([FRONTEND] 3.2/3.3: consumir turmas de GET /api/v1/academic/catalog, restringir credenciais demo a import.meta.env.DEV "
            "e parametrizar slots), #17 ([BACKEND] 3.3/3.4: parametrizar shiftScheduler, vigências em America/Sao_Paulo e exigir env seguro em produção), "
            "#18 ([BACKEND] 3.1/3.5: persistir coordenadas SVG reais mapPosition + waypoints e os 11 pontos físicos no PostgreSQL, removendo placeholder "
            "em CrudService.ts) e #19 ([FRONTEND] 3.1: consumir mapPosition e pontos físicos diretamente da API)."
        ),
    },
]


def run_git(cmd_args):
    """Executa comando git na raiz do workspace e retorna CompletedProcess."""
    return subprocess.run(
        ["git"] + cmd_args,
        cwd=str(WORKSPACE_ROOT),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )


def git_has_changes():
    res = run_git(["status", "--porcelain"])
    return bool(res.stdout.strip())


def git_commit_all(message):
    """Adiciona alterações e cria um commit local atômico (sem git push)."""
    if not git_has_changes():
        return False
    run_git(["add", "-A"])
    res = run_git(["commit", "-m", message])
    if res.returncode == 0:
        log(f"[GIT COMMIT] {message}")
        return True
    log(f"[GIT WARN] Falha ao commitar ({res.returncode}): {res.stderr.strip()}")
    return False


def git_rollback_uncommitted():
    """Descarta apenas alterações não comitadas de código/docs da tentativa incompleta atual (preservando .agents/)."""
    if not git_has_changes():
        return
    log("[GIT ROLLBACK] Revertendo alterações não comitadas da etapa interrompida/reprovada...")
    run_git(["checkout", "--", "backend", "frontend", "docs"])
    run_git(["clean", "-fd", "backend", "frontend", "docs"])


def find_spec_dir(spec_num, default_slug):
    """Retorna o diretório existente docs/specs/{num}-* ou o caminho padrão."""
    if SPECS_ROOT.exists():
        matches = sorted(SPECS_ROOT.glob(f"{spec_num}-*"))
        for m in matches:
            if m.is_dir():
                return m
    return SPECS_ROOT / default_slug


def is_spec_closed(spec_dir, spec_num):
    """Verifica se a Spec já foi 100% concluída e baixada no TECH_DEBT.md."""
    spec_file = spec_dir / "SPEC.md"
    tasks_file = spec_dir / "TASKS.md"
    if not (spec_file.exists() and tasks_file.exists()):
        return False
    spec_text = spec_file.read_text(encoding="utf-8", errors="replace")
    tasks_text = tasks_file.read_text(encoding="utf-8", errors="replace")
    tech_debt_text = TECH_DEBT_PATH.read_text(encoding="utf-8", errors="replace") if TECH_DEBT_PATH.exists() else ""

    has_pending_task = bool(re.search(r"^###\s+\[\s\]\s+T\d+", tasks_text, re.MULTILINE))
    has_blocked_task = bool(re.search(r"^###\s+\[!\]\s+T\d+", tasks_text, re.MULTILINE))
    if has_pending_task or has_blocked_task:
        return False

    status_done = ("CONCLUÍDO" in tasks_text or "CONCLUIDO" in tasks_text) and (
        "CONCLUÍDO" in spec_text or "CONCLUIDO" in spec_text
    )
    tech_debt_updated = f"Spec {spec_num}" in tech_debt_text and (
        f"RESOLVIDO (Spec {spec_num})" in tech_debt_text
        or f"pós-Spec {spec_num}" in tech_debt_text
        or f"Spec {spec_num} |" in tech_debt_text
    )
    return status_done and tech_debt_updated


def is_spec_planned_and_approved(spec_dir):
    """Verifica se SPEC.md, PLAN.md e TASKS.md já existem e possuem tarefas estruturadas."""
    spec_file = spec_dir / "SPEC.md"
    plan_file = spec_dir / "PLAN.md"
    tasks_file = spec_dir / "TASKS.md"
    if not (spec_file.exists() and plan_file.exists() and tasks_file.exists()):
        return False
    tasks_text = tasks_file.read_text(encoding="utf-8", errors="replace")
    has_tasks = bool(re.search(r"^###\s+\[[ xX!]\]\s+T\d+", tasks_text, re.MULTILINE))
    return has_tasks


def parse_tasks_from_file(tasks_file):
    """Extrai a lista ordenada de tarefas (T01..Tn) do TASKS.md."""
    if not tasks_file.exists():
        return []
    content = tasks_file.read_text(encoding="utf-8", errors="replace")
    pattern = re.compile(r"^(###\s+\[([ xX!])\]\s+(T\d+)\s+—\s+([^\r\n]+))", re.MULTILINE)
    matches = list(pattern.finditer(content))
    tasks = []
    for idx, m in enumerate(matches):
        start = m.start()
        end = matches[idx + 1].start() if idx + 1 < len(matches) else len(content)
        block = content[start:end].strip()
        commit_match = re.search(r"Mensagem de Commit sugerida:\*\*\s*`([^`]+)`", block)
        checker_match = re.search(r"Checker \(Validação\):\*\*\s*`([^`]+)`", block)
        tasks.append({
            "id": m.group(3).strip(),
            "state": m.group(2).strip().lower(),  # '' (pending), 'x' (done), '!' (blocked)
            "title": m.group(4).strip(),
            "block": block,
            "commit_msg": commit_match.group(1).strip() if commit_match else "",
            "checker": checker_match.group(1).strip() if checker_match else "",
        })
    return tasks


def update_task_state_in_file(tasks_file, task_id, new_state_char, note=None):
    """Atualiza ### [ ] T0n para ### [x] T0n ou ### [!] T0n no TASKS.md."""
    content = tasks_file.read_text(encoding="utf-8", errors="replace")
    pattern = re.compile(rf"^(###\s+\[)[ xX!](\]\s+{re.escape(task_id)}\b[^\r\n]*)", re.MULTILINE)
    updated = pattern.sub(rf"\g<1>{new_state_char}\g<2>", content, count=1)
    if note and new_state_char == "!":
        updated += f"\n\n> **[CIRCUIT BREAKER - {task_id}]:** {note}\n"
    tasks_file.write_text(updated, encoding="utf-8")


def mark_spec_approved_in_files(spec_dir):
    """Garante que SPEC.md, PLAN.md e TASKS.md reflitam aprovação pelo Auto-Grill."""
    for fname, label in [("SPEC.md", "APROVADA"), ("PLAN.md", "APROVADO")]:
        fpath = spec_dir / fname
        if fpath.exists():
            txt = fpath.read_text(encoding="utf-8", errors="replace")
            txt = re.sub(r"(-\s+\*\*Status:\*\*\s*)(RASCUNHO|AGUARDANDO APROVAÇÃO)", rf"\g<1>{label}", txt)
            fpath.write_text(txt, encoding="utf-8")
    tasks_file = spec_dir / "TASKS.md"
    if tasks_file.exists():
        txt = tasks_file.read_text(encoding="utf-8", errors="replace")
        txt = re.sub(r"(-\s+\*\*Status Global:\*\*\s*)AGUARDANDO APROVAÇÃO", r"\g<1>EM EXECUÇÃO", txt)
        tasks_file.write_text(txt, encoding="utf-8")


# ============================================================================
# DEFINIÇÃO DOS SCHEMAS DOS AGENTES
# ============================================================================

PLANNER_SCHEMA = {
    "type": "object",
    "properties": {
        "spec_dir": {"type": "string", "description": "Caminho relativo da pasta da Spec (ex: docs/specs/006-...)"},
        "tasks_count": {"type": "integer"},
        "requires_new_dependency": {"type": "boolean"},
        "blocking_ambiguity": {"type": "string", "description": "Vazio se não houver ambiguidade bloqueante"},
        "summary": {"type": "string"},
    },
    "required": ["spec_dir", "tasks_count", "requires_new_dependency", "blocking_ambiguity", "summary"],
}

CRITIC_SCHEMA = {
    "type": "object",
    "properties": {
        "decision": {
            "type": "string",
            "enum": ["APPROVED", "REVISE", "BLOCKED_HUMAN_REQUIRED"],
        },
        "issues": {"type": "array", "items": {"type": "string"}},
        "feedback_for_planner": {"type": "string"},
    },
    "required": ["decision", "issues", "feedback_for_planner"],
}

IMPLEMENTER_SCHEMA = {
    "type": "object",
    "properties": {
        "modified_files": {"type": "array", "items": {"type": "string"}},
        "tsc_passed": {"type": "boolean"},
        "implementation_summary": {"type": "string"},
    },
    "required": ["modified_files", "tsc_passed", "implementation_summary"],
}

TESTER_SCHEMA = {
    "type": "object",
    "properties": {
        "passed": {"type": "boolean"},
        "checker_output_summary": {"type": "string"},
        "line_count_violations": {"type": "array", "items": {"type": "string"}},
        "forbidden_files_touched": {"type": "array", "items": {"type": "string"}},
        "failure_root_cause": {"type": "string"},
        "commit_message": {"type": "string"},
    },
    "required": [
        "passed",
        "checker_output_summary",
        "line_count_violations",
        "forbidden_files_touched",
        "failure_root_cause",
        "commit_message",
    ],
}

CLOSER_SCHEMA = {
    "type": "object",
    "properties": {
        "closed_successfully": {"type": "boolean"},
        "resolved_debt_ids": {"type": "array", "items": {"type": "string"}},
        "summary": {"type": "string"},
        "commit_message": {"type": "string"},
    },
    "required": ["closed_successfully", "resolved_debt_ids", "summary", "commit_message"],
}


# ============================================================================
# FUNÇÕES DE ORQUESTRAÇÃO POR ETAPA
# ============================================================================

async def ensure_spec_planned_and_approved(spec_meta):
    """Gera SPEC.md, PLAN.md e TASKS.md via Planner e valida via Critic (Auto-Grill)."""
    spec_num = spec_meta["num"]
    spec_dir = find_spec_dir(spec_num, spec_meta["default_slug"])
    rel_spec_dir = spec_dir.relative_to(WORKSPACE_ROOT).as_posix()

    if is_spec_planned_and_approved(spec_dir):
        log(f"[RESUME] Spec {spec_num} já possui SPEC.md, PLAN.md e TASKS.md em '{rel_spec_dir}'. Pulando planejamento.")
        return spec_dir, True

    phase(f"Spec {spec_num} — Planejamento & Auto-Grill")
    critic_feedback = ""

    for rev in range(MAX_CRITIC_REVISIONS + 1):
        rev_label = f" (Revisão {rev})" if rev > 0 else ""
        log(f"[PLANNER] Gerando artefatos da Spec {spec_num}{rev_label} em '{rel_spec_dir}'...")

        planner_prompt = f"""Você é o **Agente Planejador (Spec Architect)** do UNIFIO Occupancy System.
Sua missão é elaborar os 3 artefatos formais da **Spec {spec_num} — {spec_meta["title"]}** na pasta `{rel_spec_dir}/`:
1. `{rel_spec_dir}/SPEC.md`
2. `{rel_spec_dir}/PLAN.md`
3. `{rel_spec_dir}/TASKS.md`

### Contexto Obrigatório
1. Leia `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/DOMAIN.md`, `docs/TECH_DEBT.md` e `.agents/skills/spec-driven-workflow/SKILL.md`.
2. Leia os templates em `docs/specs/_TEMPLATE/` (`SPEC.md`, `PLAN.md`, `TASKS.md`).
3. Esta Spec cobre a **{spec_meta["wave"]}** ({spec_meta["layer"]}), itens da Fila Ordenada: **{", ".join(spec_meta["queue_items"])}** (Referências no `TECH_DEBT.md`: `{", ".join(spec_meta["debt_refs"])}`).
4. **Escopo Técnico desta Spec:** {spec_meta["focus"]}

### Regras Estritas de Planejamento
- Inspecione no código-fonte real TODOS os arquivos citados antes de escrever o `PLAN.md` e o `TASKS.md`.
- Preencha no cabeçalho do `SPEC.md`: `- **Débitos Alvo (`TECH_DEBT.md`):** {", ".join(spec_meta["debt_refs"])}`.
- Defina Critérios de Aceitação (`CA-01`, `CA-02`...) no formato `Dado ... / Quando ... / Então ...`, especificando fuso `America/Sao_Paulo` (`RN12`) e viewports `360x800` / `1366x768` quando aplicável.
- **Zero Dados Fakes:** use apenas entidades reais do seed oficial (`backend/prisma/seed/`).
- No `TASKS.md`, crie tarefas atômicas usando exatamente o cabeçalho `### [ ] T01 — [BACKEND] Título...` ou `### [ ] T01 — [FRONTEND] Título...` (nunca misture `backend/**` e `frontend/**` na mesma tarefa).
- Nenhum arquivo de componente/view/submódulo novo ou refatorado pode ultrapassar **200 linhas físicas** (`AGENTS.md` Regra 2).
- **NÃO edite nenhum arquivo `.ts` ou `.tsx` agora!** Crie/edite apenas `{rel_spec_dir}/SPEC.md`, `{rel_spec_dir}/PLAN.md` e `{rel_spec_dir}/TASKS.md`.
{f"### CORREÇÕES EXIGIDAS PELO AGENTE CRÍTICO (AUTO-GRILL):{chr(10)}{critic_feedback}" if critic_feedback else ""}
"""
        planner_res = await agent(
            planner_prompt,
            schema=PLANNER_SCHEMA,
            role=f"Planner Spec {spec_num}{rev_label}",
            type_name=AGENT_TYPE,
            model=PLANNER_MODEL,
        )

        if planner_res.get("requires_new_dependency") or planner_res.get("blocking_ambiguity"):
            reason = planner_res.get("blocking_ambiguity") or "A Spec requer aprovação de nova dependência no package.json."
            log(f"[STOP GATE] Spec {spec_num} pausada para decisão humana: {reason}")
            return spec_dir, False

        log(f"[CRITIC] Auditando Spec {spec_num}{rev_label} (Auto-Grill Adversarial)...")
        critic_prompt = f"""Você é o **Agente Crítico Adversarial (Auto-Grill Gatekeeper)** do UNIFIO Occupancy System.
Você substitui a revisão manual humana para validar se a **Spec {spec_num}** em `{rel_spec_dir}/` (`SPEC.md`, `PLAN.md`, `TASKS.md`) está 100% pronta e segura para execução autônoma.

### Checklist de Auditoria Obrigatória
Leia `{rel_spec_dir}/SPEC.md`, `{rel_spec_dir}/PLAN.md`, `{rel_spec_dir}/TASKS.md`, `AGENTS.md` e `docs/TECH_DEBT.md` e verifique no código real:
1. Todos os arquivos, funções, linhas e rotas citados em `PLAN.md` e `TASKS.md` realmente existem no repositório?
2. Todos os débitos da fila `{", ".join(spec_meta["queue_items"])}` ({", ".join(spec_meta["debt_refs"])}) estão integralmente cobertos pelas tarefas `T01..Tn` e pelos `CA-01..N`?
3. O cabeçalho `- **Débitos Alvo (`TECH_DEBT.md`):**` está preenchido corretamente no `SPEC.md`?
4. Cada tarefa no `TASKS.md` segue o formato `### [ ] T01 — [CAMADA] Título` com `Arquivos permitidos`, `Arquivos proibidos`, `Checker (Validação)` e `Mensagem de Commit sugerida`?
5. Nenhuma tarefa mistura `backend/**` e `frontend/**` ao mesmo tempo?
6. O plano garante que nenhum componente, view ou submódulo novo/refatorado ultrapasse **200 linhas físicas** (`AGENTS.md` Regra 2)?
7. Zero dependências novas em `package.json` sem aprovação (`AGENTS.md` Regra 4), zero dados fakes, preservação de retrocompatibilidade de API/Socket e fuso `America/Sao_Paulo` (`RN12`)?

- Se estiver tudo sólido e pronto para codificar, retorne `decision: "APPROVED"`.
- Se houver falhas corrigíveis pelo Planner nos arquivos da Spec, retorne `decision: "REVISE"` com instruções diretas em `feedback_for_planner`.
- Se exigir nova biblioteca em `package.json` ou decisão humana intransponível, retorne `decision: "BLOCKED_HUMAN_REQUIRED"`.
**Não edite arquivos de código.**
"""
        critic_res = await agent(
            critic_prompt,
            schema=CRITIC_SCHEMA,
            role=f"Critic Spec {spec_num}{rev_label}",
            type_name=AGENT_TYPE,
            model=CRITIC_MODEL,
        )

        decision = critic_res.get("decision", "REVISE")
        if decision == "APPROVED":
            log(f"[AUTO-GRILL APPROVED] Spec {spec_num} aprovada pelo Agente Crítico!")
            mark_spec_approved_in_files(spec_dir)
            git_commit_all(f"docs(spec): adiciona SPEC, PLAN e TASKS aprovados para Spec {spec_num}")
            return spec_dir, True

        if decision == "BLOCKED_HUMAN_REQUIRED":
            log(f"[STOP GATE] Critic bloqueou Spec {spec_num} para revisão humana: {critic_res.get('feedback_for_planner')}")
            return spec_dir, False

        critic_feedback = critic_res.get("feedback_for_planner", "") or "\n".join(critic_res.get("issues", []))
        log(f"[AUTO-GRILL REVISE] Critic solicitou ajustes na Spec {spec_num}: {critic_feedback}")

    log(f"[STOP GATE] Spec {spec_num} não atingiu consenso após {MAX_CRITIC_REVISIONS + 1} tentativas. Pausando para revisão humana.")
    return spec_dir, False


async def execute_single_task(spec_meta, spec_dir, task):
    """Executa uma tarefa atômica T0n com dupla Implementer (inherit) + Tester (flash) e até 3 retries."""
    spec_num = spec_meta["num"]
    task_id = task["id"]
    rel_spec_dir = spec_dir.relative_to(WORKSPACE_ROOT).as_posix()
    tasks_file = spec_dir / "TASKS.md"
    last_failure_feedback = ""

    for attempt in range(1, MAX_TASK_RETRIES + 1):
        attempt_label = f" (Tentativa {attempt}/{MAX_TASK_RETRIES})"
        log(f"[TASK {task_id}] Iniciando implementação da Spec {spec_num} — {task['title']}{attempt_label}...")

        implementer_prompt = f"""Você é o **Agente Implementador Cirúrgico (Implementer)** do UNIFIO Occupancy System.
Você deve implementar **exclusivamente** a tarefa **{task_id}** da **Spec {spec_num}** (`{rel_spec_dir}/TASKS.md`).

### Contexto da Spec
- Spec: `{rel_spec_dir}/SPEC.md`
- Plano Arquitetural: `{rel_spec_dir}/PLAN.md`
- Regras Globais: `AGENTS.md` e `docs/DOMAIN.md`

### Tarefa Atual ({task_id})
```markdown
{task["block"]}
```
{f"### FALHA REPORTADA PELO AGENTE TESTER NA TENTATIVA ANTERIOR (CORRIJA A CAUSA RAIZ):{chr(10)}{last_failure_feedback}" if last_failure_feedback else ""}

### Regras Invioláveis de Implementação
1. Edite **APENAS** os caminhos listados em `Arquivos permitidos` da tarefa {task_id}.
2. **NUNCA** edite arquivos listados em `Arquivos proibidos`, nem altere `TASKS.md` ou `TECH_DEBT.md` (o Orquestrador/Tester fará isso).
3. **NUNCA** execute `git commit`, `git reset` ou `git push`.
4. Respeite estritamente o limite de **200 linhas físicas** por componente/view/submódulo criado ou refatorado (`AGENTS.md` Regra 2), fuso `America/Sao_Paulo` (`RN12`), mobile-first (`100dvh`, toque `>= 44px`, sem `hover` exclusivo) e **Zero Dados Fakes**.
5. Ao terminar a edição, execute a checagem de tipos (`npx tsc --noEmit` na camada correspondente) para garantir compilação limpa antes de entregar ao Tester.
"""
        await agent(
            implementer_prompt,
            schema=IMPLEMENTER_SCHEMA,
            role=f"Implementer Spec {spec_num} {task_id} (#{attempt})",
            type_name=AGENT_TYPE,
            model=IMPLEMENTER_MODEL,
        )

        log(f"[TESTER {task_id}] Auditando implementação, limite de 200 linhas e rodando suíte de testes...")
        tester_prompt = f"""Você é o **Agente Verificador e QA Independente (Tester)** do UNIFIO Occupancy System.
Um Agente Implementador acabou de codificar a tarefa **{task_id}** da **Spec {spec_num}** (`{rel_spec_dir}/TASKS.md`).
Sua função é auditar com rigor cético se a entrega cumpre 100% dos requisitos antes de permitir o avanço.

### Definição da Tarefa ({task_id})
```markdown
{task["block"]}
```

### Protocolo de Verificação Obrigatória (Execute no PowerShell)
1. **Auditoria de Escopo (`git status --porcelain` / `git diff --name-only`):**
   - Verifique se apenas `Arquivos permitidos` foram modificados/criados e se nenhum `Arquivo proibido` foi tocado.
2. **Auditoria do Limite de 200 Linhas (`AGENTS.md` Regra 2):**
   - Para todo arquivo `.ts` ou `.tsx` criado ou refatorado nesta tarefa, meça no PowerShell:
     `(Get-Content <arquivo>).Count`
   - Componentes, views e novos submódulos extraídos devem ter `<= 200` linhas físicas.
3. **Auditoria de Qualidade dos Testes e Critérios de Aceitação (`CAs atendidos`):**
   - Verifique se os testes cobrem genuinamente os CAs da tarefa usando dados reais do seed UNIFIO (sem `.skip`, sem `.todo`, sem mocks falsos que burlem a regra). Se a tarefa permite criar/atualizar arquivo `.spec.ts` e faltar asserção para algum CA da tarefa, complemente o teste dentro dos `Arquivos permitidos`.
4. **Execução do Checker Determinístico:**
   - Execute no PowerShell o comando exato de `Checker (Validação)` da tarefa:
     `{task["checker"] or "cd backend; npx tsc --noEmit; npm test"}`
5. **NÃO faça `git commit` e NÃO edite `TASKS.md`** (o Orquestrador Python atualizará o `TASKS.md` e fará o commit assim que você retornar `passed: true`).

Retorne `passed: true` SOMENTE se o Checker retornar exit code `0`, zero arquivos proibidos tiverem sido tocados e zero violações do limite de 200 linhas existirem. Caso contrário, retorne `passed: false` detalhando o erro exato em `failure_root_cause`.
"""
        tester_res = await agent(
            tester_prompt,
            schema=TESTER_SCHEMA,
            role=f"Tester Spec {spec_num} {task_id} (#{attempt})",
            type_name=AGENT_TYPE,
            model=TESTER_MODEL,
        )

        if tester_res.get("passed"):
            update_task_state_in_file(tasks_file, task_id, "x")
            commit_msg = (
                task["commit_msg"]
                or tester_res.get("commit_message")
                or f"feat(spec-{spec_num}): conclui tarefa {task_id}"
            )
            git_commit_all(commit_msg)
            log(f"[TASK {task_id} PASS] Aprovada pelo Tester e comitada localmente ({commit_msg}).")
            return True

        violations = tester_res.get("line_count_violations") or []
        forbidden = tester_res.get("forbidden_files_touched") or []
        root_cause = tester_res.get("failure_root_cause") or tester_res.get("checker_output_summary") or "Falha no Checker"
        last_failure_feedback = (
            f"- Causa raiz: {root_cause}\n"
            f"- Violações de 200 linhas: {violations}\n"
            f"- Arquivos proibidos tocados: {forbidden}\n"
            f"- Resumo do Checker: {tester_res.get('checker_output_summary', '')}"
        )
        log(f"[TASK {task_id} RETRY] Reprovada pelo Tester na tentativa {attempt}/{MAX_TASK_RETRIES}: {root_cause}")

        if forbidden:
            git_rollback_uncommitted()

    # Circuit Breaker acionado após 3 falhas consecutivas
    log(f"[CIRCUIT BREAKER] Tarefa {task_id} da Spec {spec_num} falhou após {MAX_TASK_RETRIES} tentativas!")
    git_rollback_uncommitted()
    update_task_state_in_file(tasks_file, task_id, "!", note=last_failure_feedback.replace("\n", " | "))
    git_commit_all(f"docs(spec-{spec_num}): registra circuit breaker [!] na tarefa {task_id}")
    return False


async def close_spec_and_update_tech_debt(spec_meta, spec_dir):
    """Executa o Passo 6 — CLOSE do loop-executor via Agente Closer (model: flash)."""
    spec_num = spec_meta["num"]
    rel_spec_dir = spec_dir.relative_to(WORKSPACE_ROOT).as_posix()

    phase(f"Spec {spec_num} — Fechamento & Baixa no TECH_DEBT.md")
    log(f"[CLOSER] Executando Passo 6 — CLOSE para a Spec {spec_num}...")

    closer_prompt = f"""Você é o **Agente Finalizador de Governança (Closer)** do UNIFIO Occupancy System.
Todas as tarefas da **Spec {spec_num} — {spec_meta["title"]}** em `{rel_spec_dir}/TASKS.md` foram concluídas com `[x]`.
Execute agora rigorosamente o **Passo 6 — CLOSE (Fechamento da Spec e Sincronização Obrigatória do `TECH_DEBT.md`)** definido em `.agents/skills/loop-executor/SKILL.md`:

1. **Fechamento dos Artefatos da Spec (`{rel_spec_dir}/`):**
   - Atualize `Status: CONCLUÍDO` em `{rel_spec_dir}/SPEC.md` e `{rel_spec_dir}/PLAN.md`.
   - Atualize `Status Global: CONCLUÍDO` em `{rel_spec_dir}/TASKS.md`.
2. **Auditoria PowerShell de Contagem de Linhas:**
   - Leia `- **Débitos Alvo (`TECH_DEBT.md`):**` em `{rel_spec_dir}/SPEC.md` ({", ".join(spec_meta["debt_refs"])}).
   - Meça no PowerShell as linhas físicas e não-vazias de todos os arquivos refatorados ou criados nesta Spec.
3. **Atualização Ponta a Ponta de `docs/TECH_DEBT.md`:**
   - Atualize o cabeçalho de escopo na linha 3 de `docs/TECH_DEBT.md` para incluir `Spec {spec_num}`;
   - **Seção 1:** Se arquivos da tabela `> 200` linhas foram refatorados para `<= 200` linhas físicas, mova-os para `### Itens Resolvidos Recentemente` com `- **✅ RESOLVIDO (Spec {spec_num}) — `caminho`:** ...` (listando métricas antes -> depois e submódulos criados com contagens reais), renumere a tabela de arquivos ativos `> 200` linhas e sincronize as referências `1.#N` na Seção 5;
   - **Seções 1.1, 2, 3 e 4:** Marque os itens/subitens resolvidos por esta Spec (`{", ".join(spec_meta["debt_refs"])}`) com `✅ RESOLVIDO (Spec {spec_num})` (ou `✅ PARCIALMENTE RESOLVIDO (Spec {spec_num})` se aplicável);
   - **Seção 5 (Fila Ordenada `#01` a `#19`, Histórico de Specs Concluídas e Mapa de Specs):** Marque os itens `{", ".join(spec_meta["queue_items"])}` como `✅ RESOLVIDO (Spec {spec_num})` e adicione a `Spec {spec_num}` na tabela `Histórico de Specs Concluídas`.
4. **Verificação Final de Sanidade:**
   - Rode `cd backend; npx tsc --noEmit; npm test` e `cd frontend; npx tsc --noEmit; npm test` no PowerShell para confirmar que o repositório permanece 100% verde.
5. **NÃO execute `git commit`** (o Orquestrador Python fará o commit atômico logo após sua resposta).
"""
    closer_res = await agent(
        closer_prompt,
        schema=CLOSER_SCHEMA,
        role=f"Closer Spec {spec_num}",
        type_name=AGENT_TYPE,
        model=CLOSER_MODEL,
    )

    if not closer_res.get("closed_successfully"):
        log(f"[CLOSER WARN] Closer reportou pendência ao fechar Spec {spec_num}: {closer_res.get('summary')}")
        return False

    commit_msg = (
        closer_res.get("commit_message")
        or f"docs(tech-debt): conclui Spec {spec_num} e da baixa nos debitos {', '.join(spec_meta['queue_items'])}"
    )
    git_commit_all(commit_msg)
    log(f"[SPEC {spec_num} CONCLUÍDA] Baixa registrada em docs/TECH_DEBT.md ({commit_msg}).")
    return True


# ============================================================================
# LOOP PRINCIPAL (META-LOOP SOBRE O ROADMAP DE SPECS 006 A 011)
# ============================================================================

async def main():
    phase("Inicialização do Orquestrador")
    log(
        f"Iniciando Auto Tech-Debt Loop | Workspace: {WORKSPACE_ROOT.name} | "
        f"max_specs={MAX_SPECS}, max_tasks={MAX_TASKS}, target_spec={TARGET_SPEC or 'TODAS (006..011)'}"
    )
    log(
        f"Modelos configurados -> Planner: {PLANNER_MODEL} | Critic: {CRITIC_MODEL} | "
        f"Implementer: {IMPLEMENTER_MODEL} | Tester: {TESTER_MODEL} | Closer: {CLOSER_MODEL}"
    )

    specs_completed_this_run = 0
    tasks_completed_this_run = 0
    summary_report = []

    try:
        for spec_meta in ROADMAP_SPECS:
            spec_num = spec_meta["num"]
            if TARGET_SPEC and spec_num != str(TARGET_SPEC).zfill(3):
                continue

            if specs_completed_this_run >= MAX_SPECS:
                log(f"[LIMITE DE LOTE] Teto de max_specs={MAX_SPECS} atingido nesta sessão. Encerrando com segurança.")
                break

            spec_dir = find_spec_dir(spec_num, spec_meta["default_slug"])
            if is_spec_closed(spec_dir, spec_num):
                log(f"[SKIP] Spec {spec_num} ({spec_meta['title']}) já consta como CONCLUÍDA. Avançando...")
                continue

            # 1. Planejamento e Auto-Grill (ou Resume se já existir)
            spec_dir, approved = await ensure_spec_planned_and_approved(spec_meta)
            if not approved:
                summary_report.append(f"Spec {spec_num}: PAUSADA no Portão de Planejamento/Auto-Grill.")
                break

            # 2. Execução Tarefa por Tarefa (T01..Tn)
            tasks_file = spec_dir / "TASKS.md"
            tasks = parse_tasks_from_file(tasks_file)
            if not tasks:
                log(f"[ERRO] Nenhuma tarefa encontrada em {tasks_file}. Pausando loop.")
                summary_report.append(f"Spec {spec_num}: ERRO (TASKS.md sem tarefas parseáveis).")
                break

            phase(f"Spec {spec_num} — Execução de Tarefas ({len(tasks)} tarefas)")
            spec_aborted = False

            for task in tasks:
                if task["state"] == "x":
                    log(f"[RESUME] Tarefa {task['id']} da Spec {spec_num} já está [x]. Pulando...")
                    continue

                if task["state"] == "!":
                    if RETRY_BLOCKED:
                        log(f"[RETRY BLOCKED] Resetando tarefa bloqueada {task['id']} para nova tentativa...")
                        update_task_state_in_file(tasks_file, task["id"], " ")
                    else:
                        log(
                            f"[STOPPER] Tarefa {task['id']} da Spec {spec_num} está marcada como [!] (Bloqueada). "
                            "Passe Args={'retry_blocked': True} após revisar ou corrija manualmente."
                        )
                        spec_aborted = True
                        summary_report.append(f"Spec {spec_num}: BLOQUEADA na tarefa {task['id']} [!].")
                        break

                if tasks_completed_this_run >= MAX_TASKS:
                    log(f"[LIMITE DE TAREFAS] Teto de max_tasks={MAX_TASKS} atingido nesta sessão. Pausando com checkpoint limpo.")
                    spec_aborted = True
                    summary_report.append(
                        f"Spec {spec_num}: Pausada por limite max_tasks={MAX_TASKS} antes da tarefa {task['id']}."
                    )
                    break

                ok = await execute_single_task(spec_meta, spec_dir, task)
                if not ok:
                    spec_aborted = True
                    summary_report.append(f"Spec {spec_num}: PARADA pelo Circuit Breaker na tarefa {task['id']}.")
                    break

                tasks_completed_this_run += 1

            if spec_aborted:
                break

            # 3. Todas as tarefas [x] -> Passo 6 CLOSE (Baixa no TECH_DEBT.md)
            closed_ok = await close_spec_and_update_tech_debt(spec_meta, spec_dir)
            if not closed_ok:
                summary_report.append(f"Spec {spec_num}: Tarefas concluídas, mas requer revisão no fechamento (CLOSE).")
                break

            specs_completed_this_run += 1
            summary_report.append(
                f"Spec {spec_num} ({', '.join(spec_meta['queue_items'])}): 100% CONCLUÍDA e baixada no TECH_DEBT.md."
            )

    except Exception as exc:
        # Captura fim de cota (Quota Exhausted), cancelamento ou erro inesperado de runtime
        log(f"[PAUSA DE SEGURANÇA / LIMITE DE USO] Execução interrompida: {exc}")
        git_rollback_uncommitted()
        summary_report.append(
            f"Interrupção segura ({type(exc).__name__}): alterações incompletas revertidas; "
            "progresso anterior preservado em commits locais. Rode o workflow novamente para retomar (resume)."
        )

    phase("Resumo Final da Sessão")
    final_msg = (
        f"Specs concluídas nesta rodada: {specs_completed_this_run} | "
        f"Tarefas atômicas concluídas nesta rodada: {tasks_completed_this_run}\n"
        + "\n".join(f"- {line}" for line in summary_report)
    )
    log(final_msg)
    print(final_msg)


await main()
