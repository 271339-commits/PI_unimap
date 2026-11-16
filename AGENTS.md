# Diretrizes de Engenharia - Sistema de Visualização Acadêmica

## Visão do Produto
Sistema web interativo para visualização espacial de blocos, salas de aula, laboratórios e alocação acadêmica da faculdade, com foco crítico em usabilidade mobile (alunos consultando em movimento) e desktop (gestão/coordenação).

## Documentação de Referência (Leitura Obrigatória)
Antes de planejar alterações estruturais, consulte:
- `docs/ARCHITECTURE.md` para padrões de pastas e stack.
- `docs/DOMAIN.md` para o modelo de dados de Blocos, Salas e Horários.
- `docs/TECH_DEBT.md` para auditoria de dívida técnica, arquivos >200 linhas e bugs conhecidos (sempre corrigir bugs antes de refatorar).
- `docs/specs/` para especificações ativas (`SPEC.md`, `PLAN.md`, `TASKS.md`) do fluxo Spec-Driven Development.

## Regras de Ouro de Arquitetura e Código
1. **Separação Estrita (Dados vs. Visualização):** Componentes visuais do mapa/blocos NUNCA devem conter dados fixos (hardcoded) ou lógica complexa de filtragem. Dados devem vir de hooks/services ou camada de estado isolada.
2. **Limite de Tamanho de Componente:** Nenhum arquivo de componente ou view deve ultrapassar 200 linhas. Se crescer além disso, extraia subcomponentes (ex: separar `CampusMap`, `BlockCard`, `ClassroomModal`, `SearchFilter`).
3. **Mobile-First e Touch-Friendly:** 
   - Todo elemento clicável no mapa (blocos, salas, pinos) deve ter área de toque mínima adequada para telas de smartphone e funcionar perfeitamente sem depender de `hover` (mouse).
   - Layouts em tela cheia (full-screen map) devem tratar corretamente `overflow`, zoom/pan e barras de navegação mobile (`100dvh` em vez de `100vh` para evitar cortes no navegador do celular).
4. **Proibição de Dependências Surpresa:** Nunca instale novas bibliotecas no `package.json` / `composer.json` sem solicitar aprovação antes.

## Fluxo de Trabalho do Agente (Agent Loop)
- **Passo 1:** Antes de escrever código para tarefas médias/grandes, apresente um plano curto de quais arquivos serão criados ou modificados.
- **Passo 2:** Faça alterações incrementais. Ao refatorar código existente, mantenha o comportamento funcional idêntico antes de adicionar novas features.
- **Passo 3:** Sempre rode a checagem de build/lint/testes no terminal após editar arquivos para garantir zero erros de sintaxe ou tipagem.

## Comandos do Ambiente

### Checagem de Tipos (Sem Gerar Build)
- Typecheck Back-end: `cd backend && npx tsc --noEmit` (ou `cd backend && npm run typecheck`)
- Typecheck Front-end: `cd frontend && npx tsc --noEmit` (ou `cd frontend && npm run typecheck`)

### Back-end (`backend/package.json`)
- Desenvolvimento (watch): `cd backend && npm run dev` (`tsx watch src/server.ts`)
- Build: `cd backend && npm run build` (`tsc`)
- Produção: `cd backend && npm run start` (`node dist/src/server.js`)
- Prisma Generate: `cd backend && npm run prisma:generate` (`prisma generate`)
- Prisma Migrate (Dev): `cd backend && npm run prisma:migrate` (`prisma migrate dev`)
- Prisma DB Push: `cd backend && npm run prisma:push` (`prisma db push`)
- Prisma Seed: `cd backend && npm run prisma:seed` (`tsx prisma/seed.ts`)
- Prisma Studio: `cd backend && npm run prisma:studio` (`prisma studio`)

### Front-end (`frontend/package.json`)
- Desenvolvimento (Vite): `cd frontend && npm run dev` (`vite`)
- Build de Produção: `cd frontend && npm run build` (`tsc -b && vite build`)
- Preview de Produção: `cd frontend && npm run preview` (`vite preview`)
