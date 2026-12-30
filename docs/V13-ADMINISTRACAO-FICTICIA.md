# V13 — Administração e Configurações (demonstração sem banco)

## Menu Administração

1. **Profissionais** — nome, especialidade, procedimentos habilitados, ativo/inativo e acesso à escala.
2. **Horários** — configurar 7 dias da semana, expediente e pausa individualmente para cada profissional.
3. **Salas** — ambientes e disponibilidade para agendamento; impedir sobreposição entre profissionais.
4. **Funções e equipe** — cadastro demonstrativo de administração, profissional, recepção e estoque/vendas, sem login.
5. **Clínica** — parâmetros locais de nome, retorno sugerido, grade de horários e obrigatoriedade de sala.

## Integração com agenda
- As escalas de V13 substituem o horário fixo da V9 quando disponíveis. A profissional só recebe agendamentos dentro do seu expediente e fora de intervalos.
- Somente procedimentos habilitados podem ser selecionados para a profissional.
- Em novo agendamento e na confirmação de pedidos oriundos do portal, sala opcional ou obrigatória conforme configuração.
- Duas reservas simultâneas para a mesma sala são recusadas, mesmo entre profissionais diferentes.
- Não permitir desativar uma sala/profissional com reservas futuras, remover um procedimento reservado nem editar uma escala que invalide horários futuros.
- Profissionais já existentes recebem escala padrão compatível com V9: seg-sex 8–18 (pausa 12–13), sábado 8–12.

## Como testar
1. Vá a Administração > Profissionais; crie uma pessoa fictícia e selecione os procedimentos.
2. Em Horários, selecione uma profissional e altere a segunda-feira para iniciar às 10h. Confira na Agenda que 9h deixou de ser opção.
3. Cadastre uma nova sala. Na Agenda, agende uma paciente nessa sala; tente outro compromisso simultâneo para profissional diferente e mesma sala. A reserva será rejeitada.
4. Em Funções e equipe, cadastre uma pessoa fictícia de recepção; nenhum login será criado.
5. Configure o nome da clínica; atualize a página e confira que os dados persistem neste navegador.
6. Confira a Central de Operações: uma solicitação de agendamento continua exigindo confirmação e respeitando a nova escala/sala.

## Limites
A autenticação, autorização, RLS, permissões efetivas, banco, backups e sincronização entre dispositivos ainda não existem. Os perfis são apenas planejamentos. Não utilize dados reais, documentos clínicos ou colaboradores reais neste protótipo.
A opção Supabase permanece em aberto e NÃO será acionada antes da etapa final.
