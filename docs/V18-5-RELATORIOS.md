# Essenza V18.5 — Relatórios gerenciais

## Escopo
A nova entrada Relatórios, em Gestão, reutiliza os dados e funções dos módulos existentes. Não cria tabelas persistidas, relatórios materializados, contas, dados reais, APIs ou dependências. As abas usam filtros inclusivos (De/Até) e mês atual/anterior; o mesmo filtro é usado no CSV e na impressão.

## Regras de leitura
- **Atendimentos:** agenda pela data marcada, sessão pela data original; apresenta situação atual de cada registro. Faltas e cancelamentos provêm da agenda. Pacientes distintas excluem sessões canceladas. Procedimento principal dos atendimentos concluídos conta cada sessão uma vez, sem multiplicar procedimentos cobrados. A profissional vem do vínculo da sessão ou, se ausente, do agendamento vinculado à mesma paciente. Sessões sem vínculo têm grupo próprio.
- **Financeiro:** faturamento de origem conforme `financeItems`; recebimentos pela respectiva data, mesmo que a origem seja de outro mês. Saldo a receber é o saldo **atual** das cobranças originadas no período, não um saldo retroativo na data final, e parcelamentos não multiplicam a cobrança. Contas a pagar são filtradas pelo vencimento original; abatimentos e despesas pagas pela data efetiva, inclusive legado sem lançamento duplicado. Movimento líquido de caixa não significa lucro. Sessões antigas sem preço são contadas separadamente e não recebem preço atual.
- **Produtos e estoque:** consumo e venda pela data registrada; custos pelo histórico (consumo gravado e `retailSaleCost`), não preço atual. Custos faltantes são indicados como não disponíveis. Quantidades são por produto/unidade. Movimentos por canal não contam transferência como compra e venda. Posição atual de estoque e lotes vencidos/a vencer em 45 dias não são reconstruídos para datas históricas.
- **Profissional:** agenda, sessões, receitas/recebimentos da sessão e consumos vinculados à sessão respeitam o filtro. Varejo, despesas, fluxo líquido de caixa e estoque geral não são atribuídos a profissionais; essas seções ficam disponíveis com todas selecionadas. Despesas, vendas e consumo sem vínculo não podem ser imputados a uma pessoa por suposição.
- **Datas:** os lançamentos usam o dia já registrado pelos módulos; nenhum prazo ou timestamp é reconstruído. O calendário civil é validado e os extremos são inclusivos.

## Exportação e impressão
CSV com BOM UTF-8 e separador ponto e vírgula, valores em reais com vírgula decimal e seções com os critérios do relatório selecionado; proteção de textos contra fórmula de planilha. O arquivo se destina à leitura no Excel ou outro leitor CSV, não é XLSX. A impressão usa o mesmo objeto de relatório, em página A4 paisagem, com cabeçalhos de tabela repetíveis e quebra de páginas pelo navegador. O comando Imprimir/PDF abre o diálogo do navegador (salvar como PDF depende do dispositivo).

## Validação
`npm run build:preview && npm run check` sincroniza o HTML independente, valida sintaxe e executa testes. Os testes cobrem intervalo, vínculo profissional, agenda e sessões, parcelas, pagamentos fora da origem, despesas parciais/legado, estoque, custos históricos ausentes, projeção sem modificação, CSV e ações da interface em VM. O navegador real e a impressão física/PDF ainda precisam ser conferidos visualmente, pois a VM não valida pixel, viewport ou paginação.
