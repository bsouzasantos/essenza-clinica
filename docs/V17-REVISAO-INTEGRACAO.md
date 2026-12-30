# Essenza V17 — Revisão geral e testes de integração

## Objetivo e resultado esperado
Validação ponta a ponta da demonstração clínica e administrativa, sem pacientes reais, sem autenticação e sem banco. O desenvolvimento segue exclusivamente pela branch main do repositório principal.

## Regras revisadas
1. **Agenda → Atendimento:** iniciar por um agendamento existente associa a sessão à paciente e herda a data e o procedimento reservados. O agendamento passa a "Paciente presente"; tentar cancelar ou confirmar uma reserva vinculada à sessão é bloqueado. A mesma reserva não deve originar dois atendimentos.
2. **Conclusão clínica → Agenda:** finalizar atendimento com conferência profissional válida conclui também o agendamento associado. Horários concluídos deixam de ser exibidos como próximos agendamentos no portal da paciente. Não reabre o atendimento.
3. **Avaliação, Procedimento e Complementos:** a revisão da anamnese, os registros clínicos e o valor efetivamente cobrado continuam obrigatórios para conclusão. A digitalização dos termos assinados e o recebimento não bloqueiam o atendimento. Permanecem pendências visíveis até a regularização.
4. **Financeiro:** recebimentos posteriores e parciais abatem a dívida; acordos de clientes e fornecedores mantêm valores originais e histórico. Receber não gera novo consumo nem altera status clínico.
5. **Estoque → Custos:** consumo vinculado só pode ser registrado enquanto a sessão está em andamento. Uma segunda intervenção registrada com valor na sessão pode consumir materiais da própria sessão. Para compras com custo de lote diferente do custo padrão, utilizar o custo real daquele lote nas movimentações e na apuração do custo do atendimento, respeitando a ordem de validade.
6. **Portal → Central de Operações:** solicitação de horário não agenda automaticamente; pedido de produto não baixa estoque até entrega confirmada. O portal visualiza somente informações compartilhadas explicitamente.
7. **Verificação de vínculos:** na Central de Operações, o botão "Verificar vínculos" abre uma inspeção somente leitura de associações entre paciente, sessão, reserva, documento, venda, pagamentos e acordos. Não é auditoria de conformidade nem relatório de segurança.

## Matriz de testes automatizados
Arquivo principal: tests/workflow-integration-v17.test.js.
- Migração e integridade da base fictícia.
- Reserva → sessão, deduplicação e bloqueio de agendas canceladas.
- Reserva em atendimento não pode ser cancelada.
- Sessão → conferência clínica → conclusão da reserva, sem termos escaneados e sem pagamento.
- Documento físico anexado após conclusão não invalida revisão clínica.
- Pagamentos parciais e parcelamento após conclusão não reabrem atendimento.
- Pedido de horário do portal só gera reserva quando a equipe confirma.
- Venda entregue do portal gera baixa uma vez; pagamento/parcelamento não repete baixa.
- Compra a prazo cria lote e conta de fornecedor. Abatimentos não mudam estoque.
- Custo real por lote, múltiplos procedimentos cobrados e proteção contra consumo em sessão concluída.
- Verificação somente leitura e detecção de vínculos quebrados, excesso de pagamentos, estoque negativo e cobranças sem origem.
- Não inventar dívidas quando não existe saldo.

## Limitações
A verificação de vínculos é uma inspeção local baseada nas informações armazenadas no navegador. Não é prova jurídica, contábil, clínica, criptográfica ou de segurança. A autenticação, permissões de acesso reais, backup, armazenamento privado e Supabase continuam para a última etapa autorizada.

## Execução
- npm run check (sintaxe de todos os módulos + todos os testes)
- Abrir preview.html para avaliação visual da interface integrada.
- Em Central de Operações, executar "Verificar vínculos".
- Validar em celulares, tablets e desktop antes de publicar a versão definitiva.
