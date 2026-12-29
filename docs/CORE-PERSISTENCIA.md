# Essenza V4 — núcleo clínico e persistência planejada

## Situação (não é um backend implantado)

Este commit adiciona um **modelo clínico verificável** em JavaScript e um **rascunho de SQL para revisão**. A interface aprovada da V3 permanece intacta. O adaptador atual continua exclusivamente em memória e com dados fictícios; o SQL **não foi executado** e nenhum projeto Lovable foi criado.

### Fluxo para um atendimento

1. Recepção registra a paciente. Cada paciente pertence a uma clínica identificada por UUID no banco.
2. Profissional cadastra o procedimento e, opcionalmente, um plano de tratamento.
3. Profissional abre uma sessão associada a paciente/procedimento/plano. O sistema registra o início.
4. Atualizações de rascunho exigem versão esperada; alterações concorrentes não devem sobrescrever silenciosamente o prontuário.
5. Etapas seguem as validações já existentes em src/domain.js: chegada, avaliação, procedimento e conclusão.
6. É possível pausar com justificativa e retomar sem perder o conteúdo.
7. A conclusão exige todos os registros obrigatórios e a última etapa.
8. Eventos técnicos ficam em histórico distinto dos campos editáveis.
9. O portal vê apenas o resumo expressamente publicado, nunca o registro clínico completo.

### Perfis

- Admin e profissional: prontuários, procedimentos, planos e evoluções da própria clínica.
- Recepção: identificação, agenda e estado simples do atendimento, sem descrição clínica.
- Paciente: apenas conteúdos liberados no portal e vinculados à própria identidade.
- Sem vínculo: nenhum acesso a registros reais.

O papel usado em src/clinical-core.js é uma **simulação para testar regras de domínio**. Nunca confiar em role, clinicId ou patientId enviados pelo navegador: em produção, o banco precisa validar auth.uid() e políticas de acesso.

### Entidades

- Clínicas e vínculos de profissionais
- Pacientes
- Catálogo de procedimentos
- Planos de tratamento
- Agendamentos
- Sessões clínicas com versão e estado
- Eventos de sessão (registro separado)
- Associação paciente/conta do portal
- Atualizações compartilhadas (projeção separada)

### Migração não aplicada

O SQL de análise fica em docs/database/ESSENZA-CORE-REVISAO.sql, fora das pastas de migrations do Lovable, por segurança. A estratégia real só será escolhida ao conectar um novo Lovable Cloud, respeitando o formato gerenciado pelo projeto (Drizzle ou legado). Commit em GitHub **não** é aplicação de mudança no banco.

**Antes de executar uma migração real**, revisar: RLS e políticas, gravação transacional de agendamento/versão/evento, vinculação de usuários, autenticação, região de dados, storage privado, backups, auditoria, consentimentos, teste de isolamento entre clínicas e acesso do portal. O SQL é uma proposta de esquema, não uma garantia de segurança pronta para uso clínico.

### Ambiente GitHub x Lovable

A sincronização Git do Lovable não conecta diretamente um repositório GitHub preexistente. Se for indispensável usar Lovable Cloud, a futura criação/vinculação de um novo projeto Lovable e a estratégia para mover o código para o repositório sincronizado precisam de decisão explícita. Não enviar prompts de geração de código pelo Lovable sem aprovação.

### Teste

npm run check

Os testes de src/clinical-core.js usam apenas registros fictícios e cobrem segregação entre clínicas, roles demonstrativas, concorrência por versão, etapas, pausa, conclusão, histórico e liberação seletiva de informações.
