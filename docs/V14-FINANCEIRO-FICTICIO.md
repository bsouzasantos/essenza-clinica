# V14 — Financeiro integrado ao atendimento (apenas demonstração)

## Requisito incorporado: valor cobrado por cada procedimento

A etapa **Procedimento** do atendimento contém um cartão **"Procedimentos e valores cobrados"**:
- A profissional seleciona um procedimento realmente realizado, informa a quantidade e o **valor efetivamente cobrado por unidade em reais**.
- O catálogo sugere um preço padrão, que pode ser alterado para aquele atendimento, sem afetar outras sessões nem o preço do catálogo.
- Mais de um procedimento na mesma sessão pode gerar lançamentos separados.
- Caso não haja cobrança, informar explicitamente R$ 0,00, sem impedir o andamento clínico.
- Pelo menos um lançamento deve corresponder ao procedimento principal selecionado em "Procedimento realizado" antes de ir para Finalização. Registros antigos já concluídos não são alterados.
- Para alterar um lançamento incorreto, removê-lo e registrar novamente enquanto a sessão está em andamento, desde que não existam pagamentos que tornariam o saldo negativo.
- Lançamentos de sessões finalizadas não são editáveis no protótipo.

## Financeiro
1. **Visão geral**: lançamentos de procedimentos e produtos no mês, recebimentos informados no mês, valores a receber, despesas quitadas, materiais consumidos e saldo de caixa simples.
2. **A receber**: receitas de atendimentos e vendas de produtos. Recebimento pode ser parcial, com forma de pagamento e data.
3. **A pagar**: lançar despesa por categoria, valor e vencimento, e registrar sua quitação.
4. **Procedimentos**: consultar/alterar preço padrão, sem sobrescrever histórico de cobrança.
5. **Atendimento**: conferir total cobrado, já recebido, saldo pendente e custo registrado de materiais.

### Diferenças essenciais
- **Cobrado / lançado**: valor dos procedimentos efetivamente registrados e das vendas fictícias.
- **Recebido**: pagamentos explicitamente lançados, nunca inferidos da criação da cobrança.
- **Pendente a receber**: cobrança menos pagamentos (de todas as competências).
- **Custo de produtos**: registros de consumo do estoque interno, não receitas.
- **Despesa paga**: conta marcada como quitada, diferente de conta a pagar ainda aberta.
- Saldo de caixa simples = recebimentos lançados menos despesas efetivamente pagas; **não representa lucro fiscal/contábil**.

### Teste manual
1. Procedimentos > altere o preço padrão de Hidratação facial para R$ 150,00.
2. Inicie um atendimento fictício, preencha Avaliação e digitalize termos necessários, avance para Procedimento.
3. Registre Hidratação facial com valor efetivamente cobrado de R$ 120,00; adicione outro procedimento com preço independente.
4. Confira total da sessão e bloqueio de avanço se o procedimento principal ficar sem valor registrado.
5. Lance um pagamento parcial fictício e veja o saldo pendente.
6. Conclua o atendimento clínico. Confira que o saldo a receber permanece aberto, sem obrigar quitação.
7. Financeiro > navegue mês, receba saldo remanescente, lance despesa e confirme quitação.
8. Simule uma venda de produto e observe que ela aparece a receber até lançamento de pagamento.
9. Confira histórico após atualizar o navegador.

### Restrições
Todos os dados são fictícios. Não existe processamento real de pagamentos, banco, nota fiscal, integração contábil, parcelamento financeiro automático ou conciliação bancária. A base (potencial Supabase externo) será implementada **no final**, após revisão dos fluxos e autorização do usuário. Não utilizar dados clínicos reais.
