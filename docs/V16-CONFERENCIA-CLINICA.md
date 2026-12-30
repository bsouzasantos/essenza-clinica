# V16 — Conferência clínica consolidada

## Experiência
- Na etapa **Avaliação**, a profissional pode consultar anamnese e documentos físicos pela ficha da paciente.
- Na etapa **Procedimento**, continuam disponíveis fotos demonstrativas e consumo de estoque; o valor efetivamente cobrado por cada procedimento permanece obrigatório.
- Na etapa **Finalização**, além do resultado e das orientações, é apresentada a Conferência Final com todos os vínculos do atendimento.
- Sete validações essenciais: presença, anamnese revisada, avaliação, termos físicos arquivados, procedimento/intercorrências, cobranças e resultado/orientações.
- **Confirmar conferência** registra uma confirmação manual de demonstração. Após alterações nos dados centrais, anexos/termos, anamnese, fotos ilustrativas, consumo e valores cobrados, a conferência anterior deixa de ser válida.
- **Finalizar atendimento** exige uma conferência atual e válida; pendências geram uma mensagem específica.

## Ficha da paciente
- A aba **Conferência** exibe a lista de sessões, status, vínculos e resumo financeiro.
- O botão **Imprimir resumo** gera um documento visual local, expressamente fictício, sem substituir termos físicos assinados ou prontuário legal.
- O histórico da sessão preserva o evento de conferência final.
- O formulário de comparativo ilustrativo permite vincular a imagem demonstrativa a uma sessão da mesma paciente (opcional).

## Compatibilidade
- V1–V15 preservados. Sessões antigas concluídas **não são marcadas como revisadas**.
- Pagamentos e acordos anteriores continuam vinculados a seus valores históricos; alterações de cobrança após acordo seguem bloqueadas.
- Preço padrão do catálogo não substitui o valor cobrado na sessão.
- Fotos e consumo continuam opcionais quando não cabíveis, porém aparecem no resumo se houver.
- Nenhuma identidade real ou evidência juridicamente verificável da profissional é criada por esta confirmação local.

## Verificação recomendada
1. Abrir um atendimento fictício em andamento e preencher etapas do fluxo.
2. Em Avaliação, revisar a anamnese da paciente e arquivar o termo físico após anexar as páginas assinadas simuladas.
3. Em Procedimento, cadastrar valor cobrado e, se necessário, consumo de materiais e comparativo ilustrativo vinculado à sessão.
4. Em Finalização, conferir o checklist. Tentar finalizar sem confirmar a revisão: operação deverá ser rejeitada.
5. Confirmar a revisão e então finalizar.
6. Em outro atendimento em andamento, confirmar e alterar o resultado ou valor cobrado: a confirmação anterior ficará inválida até revisão novamente.
7. Abrir Paciente > Conferência para consultar histórico e imprimir resumo.
8. Atualizar o navegador para confirmar persistência local e navegar em celular e desktop.

## Limitações
Não introduzir pacientes reais. O hash de revisão é apenas um identificador local de alteração acidental, não prova de integridade ou assinatura eletrônica. Não há contas, perfis efetivos, trilha imutável de auditoria, banco, backup clínico, fotografia real ou autenticação.
O banco futuro (possível Supabase) permanece para a etapa final.
