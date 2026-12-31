# Essenza V17.1 — Correções após revisão da integração

Escopo: demonstração fictícia, sem banco, sem autenticação real e sem mudanças de design geral. A V18 fica para o refinamento visual/funcional.

## Regras corrigidas

1. A ficha identifica a reserva do dia (inclusive confirmada). Se houver mais de uma elegível, a pessoa deve escolher pela Agenda; não se cria sessão avulsa por engano. A sessão em andamento é retomada. O início de plano procura reserva compatível.
2. Paciente não pode ter reservas simultâneas, mesmo com profissionais diferentes; horários disponíveis do formulário são calculados para a paciente escolhida. Profissionais diferentes podem atender pessoas diferentes ao mesmo tempo.
3. Abrir atendimento não registra presença. O controle de chegada atualiza a reserva e permite desfazer a confirmação, restaurando o status anterior. Sessão conserva profissional vinculada, nome demonstrativo no momento do vínculo e sala. Sessões antigas com reserva válida recuperam somente identificadores verificáveis.
4. A conferência salva a versão da anamnese, respostas, perguntas e evidências clínicas no momento da revisão. Mudanças posteriores da ficha não invalidam sessões concluídas; antes da conclusão, alterações continuam exigindo nova conferência. Conferências históricas sem snapshot são identificadas como registros anteriores, sem afirmar que a anamnese histórica foi recuperada.
5. Termos obrigatórios são verificados por sessão, paciente, modelo e procedimento realizado/cobrado. Documento de procedimento incompatível não elimina uma pendência. Havendo mais de um procedimento, cada um deve ter seu termo aplicável. Anexos de termos físicos e pagamentos seguem como complementos após conclusão, jamais bloqueadores clínicos.
6. Transferências mantêm lote de origem, custo e validade; códigos idênticos de compras diferentes não são agrupados. Custos de entrada e venda são preservados. Na margem bruta estimada, deduzem-se materiais consumidos e custo histórico das mercadorias vendidas, sem misturar com saldo de caixa. Custo histórico não recuperável fica explícito, sem inventar valores.
7. Não criar parcelas com valor zero; mínimo por parcela de R$ 0,01, sem juros. Datas inexistentes são rejeitadas na agenda, no portal e na emissão de documentos.
8. Verificação de vínculos, somente leitura, ampliada para conflitos de paciente, datas, documentos de procedimento incompatível, pagamentos de fornecedor órfãos, movimentações de estoque sem origem, lotes inválidos e transferências sem contrapartida. Dados históricos inconsistentes são sinalizados; não são apagados ou corrigidos automaticamente.
9. A prévia HTML é gerada integralmente a partir dos mesmos módulos e estilos da aplicação, sem dependências externas, pelo comando `npm run build:preview`. O CI verifica sincronização. A prévia independente não instala service worker; a versão modular atualiza a chave do cache.

## Validação
- Os 179 testes existentes foram preservados; 5 expectativas/fixtures incompatíveis com as regras corrigidas foram ajustadas (presença, conflito de paciente/sala e termo de procedimento).
- 18 cenários de regressão adicionais e 2 testes de execução do HTML em DOM mínimo.
- `npm run check` valida sintaxe, sincronização da prévia e todos os testes.
- Teste de execução não equivale a homologação de dimensões, layout ou interação em navegador real.

## Limites
Sem migração de banco ou dados reais. Sessões antigas sem vínculo demonstrável não são reatribuídas automaticamente; confirmações antigas sem versão preservada não podem ser reconstruídas. Se uma reserva antiga estiver marcada presente sem registro de chegada, o diagnóstico informa a divergência. Na desmarcação de uma presença legada cujo estado anterior não foi registrado, a reserva volta a “Agendado”, sem afirmar confirmação inexistente. O projeto não deve receber pacientes reais antes da etapa final.
