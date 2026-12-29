# V6 — anamnese fictícia, mobile-first

**Não é prontuário de produção.** Use somente nomes e respostas fictícios. Todos os dados permanecem no localStorage deste navegador.

## Fluxo de uso

1. Abra Pacientes > Marina Oliveira > Anamnese.
2. Preencha perguntas obrigatórias e salve o rascunho.
3. Clique em Confirmar revisão depois de conferir as respostas. A revisão é apenas demonstrativa.
4. Edite uma resposta e salve: o estado de revisão volta a pendente.
5. Clique em Personalização > Adicionar pergunta. Novas perguntas aparecem em todas as fichas locais.
6. Durante um atendimento, na etapa Avaliação, use Abrir anamnese e volte à mesma sessão.

## Persistência

O app reutiliza a mesma chave localStorage da V3/V5 e acrescenta dois campos novos à raiz:
- anamnesisTemplate: perguntas configuráveis;
- anamnesisRecords: respostas locais por patientId, versão e carimbo de revisão.

Não há cópia automática de questionários anteriores nem preenchimento presumido de dados de saúde. A integração com o Lovable Cloud continua adiada.

## Validações

Os testes em tests/anamnesis-demo.test.js cobrem respostas obrigatórias, isolamento entre pacientes fictícios, revisões invalidadas por edição, customização, tipos e limites de tamanho.

O workflow GitHub Actions executa npm run check, incluindo o novo módulo.
