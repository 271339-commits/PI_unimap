---
name: refatoracao-segura
description: Use quando o usuário pedir para organizar, limpar, modularizar ou converter código antigo gerado anteriormente no projeto.
---

# Protocolo de Refatoração Segura (Strangler Fig Pattern)

Nunca reescreva o sistema inteiro de uma vez. Siga estritamente esta sequência:

1. **Isolar os Dados:** Se o componente atual tem listas gigantes de blocos/salas misturadas no HTML/JSX, extraia primeiro esses dados para um arquivo de mock/serviço tipado separado, mantendo a tela funcionando igual.
2. **Quebrar Componentes Monolíticos:** Extraia um subcomponente por vez (ex: tire o Modal de Sala de dentro do arquivo principal do Mapa) e valide se a importação não quebrou o build.
3. **Zero Regressão Visual:** Não altere regras de CSS/layout no mesmo passo em que estiver mudando a arquitetura de estado ou pastas. Faça primeiro a separação lógica, confirme que funciona, e só depois ajuste o visual.