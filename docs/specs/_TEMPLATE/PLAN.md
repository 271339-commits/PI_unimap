# PLAN {{NNN}} — {{Título da Funcionalidade ou Correção}}

- **Spec de Referência:** [SPEC.md](./SPEC.md)
- **Status:** AGUARDANDO REVISÃO | APROVADO | EM EXECUÇÃO | CONCLUÍDO
- **Porte da Mudança:** PEQUENO (`<= 3 arquivos`) | MÉDIO/GRANDE

---

## 1. Diagnóstico da Área Afetada (Verificado no Código)
- {{Descreva como o código atual funciona citando `caminho:linha`.}}
- **Colisão com `TECH_DEBT.md`:** {{Informe se toca em algum bug `4.1`–`4.6` ou arquivo `> 200` linhas.}}

## 2. Abordagem Escolhida e Alternativas
- {{Resumo em até 5 linhas da solução e justificativa de retrocompatibilidade de API/Socket.IO.}}

## 3. Mapa de Arquivos Afetados

| Caminho | Camada | Linhas Atuais -> Estimadas | Ação | O que muda e por quê |
| :--- | :--- | :---: | :---: | :--- |
| `caminho/arquivo.ts` | Backend / Frontend | `X -> Y` | Criar / Modificar | {{Descrição objetiva}} |

## 4. Impacto em Schema, Contratos, Dependências e Infra
- **Prisma (`schema.prisma` / `seed.ts`):** {{Sem alterações | Detalhar uso de `prisma db push` e rollback manual}}
- **API `/api/v1/*` & Socket.IO (`occupancy:updated`):** {{Impacto em DTOs e invalidação de cache TanStack Query}}
- **Novas Dependências (`AGENTS.md` Regra 4):** {{Nenhuma | Listar pacote, versão e solicitar aprovação explícita}}
- **Deploy (`Dockerfile`, `docker-compose.yml`, `nginx.conf`):** {{Sem alterações | Detalhar impacto}}

## 5. Estratégia de Verificação (Por Critério de Aceitação)

| CA | Tipo de Verificação | Comando / Roteiro Exato | O que será validado |
| :--- | :--- | :--- | :--- |
| CA-01 | Typecheck / Teste / Browser | `cd backend; npx tsc --noEmit; npm test` | {{Asserção esperada}} |

## 6. Riscos e Plano de Rollback

| Risco | Probabilidade | Impacto | Mitigação |
| :--- | :---: | :---: | :--- |
| {{Risco}} | Baixa / Média | Alto / Médio | {{Mitigação}} |

- **Rollback:** {{Passos exatos para desfazer commits, arquivos ou schema manualmente.}}

---

## 7. Revisão Crítica Adversarial (Auditoria Pré-Execução)
- [ ] Todos os arquivos, símbolos e rotas citados foram verificados no código real?
- [ ] Todos os arquivos consumidores/importadores foram incluídos no mapa?
- [ ] Respeita `AGENTS.md` (<= 200 linhas, sem dados fixos na view, touch `>= 44px`, `100dvh`, sem dependências surpresa)?
- [ ] Respeita `DOMAIN.md` (`RN01–RN12`, fuso `America/Sao_Paulo`, status efêmero)?
- [ ] Nível de Confiança: `ALTA | MÉDIA | BAIXA`
