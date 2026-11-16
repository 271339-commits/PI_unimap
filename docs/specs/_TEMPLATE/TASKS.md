# TASKS {{NNN}} — {{Título da Funcionalidade ou Correção}}

- **Spec:** [SPEC.md](./SPEC.md)
- **Plano:** [PLAN.md](./PLAN.md)
- **Status Global:** AGUARDANDO APROVAÇÃO

---

## Fila de Execução (Loop Engineering)

### [ ] T01 — [BACKEND] {{Título curto da tarefa}}
- **Depende de:** Nenhuma
- **CAs atendidos:** CA-01
- **Arquivos permitidos:** `backend/src/...`
- **Arquivos proibidos:** `frontend/**`
- **O que fazer:** {{Instrução cirúrgica e verificável}}
- **Checker (Validação):** `cd backend; npx tsc --noEmit; npm test`
- **Mensagem de Commit sugerida:** `feat(backend): ...`

### [ ] T02 — [FRONTEND] {{Título curto da tarefa}}
- **Depende de:** T01
- **CAs atendidos:** CA-02
- **Arquivos permitidos:** `frontend/src/...`
- **Arquivos proibidos:** `backend/**`
- **O que fazer:** {{Instrução cirúrgica respeitando limite <= 200 linhas e mobile-first}}
- **Checker (Validação):** `cd frontend; npx tsc --noEmit; npm test; npm run build`
- **Mensagem de Commit sugerida:** `feat(frontend): ...`
