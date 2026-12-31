# V18.3 — Formulários, filtros e ações

## Implementação

- Busca compartilhada sem acentos, por palavras e telefones formatados nos pacientes, seleção de paciente, agenda, histórico de atendimento, procedimentos, estoque e financeiro. Filtros de situação, categoria e disponibilidade são somente de apresentação; não alteram registros. No financeiro, a lista pode abranger todos os meses sem alterar os indicadores da competência.
- Agenda: em “Toda a equipe”, horários livres identificam separadamente as profissionais ativas. Ao escolher um horário, a profissional, data, período de 60 minutos e horário clicados são carregados no formulário. Um pedido comum não herda acidentalmente uma paciente consultada anteriormente; a ficha permite agendar diretamente com a paciente preenchida. A duração sugerida respeita as opções permitidas pela agenda (15–240 min em passos de 15); horário inválido é limpo, sem seleção automática de outro. Se sala for obrigatória, o formulário exige sua escolha. A confirmação de pedidos do portal usa os mesmos critérios de seleção de horário.
- Parcelamentos: cada “Ver parcelas” identifica a dívida por tipo e ID, abre somente o acordo correspondente com as parcelas expandidas, e permite retornar à origem (financeiro ou atendimento) ou exibir todos. Parcelar continua disponível nos complementos do atendimento sem bloquear sua conclusão. Cálculos, baixa de estoque e confirmação manual de recebimentos permanecem inalterados.
- Estoque: nova entrada pede produto, consumo contextual sugere procedimento da sessão; compra a prazo mostra somente os campos necessários, e cancelamento limpa o modo temporário. A entrada comum permanece com custo cadastrado; custo real informado pertence à compra a prazo. A venda exige selecionar a paciente.
- Fotos: mudança da paciente atualiza os atendimentos disponíveis; procedimento associado à sessão é sugerido. Campos de modais recebem tamanhos consistentes e mensagens de erro aparecem no próprio formulário. Cancelar agendamento exige confirmação.

## Validação

Os testes da V18.2 e anteriores foram mantidos. A V18.3 acrescenta testes sobre buscas, profissional e tempo da agenda, filtros, foco do acordo, compra condicional, foto e confirmação de cancelamento. O HTML independente é gerado das mesmas fontes e conferido no CI.

**Limitação:** o ambiente não possui executável Chromium; execução de JS e inspeção de estados HTML/CSS não substituem teste visual em navegador real. O sistema segue em modo de demonstração: nunca armazenar dados de pacientes reais. O painel de horários livres considera períodos de 60 minutos; se a clínica exigir sala, a disponibilidade é verificada no formulário com a sala informada.

## Próximas fases (não executadas)

V18.4: centralizar apresentação das pendências, unificar contadores clínicos/administrativos e prioridades; V18.5: relatórios; V18.6: homologação. V19/V20 reservadas para preparação definitiva e infraestrutura real mediante aprovação.
