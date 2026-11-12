---
name: worktrees-backend-frontend
description: Guia e protocolo para trabalhar com duas git worktrees paralelas e isoladas (Frontend e Backend), prevenindo colisões de arquivos, conflitos de portas/banco, quebra de contratos de API e merge hell.
---

# Protocolo de Trabalho com Worktrees Paralelas (Backend & Frontend)

Este protocolo orienta o trabalho simultâneo em **duas git worktrees isoladas** (uma para **Backend** e outra para **Frontend**), garantindo máxima produtividade sem risco de colisões de código, quebra de contratos ou sobreposição de recursos locais.

---

## 1. Princípios Fundamentais

1. **Equilíbrio em 2 Worktrees:**
   - Trabalhar com **duas worktrees** (1 Frontend + 1 Backend) é o ponto de equilíbrio ótimo: permite avanço paralelo sem o caos de disputas de portas, colisão de banco de dados ou saturação de revisões de merge.
2. **Não seguir o `TECH_DEBT.md` linearmente:**
   - O documento `TECH_DEBT.md` é uma **auditoria diagnóstica** (ordenada por tamanho de arquivo e categorias temáticas), **não** um backlog sequencial.
   - Tarefas que tocam os mesmos serviços críticos (ex: `OccupancyEngineService`, `App.tsx`) aparecem em múltiplas seções. Seguir a ordem numérica gera sobreposição destrutiva de código.
3. **Prioridade de Execução (Bugs antes de Refatorações):**
   - Sempre corrija bugs lógicos e de middleware (ex: Seção 4 do `TECH_DEBT.md`) antes de realizar refatorações estruturais profundas (Seção 1).
   - Refatorar código com bugs conhecidos propaga defeitos para os novos submódulos extraídos.

---

## 2. Separação de Escopos Ortogonais (Fronteiras Claras)

As duas worktrees devem operar com **escopos estritamente ortogonais**:

| Worktree | Foco Primário | Escopo Permitido de Arquivos | Arquivos Proibidos |
| :--- | :--- | :--- | :--- |
| **Worktree Frontend** (`frontend-worktree`) | Responsividade mobile, experiência visual, desacoplamento de telas e subcomponentes (`AGENTS.md` - regra de 200 linhas). | `frontend/src/**`<br>`frontend/public/**`<br>`frontend/package.json` | Qualquer arquivo em `backend/**` ou `docs/DOMAIN.md` |
| **Worktree Backend** (`backend-worktree`) | Correção de bugs críticos, validações de domínio, middlewares de erro, resiliência do motor. | `backend/src/**`<br>`backend/prisma/**`<br>`backend/package.json` | Qualquer arquivo em `frontend/**` |

---

## 3. Prevenção de Conflitos e Riscos Críticos

### 3.1. Risco de Colisão de Arquivos-Chave
- **Regra:** Nenhuma worktree deve editar arquivos fora da sua pasta raiz (`frontend/` vs `backend/`).
- Arquivos de configuração compartilhados na raiz do repositório (`docker-compose.yml`, `nginx.conf`, `README.md`) só devem ser alterados na branch principal (`main`) ou após o merge de ambas as frentes.

### 3.2. Risco de Quebra de Contratos (API vs. Frontend)
- **Retrocompatibilidade Obrigatória:** Durante a vigência de worktrees paralelas, o Backend **nunca** deve remover ou renomear campos existentes nos payloads (ex: campos de cor `#22c55e` ou textos de aviso já consumidos pelo frontend).
- **Evolução em Duas Fases:**
  1. *Fase 1 (Backend):* Adicione os novos campos tipados (ex: enums semânticos de status) mantendo os antigos como legados (`@deprecated`).
  2. *Fase 2 (Frontend):* Consuma os novos campos semânticos. A remoção do campo legado só ocorre em um ciclo posterior.

### 3.3. Risco de Recursos Locais (Portas e Banco de Dados)
- **Portas de Rede:**
  - Backend padrão: `PORT=3001`
  - Frontend padrão: `PORT=5173`
  - Se for necessário testar as duas instâncias ativamente ao mesmo tempo, altere a porta no `.env` da branch secundária (ex: `PORT=3002` ou `VITE_PORT=5174`) ou rode apenas a stack necessária na respectiva worktree.
