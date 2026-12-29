# Plano mestre — Sistema de gestão de clínica de estética

## Objetivo
Criar uma plataforma nova, independente do prontuário anterior, centrada no atendimento do início ao fim, com experiência distinta para a equipe e para a paciente.

## Invariantes de produto
1. Um atendimento é uma entidade de primeiro nível, vinculada a paciente, agendamento, profissional e procedimento.
2. As etapas são: Chegada → Avaliação → Procedimento → Finalização; acompanhamento é posterior e vinculado ao atendimento.
3. Todo campo já conhecido é reaproveitado, sem solicitar nova digitação.
4. Rascunhos podem ser retomados; estados e eventos têm histórico, autoria e carimbo de data/hora.
5. A finalização verifica requisitos mínimos e apresenta uma lista de pendências.
6. A liberação de dados para o portal do cliente é explícita e granular.
7. No ambiente real, prontuário, fotos e documentos não serão armazenados em localStorage.
8. Não reaproveitar código nem banco do projeto anterior por padrão.

## Módulos
- Gestão clínica: dashboard, agenda e recepção, pacientes, atendimento guiado, prontuário, fotografias, documentos, procedimentos e produtos, financeiro.
- Portal do cliente: autenticação, agendamentos, termos, progresso compartilhado, catálogo, pedidos e pagamentos.
- Administrador: equipe, horários, permissões, modelos por procedimento, histórico de mudanças e integrações.

## Estados
Agendado → presente → em atendimento → finalizado. Cancelado é um término alternativo. Rascunhos não concluídos permanecem retomáveis.

## Prioridades de UX
- Desktop: navegação lateral, conteúdo principal e contexto do paciente na própria tela.
- Mobile: navegação adaptativa, etapas sequenciais, botões grandes e ações contextuais.
- Feedback de gravação e conclusão; prevenção de duplicidade; confirmação antes de ações irreversíveis.
- Acessibilidade: navegação por teclado, títulos e legendas, foco visível, contraste e mensagens de erro.

## Modelo de dados proposto (não criado)
clinic, staff_membership, patients, appointments, encounters, encounter_events, assessments, procedure_catalog, procedure_sessions, products, inventory_lots, inventory_movements, media_assets, consents, signatures, followups, orders, order_items, payments, notifications, audit_log.

Entidades clínicas deverão ter clinic_id e controle de propriedade baseado em relação, não em dado editável pelo usuário.

## Aprovação por etapa
O usuário autorizou a primeira entrega de protótipo. Banco, Lovable e integração definitiva ficam condicionados a nova autorização antes de qualquer mudança adicional.

## Cronograma funcional
1. Protótipo de UX usando dados fictícios — presente pacote.
2. Design aprovado → React/TypeScript e componentes com testes visuais.
3. Novo projeto Lovable + sincronização GitHub → ambiente Cloud com migrations versionadas e RLS.
4. Jornada clínica persistente, fotos privadas, termos e auditoria.
5. Agenda e portal da paciente, produtos/vendas e PWA validado.
6. App nativo, se necessário, após validação dos casos de uso mobile.
