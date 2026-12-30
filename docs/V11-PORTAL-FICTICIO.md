# Essenza V11 — Portal do Paciente, dados fictícios

## Experiência demonstrativa

**Paciente** (navegação móvel):
- Início: saudação, próximo horário, plano de tratamento compartilhado e orientações publicadas.
- Meu cuidado: progresso por sessões, somente após liberação pela clínica, e orientações específicas aprovadas.
- Produtos: catálogo apenas com itens e preços do estoque de venda (não apresenta consumo interno).
- Solicitações: pedidos de agendamento e produtos e seu estado, sem venda ou reserva automática.

**Equipe da clínica**:
- Selecionar paciente de teste, publicar uma orientação e liberar ou retirar acesso ao plano.
- Caixa de solicitações: identificar pedidos, marcar "Em atendimento" ou "Concluída".
- Atalho para visualizar a versão da paciente (troca apenas visual, não é login).

## Privacidade na futura versão real

A função portalProjection limita os campos enviados à interface do portal e impede exposição automática de ficha clínica, fotografias, documentos assinados, estoque interno e custos. **Isso é apenas uma regra de projeção do protótipo**, e NÃO substitui políticas de acesso no servidor. Como todos os dados estão no localStorage, qualquer pessoa com acesso ao navegador pode inspecioná-los. Portanto não utilizar dados reais até implementar autenticação, banco isolado, permissões validadas no backend, armazenamento privado e controles LGPD.

## Teste guiado
1. Na área da equipe, entre em Portal do cliente e clique Prévia do paciente.
2. Troque a paciente fictícia no seletor; as orientações, planos e pedidos devem mudar.
3. Peça um produto e solicite um horário. Os itens surgem em Solicitações com "Aguardando retorno".
4. Retorne à equipe, mude o estado do pedido e confira o novo estado no portal da mesma paciente.
5. Na equipe, publique uma orientação fictícia e libere um plano. Verifique na visão da paciente.
6. Confira que não há anamnese, fotos, documentos assinados, dados de custo ou estoque interno.
7. Recarregue a página para conferir persistência local e teste no celular e computador.

## Não implementado
- Login real, e-mail/WhatsApp, pagamentos, e-commerce, notificações push, autenticação, agendamento automático, banco Lovable, envio de fotos ou documentos reais.
- Os pedidos de compra representam solicitações para contato; não há checkout, reserva de estoque ou faturamento.
