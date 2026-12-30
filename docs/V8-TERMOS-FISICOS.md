# Essenza V8 — Termos físicos, personalizados, assinados presencialmente

## Escopo aprovado
- O profissional preenche o termo usando dados fictícios já cadastrados; os campos entre {{chaves}} são substituídos automaticamente.
- A impressão usa papel A4. Em todas as folhas, inclusive nas páginas intermediárias, existem 2 linhas permanentes no rodapé: **paciente/responsável** e **profissional responsável**, além de página X de Y.
- Sem captura de assinatura no aplicativo. Paciente e profissional assinam a folha física.
- O profissional fotografa todas as páginas pelo celular ou anexa um PDF/imagens digitalizadas.
- Para marcar **Arquivado**, é exigido anexo e confirmação manual da integridade de todas as páginas e assinaturas. Para fotos avulsas, é necessária ao menos uma por página, ou um PDF cujo total de páginas o profissional confirma.
- Modelos podem ser criados ou editados, sempre com rodapé de assinaturas obrigatório, independente de seu texto.
- Termos obrigatórios exigem documento arquivado e ligado à sessão antes do avanço para a etapa Procedimento; essa regra não impede pausar nem retomar.

## Persistência demonstrativa
- Dados estruturados: localStorage (mesma chave legada para preservar simulações anteriores).
- Arquivos locais fictícios: IndexedDB do navegador; não há servidor ou upload externo.
- Se o IndexedDB estiver indisponível, a função de anexar avisa a falha. O sistema não promete arquivamento sem arquivo armazenado.
- Até 12 arquivos por termo; formatos PDF, PNG, JPG e WEBP; no máximo 6 MB por arquivo.
- Ao restaurar a demonstração, o catálogo é reiniciado. A limpeza de blobs previamente anexados será revisada para migração real.

## Limitações importantes
- O documento deve ser validado por responsáveis técnico e jurídico antes de uso real.
- Carimbos de conferência e arquivos locais **não têm autenticidade ou validade jurídica garantida**.
- A confirmação de assinatura é manual: não há IA para detectar assinaturas, reconhecer páginas ou contar páginas de PDF.
- Não inserir nenhum documento real de paciente no repositório GitHub, que atualmente é público.
- Nenhuma migration SQL foi aplicada; Lovable Cloud fica para o final, conforme pedido.

## Validar
1. Abra o HTML da V8. Gere um termo para paciente fictícia.
2. Na prévia, confira o rodapé nas páginas 1, 2, 3... (quando houver).
3. Use Imprimir / Salvar em PDF e confira que o papel A4 preserva as assinaturas em todas as páginas.
4. Use a opção de digitalização fictícia para criar páginas ilustrativas; não use scans de pessoas reais.
5. Marque os dois checkboxes de conferência e clique em Arquivar.
6. Volte a um atendimento fictício e confirme que o termo obrigatório da sessão é exigido antes de executar o procedimento.
7. Teste no celular e PC, sem rolagem horizontal.

O visual V7 foi preservado fora do novo módulo.
