# V18.2 — Navegação da clínica e prontuário

## Escopo entregue

- Menu único, com os 13 módulos distribuídos entre Rotina, Clínica, Gestão e Relacionamento. No celular, cinco atalhos de navegação: Início, Agenda, Pacientes, Atender e Mais. O menu lateral abre a lista completa; o botão de fechar, clique fora e Escape permitem fechá-lo.
- A seção ativa acompanha também fichas e sessões. A experiência da paciente no portal conserva sua própria navegação demonstrativa.
- Uma única lista de pacientes: colunas no computador e linhas adaptáveis no celular, sem tabela de largura mínima. Nome, ID, telefone, e-mail, status e acesso permanecem disponíveis. Busca preservada no retorno da ficha.
- Nove seções da ficha agrupadas visualmente em uma grade de 3 colunas no celular, sem rolagem lateral; seleção identificável. O cabeçalho do atendimento apresenta o nome completo e acesso à ficha também no celular.
- Contexto de retorno validado pela paciente e sessão: anamnese, fotos, documentos e ficha aberta a partir de um atendimento preservam a sessão correta. Navegação geral, troca de paciente e restauração da demonstração descartam vínculos anteriores. O contexto de consumo de estoque também termina ao sair da visita de estoque iniciada pelo atendimento.
- Cabeçalhos, nomes de menu, estado ativo, espaçamentos e ações revisados sem nova biblioteca. Identidade visual e dados locais preservados.

## Validação

`npm run check` valida sintaxe, a consistência do HTML autocontido e os testes. A V18.2 inclui cinco testes de navegação adicionais, que exercitam o JS real da prévia com DOM mínimo.

**Limitação:** a avaliação de layout em navegadores e aparelhos reais, incluindo dimensões e foco, continua pendente. O ambiente não disponibilizou o executável Chromium. As regras de CSS foram analisadas e preparadas para mobile (até 720 px), tablet e desktop, mas isso não equivale à homologação visual.

## Fora do escopo desta entrega

V18.3: formulários, filtros, acesso contextual a parcelas e inconsistência de profissional em horário livre da agenda.
V18.4: consistência de contadores de pendências clínicas e complementos administrativos, organização de alertas.
V18.5: relatórios. V18.6: homologação geral.

Nenhuma mudança nas regras de conclusão clínica ou de pagamento, autenticação ou banco de dados. Usar somente dados fictícios nesta etapa; não inserir dados de pacientes reais.
