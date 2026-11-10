# Sistema de Gerenciamento e Visualização da Ocupação de Ambientes Acadêmicos — UNIFIO

MVP em nível de produção desenvolvido para o curso de **Engenharia de Software** do **Centro Universitário das Faculdades Integradas de Ourinhos (UNIFIO)**.

---

## 1. Arquitetura e Stack Tecnológica

- **Monorepo:** `/backend`, `/frontend`, `/docs` e `docker-compose.yml` na raiz.
- **Backend (`/backend`):** Node.js + TypeScript (`strict: true`), Express, Prisma ORM, PostgreSQL, Socket.IO (tempo real), JWT + bcrypt.
- **Frontend (`/frontend`):** React 18 + Vite + TypeScript, TailwindCSS, Lucide Icons, Socket.IO Client, Axios + TanStack Query.
- **Motor de Ocupação (`OccupancyEngineService` - RN12):**
  - O status físico das salas **nunca é persistido fixamente no banco**; é 100% derivado em tempo de execução no fuso horário `America/Sao_Paulo (UTC-3)` seguindo 6 níveis estritos de precedência:
    1. `INACTIVE` (Cinza `#6b7280`) — Ambiente desativado administrativamente (`RN06`).
    2. `UNUSABLE` (Vermelho `#ef4444`) — Impedimento ativo severidade `UNUSABLE` (`RN07`).
    3. `BLOCKED` (Amarelo `#eab308`) — Impedimento ativo severidade `BLOCKED` (`RN05`).
    4. `OCCUPIED` (Azul `#3b82f6`) — Aula recebida por transferência ativa (`ROOM_TRANSFER` - `RN04`).
    5. `OCCUPIED` (Azul `#3b82f6`) — Aula da grade oficial ativa sem transferência de saída ou cancelamento.
    6. `FREE` (Verde `#22c55e`) — Ambiente livre e disponível no momento (`RN11`).

---

## 2. Como Executar o Projeto

### Passo 1: Banco de Dados PostgreSQL
Suba o container PostgreSQL via Docker Compose (ou aponte o `DATABASE_URL` em `backend/.env` para uma instância PostgreSQL local):
```bash
docker compose up -d
```

### Passo 2: Backend (API REST + Prisma + Seed UNIFIO + Socket.IO)
```bash
cd backend
npm install
npx prisma db push
npm run prisma:seed
npm run dev
```
O servidor Backend iniciará em `http://localhost:3333`.

### Passo 3: Frontend (React + Vite)
Em outro terminal:
```bash
cd frontend
npm install
npm run dev
```
Acesse a interface em `http://localhost:5173`.

---

## 3. Credenciais do Seed Oficial UNIFIO

| Perfil | E-mail | Senha |
| :--- | :--- | :--- |
| **Administrador (Coordenação)** | `coord.es@unifio.edu.br` | `Unifio@2026` |
| **Docente** | `carlos.mendes@unifio.edu.br` | `Unifio@2026` |
| **Docente** | `henrique.almeida@unifio.edu.br` | `Unifio@2026` |
| **Docente** | `eduardo.monteiro@unifio.edu.br` | `Unifio@2026` |
| **Estudante** | `aluno.es@unifio.edu.br` | `Unifio@2026` |

