# Essenza V18.6 — Anamnese compartilhada

## Dois caminhos, um prontuário
A profissional pode preencher a anamnese diretamente e revisar, como antes, ou disponibilizar o formulário na ficha da paciente. O convite é individual, utiliza uma cópia das perguntas do modelo existente e não inclui respostas clínicas privadas. O portal demonstrativo mostra o formulário da paciente selecionada, permite salvar rascunho e exige todas as respostas obrigatórias no envio. O envio é local, não WhatsApp, e-mail, notificação ou sincronização real.

Respostas enviadas ficam preservadas separadamente (não se alteram com a edição da ficha). Se a versão profissional não mudou desde o convite, o envio incorpora automaticamente as respostas e cria uma versão clínica ainda não revisada. Se mudou, a profissional vê as duas fontes e escolhe explicitamente incorporar respostas ou manter sua ficha; a revisão fica pendente até essa decisão e confirmação. Há um convite pendente por paciente, com retirada possível antes do envio; outro formulário pode ser emitido posteriormente. O rascunho da paciente não modifica a ficha. Uma mudança das perguntas necessárias exige nova conferência.

## Documento e assinatura
Após revisar a versão atual, a profissional escolhe a responsável e gera um documento da paciente (não um termo vinculado a procedimento). O gerador é idempotente por versão e preserva perguntas, respostas, data de revisão e origem. Alterações posteriores não modificam documentos anteriores nem a conferência de sessões concluídas. A impressão usa o diálogo do navegador, inclusive a opção de salvar em PDF, e reserva espaço para assinatura física da paciente e da profissional em todas as páginas.

O módulo existente de documentos aceita PDF, JPG, PNG e WEBP de teste, até 6 MB por arquivo; a anamnese suporta pelo menos uma foto por página. A digitalização de exemplo automática permanece limitada a 12 páginas. Antes de arquivar, a profissional confirma manualmente todas as páginas, legibilidade e assinaturas. Não há assinatura digital nem validação automática da autenticidade. Versões anteriores geradas e ainda não arquivadas permanecem consultáveis e pendentes; um documento arquivado não regulariza uma versão nova.

## Integração
A Central de Operações apresenta convites aguardando preenchimento, recebimentos aguardando revisão e complementos de assinatura/arquivamento por versão, com atalhos à ficha/documento. Quando há uma sessão ativa, a conferência da anamnese recebida já integra suas pendências clínicas; não é duplicada na central. As pendências de assinatura são da paciente e aparecem em Pendências e no complemento do atendimento, sem multiplicação por sessão. Uma assinatura ausente jamais impede concluir o atendimento; a revisão clínica continua obrigatória. A anamnese não substitui o termo de consentimento do procedimento.

## Validação e limites
Os testes verificam isolamento por paciente, rascunho, validação, conflito, origem/histórico, impressão com assinatura por página, anexos e conferência, versão, pendências e finalização sem assinatura, além do fluxo HTML em VM. A validação em VM não equivale à renderização, impressão física nem upload em um navegador real. A autenticação, controle de acesso efetivo, armazenamento privado, auditoria de servidor e sincronização ficam para V20. Não usar informações ou documentos reais.