- **Banco de Dados (Prisma & PostgreSQL):**
  - **Atenção:** Ambas as worktrees compartilham a mesma instância do PostgreSQL local.
  - **PROIBIDO** rodar `npx prisma migrate dev --name ...` ou `npx prisma db push` em paralelo sem aviso.
  - Se a worktree de backend alterar o schema do Prisma, conclua a migration e execute `npm run prisma:generate` antes que o frontend dependa de novos dados.

---

## 4. Guia de Operação com Git Worktree

### 4.1. Criando as Duas Worktrees
Execute a partir da raiz do repositório principal:

```powershell
# 1. Garanta que a branch main está atualizada
git checkout main
git pull origin main

# 2. Criar a worktree do Backend (em pasta irmã fora da pasta atual)
git worktree add ../ProjetoIntegrador-backend -b fix/backend-critical-bugs

# 3. Criar a worktree do Frontend (em pasta irmã fora da pasta atual)
git worktree add ../ProjetoIntegrador-frontend -b feat/frontend-mobile-refactor
```

### 4.2. Inicialização de Dependências em Cada Worktree
Cada pasta de worktree possui seus próprios arquivos de trabalho:

```powershell
# Na worktree do Backend:
cd ../ProjetoIntegrador-backend/backend
npm install
npm run prisma:generate

# Na worktree do Frontend:
cd ../ProjetoIntegrador-frontend/frontend
npm install
```

---

## 5. Verificação de Integridade (Typecheck & Build)

Antes de preparar qualquer commit ou merge, rode a verificação estrita em conformidade com o `AGENTS.md`:

### Na Worktree Backend:
```powershell
cd backend
npx tsc --noEmit
```

### Na Worktree Frontend:
```powershell
cd frontend
npx tsc --noEmit
npm run build
```

---

## 6. Estratégia de Merge Sequencial (Anti-Merge Hell)

Nunca tente fazer merge simultâneo de ambas as branches na `main`. Siga rigorosamente a ordem abaixo:

```mermaid
flowchart TD
    A[Worktree Backend Finalizada] --> B[Typecheck Backend: npx tsc --noEmit]
    B --> C[Merge da branch de Backend na main]
    C --> D[Worktree Frontend: git fetch + git rebase main]
    D --> E[Typecheck Frontend: npx tsc --noEmit]
    E --> F[Merge da branch de Frontend na main]
    F --> G[Limpeza das Worktrees com git worktree remove]
```

### Passo a Passo de Merge:

1. **Merge do Backend Primeiro:**
   ```powershell
   cd c:\Users\Usuario\Documents\codes\ProjetoIntegrador
   git checkout main
   git merge --no-ff fix/backend-critical-bugs -m "fix(backend): correções críticas e middlewares"
   cd backend && npx tsc --noEmit
   ```

2. **Rebase do Frontend sobre a `main` atualizada:**
   ```powershell
   cd ../ProjetoIntegrador-frontend
   git fetch origin
   git rebase origin/main
   cd frontend
   npx tsc --noEmit
   ```

3. **Merge do Frontend:**
   ```powershell
   cd c:\Users\Usuario\Documents\codes\ProjetoIntegrador
   git checkout main
   git merge --no-ff feat/frontend-mobile-refactor -m "feat(frontend): responsividade mobile e modularização"
   cd frontend && npx tsc --noEmit
   ```

4. **Desmontagem e Limpeza das Worktrees:**
   ```powershell
   git worktree remove ../ProjetoIntegrador-backend
   git worktree remove ../ProjetoIntegrador-frontend
   git worktree prune
   ```

---

## 7. Checklist de Conclusão do Agente

Antes de liberar as alterações para merge:
- [ ] O escopo de arquivos modificados ficou restrito exclusivamente a `frontend/` ou `backend/`?
- [ ] Nenhum contrato de rota ou DTO existente foi quebrado de forma abrupta?
- [ ] Os tipos TypeScript passaram com zero erros (`npx tsc --noEmit`)?
- [ ] No Frontend: nenhum arquivo de componente ultrapassa o limite de 200 linhas estabelecido no `AGENTS.md`?
- [ ] No Frontend: foram testadas interações por toque (sem dependência de `hover`) e altura `100dvh`?
- [ ] O rebase sobre a `main` foi executado antes do merge final?

