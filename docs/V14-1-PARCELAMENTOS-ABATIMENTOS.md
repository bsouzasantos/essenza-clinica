# Essenza V14.1 — Parcelamentos e abatimentos de dívida

## Cenários cobertos

**Clientes:**
- Venda de produtos ou atendimento clínico com saldo a receber pode originar um acordo de 1 a 36 parcelas.
- No Financeiro > A receber, escolha "Parcelar", informe a quantidade e o primeiro vencimento.
- Ao registrar qualquer pagamento parcial (ex.: R$ 20,00), o saldo devedor é reduzido imediatamente.
- O pagamento é distribuído para as parcelas mais antigas; se sobrar dinheiro após uma parcela, avança à seguinte.
- Um pagamento não pode ultrapassar o saldo da dívida. O sistema não quita automaticamente ao criar o acordo.
- Renegociar gera novas parcelas do saldo restante, preservando o acordo anterior como renegociado.

**Compras da clínica junto aos fornecedores:**
- Em Produtos e estoque > Entrada, marque "Registrar também como compra a prazo / parcelada".
- Informe fornecedor fictício, quantidade, lote, custo por unidade, quantidade de parcelas e data do primeiro vencimento.
- Uma única ação registra o lote e cria uma conta a pagar vinculada a ele; em caso de erro, nenhuma das duas é salva.
- Financeiro > A pagar mostra as contas, pagamentos já feitos, saldos e opção "Pagar / abater".
- É possível também cadastrar manualmente uma conta a pagar de materiais, associando um produto existente, com parcelas — isso **não** cria um lote automaticamente.

## Controles de integridade
- Valores em centavos inteiros; soma das parcelas igual ao saldo devido.
- Vencimento mensal com ajuste do último dia do mês.
- Pagamentos parciais não alteram o valor original da dívida, apenas o saldo a pagar/receber.
- Compatibilidade com contas antigas marcadas como pagas: não gerar pagamentos fictícios adicionais.
- Acordo ativo impede editar o valor de procedimento que o originou, evitando divergência.
- Quando há pagamentos prévios, o novo acordo é feito sobre o saldo restante.
- Histórico de acordos renegociados não é apagado.
- Sem juros, multa, indexador, taxas de cartão, taxas bancárias ou crediário regulado.

## Teste rápido
1. Abra Financeiro > A receber e escolha uma dívida fictícia aberta; clique em **Parcelar**.
2. Crie 3 parcelas, depois receba R$ 10,00. A primeira deve aparecer parcialmente paga.
3. Registre novo abatimento e confira distribuição automática pelas parcelas seguintes.
4. Abra **Parcelamentos**, expanda o acordo e confira valores, vencimentos e status.
5. Em **A pagar**, crie conta fictícia de R$ 900 em 3 parcelas. Registre pagamento ao fornecedor de R$ 80. A dívida continuará aberta e a primeira parcela ficará parcialmente paga.
6. Em **Produtos e estoque > Entrada**, marque compra parcelada, informe lote novo, fornecedor, custo e parcelas. Confirme o lançamento único de lote e conta.
7. Confira que os KPIs financeiros mostram **recebido/pago**, não toda a compra parcelada.
8. Em caso de renegociação, confira que o plano anterior permanece visível como histórico.

## Limitações
Protótipo local sem autenticação ou banco. Não usar dados reais, informações de saúde, cobranças reais, contratos efetivos ou valores de fornecedores verdadeiros. A configuração de Supabase ou outra base segue prevista somente para a etapa final.
