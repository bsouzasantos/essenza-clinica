# V10 — Produtos e Estoque (apenas demonstração)

## Funcionalidades
**Consumo interno:** cadastrar produtos e lotes, realizar entradas, registrar saída por procedimento (e opcionalmente por sessão), custo unitário e custo total, monitorar estoque mínimo e vencimentos.

**Venda aos pacientes:** catálogo com preço, montar carrinho, selecionar paciente, confirmar venda fictícia, baixar o saldo destinado à venda e visualizar o histórico por paciente em Pacientes > Compras.

O catálogo é compartilhado entre setores, mas o saldo não. O consumo jamais baixa o varejo; a venda jamais baixa o consumo interno. A transferência entre os estoques gera duas movimentações rastreáveis.

## Integridade
- Quantidades inteiras positivas, preços e custos armazenados em centavos.
- Baixa por lote com prioridade para o vencimento mais próximo, sem utilizar lote vencido.
- Saldo insuficiente impede saída; a venda valida **todos** os itens antes de baixar qualquer um.
- Limite de estoque mínimo por setor; lotes com vencimento exposto ao usuário.
- Registro de consumo exige procedimento válido. Se houver sessão, seu procedimento e paciente são verificados.
- Não há integração com pagamentos, emissão fiscal, checkout, e-commerce ou fornecedores externos.

## Testar a V10
1. Acesse Produtos e estoque e alterne entre **Consumo interno** / **Produtos para venda**.
2. Registre o consumo de 2 unidades de Sérum hidratante e confira redução somente no setor interno.
3. No varejo, adicione Sérum e Protetor solar ao carrinho, escolha a paciente fictícia Marina e registre a venda.
4. Abra Pacientes > Marina Oliveira > Compras e verifique histórico e valor.
5. Cadastre um produto novo, registre entrada por lote e validade e transfira parte para o outro setor.
6. Tente consumir mais unidades que o saldo disponível: a operação deve ser impedida.
7. Confirme alertas de estoque mínimo e validade, inclusive lotes vencidos.
8. Atualize a página: os registros demonstrativos devem continuar neste navegador. Restaure a demonstração para zerar os testes.

## Segurança e limitações
Nenhum dado real. O código usa localStorage e dados inteiramente fictícios. **Não** armazena cartões ou pagamentos, não realiza transações financeiras e não oferece sincronização entre dispositivos. Banco Lovable Cloud e portal do paciente permanecem para etapas finais.
