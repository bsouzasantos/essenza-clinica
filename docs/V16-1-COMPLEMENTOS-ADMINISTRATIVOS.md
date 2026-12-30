# Essenza V16.1 — Complementos de documentação e recebimento

## Decisão de fluxo
**Fluxo clínico:** Chegada → Avaliação e revisão profissional → Procedimento e valor efetivamente cobrado → Resultado, orientações, conferência clínica → Atendimento concluído.

**Complementos não bloqueantes:** 1) arquivamento do documento físico assinado e 2) registro do valor efetivamente recebido/abatido da dívida.

A clínica poderá concluir qualquer etapa de avaliação ou procedimento e finalizar o atendimento mesmo quando não existir um arquivo digitalizado do termo ou quando o pagamento ainda não foi informado. Este ajuste aplica-se ao comportamento do protótipo; os requisitos de consentimento presencial antes de certos procedimentos no mundo real não são dispensados.

## Visibilidade das pendências
- **Atendimento concluído**: painel "Documentação e recebimentos" com saldo cobrado, recebido, a receber e lista de termos pendentes.
- **Ficha da paciente > Pendências**: todos os atendimentos com anexos ou recebimentos em aberto; abre a sessão, o documento ou o lançamento financeiro.
- **Central de operações**: inclui pendências de sessões em andamento e concluídas; alertas de estoque continuam independentes.
- **Dashboard**: atalho com contagem de complementos administrativos.
- **Conferência clínica**: diferencia pendências clínicas que bloqueiam a revisão das pendências administrativas opcionais.

## Regras
- O valor cobrado por procedimento continua registrado durante o atendimento, separado do pagamento recebido, que pode ser parcial ou integral e posterior.
- Parcela parcial reduz o saldo sem exigir quitação total.
- Ao anexar termo após a conclusão, selecionar a paciente **e a sessão** correspondentes. Documento geral, sem vínculo com sessão, não resolve a pendência do atendimento.
- Arquivar exige conferir todas as páginas e assinaturas físicas por página; gerar termo ou apenas anexar arquivo não resolve a pendência.
- A revisão clínica não perde validade somente por receber dinheiro ou digitalizar/arquivar o documento físico depois. Modificações nos registros clínicos continuam exigindo nova revisão.
- Sessões antigas já finalizadas sem preço explícito não ganham cobrança inventada: exibir pendência histórica de informação.

## Como testar
1. Inicie e preencha um atendimento fictício sem gerar/anexar termo assinado.
2. Registre valor **cobrado**, não informe qualquer valor recebido.
3. Preencha anamnese e requisitos clínicos, confirme a conferência e finalize.
4. Confira que a sessão está **Concluída** com pendências administrativas visíveis.
5. Em Complementos, clique Anexar termo. Gere termo vinculado à sessão finalizada; anexe os PDFs/imagens fictícios e marque todas as páginas e assinaturas como conferidas.
6. Volte ao atendimento e confira redução automática das pendências documentais, sem mudar status da sessão.
7. Registre recebimento parcial após a conclusão e confira saldo atualizado; depois quite o restante.
8. Verifique as mesmas pendências na ficha da paciente, Central de Operações e Dashboard.
9. Verifique que documento de outra sessão não elimina uma pendência indevidamente.

## Limitações
Não utilizar dados clínicos reais. Sem backend, assinatura eletrônica, RLS, autenticação e validação jurídica. A infraestrutura definitiva permanece na etapa final.
