# SPEC {{NNN}} — {{Título da Funcionalidade ou Correção}}

- **Status:** RASCUNHO | APROVADA | CONCLUÍDA
- **Autor / Solicitante:** {{Nome}}
- **Débitos Alvo (`TECH_DEBT.md`):** {{Ex: Seção 1 (#1), Seção 4.1, Fila #04 | Nenhum (Nova Funcionalidade)}}
- **Referências:** [AGENTS.md](../../../AGENTS.md) · [DOMAIN.md](../../DOMAIN.md) · [TECH_DEBT.md](../../TECH_DEBT.md)

---

## 1. Problema e Objetivo
- **Problema atual:** {{Descreva em até 5 linhas o comportamento atual ou gargalo observado no código.}}
- **Objetivo esperado:** {{Resultado mensurável após a mudança.}}
- **Perfis impactados:** `STUDENT` | `PROFESSOR` | `ADMIN`

## 2. Regras de Domínio e Diretrizes Aplicáveis
- **Regras de Negócio (`DOMAIN.md`):** {{Ex: RN01, RN04, RN12 (status efêmero em America/Sao_Paulo)}}
- **Regras de Arquitetura (`AGENTS.md`):**
  - Separação estrita entre dados/serviços e visualização;
  - Limite máximo de `200 linhas` por arquivo de componente/view;
  - Responsividade mobile (`360x800`, toque `>= 44px`, sem depender de `hover`, `100dvh`) e desktop (`1366x768`);
  - Proibição de novas dependências sem aprovação explícita.

## 3. Escopo e Fora de Escopo
### Dentro do escopo
- {{Item 1}}

### Fora do escopo (NÃO alterar)
- {{Item 1}}

## 4. Política de Dados Reais (Zero Fake Data)
- Utilizar exclusivamente entidades, códigos de sala, turmas, disciplinas e horários oficiais do domínio UNIFIO (`backend/prisma/seed.ts`).

## 5. Critérios de Aceitação (Verificáveis)
- **CA-01 — {{Título curto}}:**
  - **Dado** {{contexto inicial, incluindo fuso `America/Sao_Paulo` se envolver data/hora}}
  - **Quando** {{ação executada}}
  - **Então** {{resultado exato e verificável}}
