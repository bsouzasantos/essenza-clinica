# Essenza V18.4 — Pendências e alertas

## Escopo
A Central de Operações e a tela inicial usam a mesma projeção de leitura dos dados fictícios locais. Nenhuma tabela, integração, biblioteca externa, autenticação, envio de mensagem ou alteração de regra de conclusão foi adicionada.

## Contagem e classificação
- Clínica: requisitos ainda não registrados em sessões em andamento ou pausadas; se todos estiverem completos, a confirmação/reconfirmação final é um item separado. Sessões concluídas não geram bloqueios.
- Termos: uma ação por atendimento com a lista dos termos não arquivados, contando cada requisito uma vez.
- Recebimentos: uma ação por atendimento/venda com saldo aberto; parcelas não multiplicam a dívida. Conta a pagar segue a mesma regra de uma dívida por ação.
- Portal: cada pedido não concluído/não recusado é uma ação. Data desejada não equivale a vencimento.
- Estoque: uma ação por produto e destinação, agrupando reposição, vencidos e lotes que vencem em até 45 dias.
- Comunicação: mensagens sugeridas com preparo previsto até hoje e textos copiados ainda não marcados como enviados. Envio e dispensa removem o alerta.
- Histórico: atendimento concluído sem preço antigo é sinal para consulta, nunca preenchido retroativamente pelo sistema.

Um item pode representar um requisito clínico ou termo; uma ação agrupa itens do mesmo registro quando apropriado. A interface informa ambas as quantidades. Prioridade alta significa atenção operacional (termos após a conclusão, dívida vencida/vencendo hoje, falta de saldo, lotes vencidos e contatos com prazo atingido), não classificação de urgência clínica. Consulta histórica tem prioridade informativa. Nenhum vencimento é inventado: parcelas usam o próximo vencimento não quitado, despesas usam seu vencimento quando não parceladas, estoque usa a validade mais próxima, contatos usam a data de preparo prevista.

## Navegação e experiência
Filtros combináveis de categoria, prioridade, prazo e busca reaproveitam a busca existente. Ações abrem o atendimento, documentação vinculada, modal financeiro, pedido do portal, produto/canal ou mensagem correspondente. A tela inicial possui somente um resumo de pendências. No atendimento, a contagem inicial e a atualização por edição compartilham a mesma função; mobile e desktop exibem clínica e administração separadamente. Termos e recebimentos permanecem opcionais para finalizar o atendimento.

## Validação
Regenerar a prévia e executar `npm run check`. Os testes novos validam projeção sem mutação, totais e agrupamento, conclusão sem complementos, parcelas e baixas, estoque, portal, comunicação, histórico, filtros e ações do HTML interativo através de execução em VM. A VM não substitui renderização visual real: revisar a prévia no celular e desktop. Não foi implementado descarte de lote; o alerta encaminha à consulta do produto.
