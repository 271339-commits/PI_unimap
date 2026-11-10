---
name: ui-mapa-responsivo
description: Use sempre que for criar, alterar ou estilizar componentes do mapa do campus, visualização de blocos, salas ou modais de informação.
---

# Padrão de Desenvolvimento para Visualização Espacial e Mapa

Quando modificar a interface de blocos e salas:

1. **Responsividade Dual (Desktop vs. Mobile):**
   - No Desktop: Priorize visão panorâmica dos blocos com painel lateral (drawer/sidebar) ou modal amplo para detalhes das salas.
   - No Mobile: Priorize navegação fluida por toque, filtros acessíveis no topo/base (bottom sheet) e garanta que abrir os detalhes de um bloco não desconfigure o posicionamento do mapa ao fundo.

2. **Estados Visuais Claros:**
   - Toda sala ou bloco deve refletir estados claros via classes utilitárias padronizadas (ex: Livre, Em Aula, Manutenção, Selecionado).
   - Garanta contraste de leitura nos rótulos (labels) dos blocos tanto em telas grandes quanto reduzidas.

3. **Checklist de Verificação antes de concluir:**
   - [ ] O componente funciona sem usar eventos exclusivos de mouse (como `onMouseEnter` sem fallback de clique)?
   - [ ] Os dados exibidos estão tipados/estruturados conforme `docs/DOMAIN.md`?
   - [ ] A visualização foi verificada em proporção mobile (ex: 375x812) e desktop (1440x900)?