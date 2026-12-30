# Essenza V15 — Comunicação com pacientes, sem disparos automáticos

## Objetivo
Preparar e organizar mensagens que a equipe da clínica poderá enviar manualmente no futuro, utilizando agenda e retornos existentes. Nenhum dado real e nenhuma chamada externa.

## Fila de comunicações
- Confirmação: sugerida para horários futuros, sem alterá-los.
- Lembrete: criado com data prevista para um dia antes do agendamento.
- Retorno: gerado para atendimento concluído com data de retorno sugerida.
- Acompanhamento pós-atendimento: mensagem genérica, sem detalhes médicos, para atendimentos recém-concluídos.
- Atendimento cancelado não deve gerar lembrete.

## Operação manual
- O cartão informa tipo de mensagem, paciente, contato, data e texto personalizado.
- **Copiar texto** copia o conteúdo para área de transferência (quando permitido pelo navegador). O estado fica apenas **Copiado**.
- **Marcar enviado** só deve ser usado depois de o profissional realmente ter enviado a mensagem fora do protótipo, após confirmação explícita. É uma marcação declaratória, não comprovante de entrega.
- **Dispensar** oculta uma sugestão da fila pendente.
- Modelos podem ser editados e os campos automáticos são substituídos exclusivamente por informações genéricas autorizadas.

## Como testar
1. Abrir Comunicação > Fila de mensagens; comparar com agenda.
2. Clicar Copiar em uma confirmação; o status NÃO deve se tornar Enviado.
3. Usar Marcar enviado após confirmação e verificar filtro Enviadas manualmente.
4. Cancelar agendamento demonstrativo e conferir que sugestões futuras daquela reserva não aparecem.
5. Editar o modelo de lembrete e verificar a prévia textual.
6. Registrar retorno em uma sessão concluída e conferir sugestão de contato.
7. Atualizar a página para conferir persistência local.

## Restrições
Sem WhatsApp, SMS, e-mail, cron, WebPush, servidor, banco ou autenticação. As informações são totalmente fictícias e permanecem no navegador. A conexão com Supabase ou outra infraestrutura definitiva continua adiada até a fase final.
