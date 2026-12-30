# Essenza V12 — Integração de módulos, apenas demonstração

## Objetivo
Conectar de forma consistente a jornada fictícia da paciente com as operações da equipe, sem configurar banco nem infraestrutura. O projeto preserva a branch main e todos os módulos V1–V11.

## Jornada de ponta a ponta
1. A paciente abre o portal, solicita um horário ou produto.
2. A equipe vê a solicitação em Central de operações, que distingue agendamento e produto.
3. **Agendamento:** responsável escolhe profissional, data, duração e horário livre. O sistema valida conflitos via agenda-pro.js, cria um registro na agenda, marca o pedido como resolvido e salva o ID vinculado.
4. **Produto:** responsável confirma a entrega física. O sistema valida o estoque para venda, registra a venda local, baixa lotes válidos e marca o pedido como resolvido.
5. A paciente verifica o status no portal e, quando houve confirmação de horário, vê o agendamento na lista de compromissos.
6. O dashboard mostra chamados pendentes e a Central reúne sessões ativas sem termo físico obrigatório arquivado, alertas de estoque e próximos horários.

## Regras de integridade
- Falha de horário ou estoque deixa pedido pendente e não cria vínculo parcial.
- Mesmo pedido não pode gerar dois agendamentos ou duas vendas.
- Solicitante/paciente do pedido é sempre a paciente do agendamento/venda criada.
- Vendas não reduzem saldo do consumo interno.
- Solicitação, reserva e venda não são realizadas automaticamente pelo paciente.
- A confirmação de entrega física é obrigatória para uma venda a partir do pedido.
- Termos obrigatórios continuam exigindo digitalização assinada e conferência manual.
- Pedidos podem ser recusados sem alterar agenda ou estoque.

## Teste visual
1. Acesse Central de operações pelo menu.
2. Clique Gerar cenário fictício (adiciona um pedido de horário e um pedido de produto).
3. Abra o pedido de horário, selecione profissional e horário e confirme. Depois abra Agenda e veja o registro.
4. Abra o pedido de produto, marque confirmação de entrega e registre. Depois confira Produtos para venda e Histórico da paciente.
5. No Portal do paciente, selecione a paciente correspondente e confira o estado da solicitação.
6. Navegue até as pendências de documentos e estoques e confira que os atalhos apontam para os módulos existentes.
7. Atualize a página: a simulação deve permanecer no mesmo navegador.

## Limitações
- Nenhuma alteração em Supabase, Lovable Cloud ou projeto antigo.
- Sem autenticação real: alternância de paciente e equipe é APENAS uma prévia de UX.
- Nenhum documento, foto ou dado real permitido. Ao migrar para banco, implementar controles reais de autenticação e isolamento de dados.
- A eventual adoção de Supabase é uma hipótese de arquitetura, ainda não foi executada.
