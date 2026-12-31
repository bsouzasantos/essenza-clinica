# Essenza — protótipo de gestão clínica

**Terceira entrega (jornada clínica aprimorada, mantendo mobile e desktop aprovados) da interface de uma nova plataforma de clínica de estética.** O nome Essenza é provisório. Este projeto NÃO altera o prontuário antigo. Seu código foi preparado para o repositório independente `bsouzasantos/essenza-clinica` (branch `main`), mas **não** está conectado ao Lovable Cloud.

## Como experimentar

Sem dependências ou instalação. Abra `preview.html` diretamente no navegador para experimentar a demonstração. Para testar a versão modular, execute:

```bash
python3 -m http.server 4173
```

Depois abra http://localhost:4173. Para instalar como PWA, sirva em localhost/HTTPS.

## Funcionalidades nesta entrega
- Dashboard com agenda do dia e resumo.
- Agenda diária com filtro por data e criação de marcações, impedindo sobreposição.
- Cadastro de pacientes, pesquisa e histórico básico.
- Atendimento guiado em 4 etapas: chegada, avaliação, procedimento e conclusão.
- Rascunho automático local; retomada e validação antes de finalizar.
- Interface responsiva para desktop e mobile, manifesto PWA e cache de arquivos estáticos.

## Limitações intencionais
Dados totalmente **fictícios** e persistidos **somente no navegador onde foi aberto** (localStorage), como ferramenta de prototipação. Não criar pacientes reais, anexar fotos reais, inserir informações clínicas verdadeiras nem usar para assinatura formal. Não há login, dados compartilhados, upload de arquivos, banco remoto ou atendimento multiusuário nesta etapa. Outros módulos serão desenvolvidos após aprovação da experiência principal.

## Qualidade

```bash
npm test
npm run check
```

## Próximas fases
Consultar `docs/PLANO-MESTRE.md` e `docs/LOVABLE-GITHUB.md`.

## Refinamento de interface v2 (29/12/2026)
- A experiência **mobile, aprovada**, continua usando o CSS original até 720px.
- Em telas maiores, os indicadores foram compactados em cards horizontais, aproveitando mais o espaço.
- Dashboard agora prioriza agenda e ações sem esmagar painéis em laptops.
- Atendimento ampliado com conteúdo principal flexível e painel contextual fixo onde há espaço.
- Entre 721 e 1100px, cards e painéis se reorganizam em linhas para manter legibilidade.
- Nenhuma alteração em modelos de dados ou lógica clínica; todos os dados seguem fictícios e locais.
- O repositório novo foi criado para receber o código na branch `main`, separadamente do projeto legado.

## Evolução V3 — fluxo do atendimento (29/12/2026)
- Navegação avança somente quando a etapa anterior está completa; retorno às etapas anteriores é livre.
- Avaliação exige confirmação explícita da revisão pela profissional. Não equivale a consentimento formal.
- Registro de intercorrências (sim/não), com detalhes quando ocorrerem.
- Pausa com justificativa, retomada sem perder conteúdo e estado identificado na agenda.
- Progresso por etapa, contador de pendências e linha do tempo **local demonstrativa**.
- Resultado, orientações e data sugerida de retorno no contexto do paciente. A data sugerida não cria agendamento.
- Compatibilidade com rascunhos do protótipo V2 armazenados localmente.
- 10 testes unitários; conferência visual mobile e desktop.
- Nenhuma alteração no projeto legado ou no Lovable. Sem backend, login ou dados reais nesta versão.

## Aviso de privacidade — protótipo público

A visibilidade deste repositório está configurada como **pública** na criação. O conteúdo é exclusivamente demonstrativo e não contém dados reais ou credenciais. **Antes de habilitar banco de dados e inserir pacientes reais, alterar a visibilidade para privado e revisar as regras de acesso, armazenamento e auditoria.**

O vínculo com Lovable Cloud é uma etapa separada, que requer aprovação específica e validação da integração GitHub sem uso do agente de geração paga.

## Evolução V5 — tudo fictício, sem backend

- Procedimentos editáveis no catálogo local; duração e categorias.
- Planos demonstrativos por paciente e progresso por sessão concluída.
- Linha do tempo vinculada ao paciente, sem compartilhamento externo.
- Novos testes automatizados para tratamentos e evolução.
- Nenhum crédito do Lovable e nenhuma migration executada.


## V6 — Anamnese demonstrativa (29/12/2026)

- Nova aba Anamnese na ficha de cada paciente fictício.
- Perguntas agrupadas por seções e com tipos texto ou Sim/Não.
- Salvamento local, indicador de obrigatórias e revisão profissional explícita.
- Adição de perguntas customizadas para o modelo da clínica.
- Atalho para anamnese diretamente na etapa Avaliação do atendimento, com retorno à sessão.
- Sem dados reais, banco, diagnóstico automático ou assinatura formal.


## V7 — fotos e evolução ilustrativas (29/12/2026)

- Menu Fotos e evolução disponível e aba Fotos nas fichas demonstrativas.
- Comparador interativo antes/depois com controle deslizante e modo lado a lado.
- Histórico de comparativos por paciente e procedimento cadastrado.
- Cadastro de comparativos fictícios com seleção de ilustração, datas e observações.
- Atalho na etapa Procedimento para abrir e retornar da galeria.
- Sem fotos reais, uploads, banco, integração externa ou publicação no portal.
- Preview HTML completo gerado na raiz `preview.html`.


## V8 — Termos físicos e digitalização fictícia (30/12/2026)

- Biblioteca de modelos personalizáveis, com campos automáticos da paciente, procedimento, clínica, data e profissional.
- Impressão/salvamento em PDF pelo diálogo de impressão do navegador; em **cada página** existe um rodapé fixo com campos físicos para assinatura da paciente e do profissional.
- Visualização A4 paginada; prévia separada para desktop e mobile.
- Câmera do celular ou PDF/imagens escaneadas (somente arquivos fictícios de teste); armazenamento de blobs apenas no IndexedDB do navegador.
- Conferência manual da presença de todas as páginas e das assinaturas; estados Gerado / Aguardando conferência / Arquivado.
- Integração à etapa Avaliação do atendimento; termos obrigatórios da sessão impedem o avanço para o procedimento até serem arquivados.
- Sem assinatura eletrônica, sem reconhecimento automático de assinatura, sem banco Lovable Cloud e sem documentos reais.
- Demo: abrir `preview.html` ou `index.html` via servidor local. Arquivo HTML visual separado também entregue na conversa.


## V9 — Agenda avançada fictícia (30/12/2026)

- Novo calendário em visões mês, semana e dia, com filtro de profissional.
- Equipe demonstrativa com 3 profissionais e migração de agendamentos anteriores preservando IDs.
- Disponibilidade calculada de 15 em 15 minutos; expediente seg-sex 08h–18h com pausa 12h–13h; sábado 08h–12h.
- Impede sobreposição por profissional e bloqueios de agenda; outras profissionais podem atender simultaneamente.
- Confirmação e cancelamento local de agendamentos, com consistência de status.
- Retornos sugeridos ao concluir sessões com data de retorno, vinculados à sessão original.
- Criação de bloqueios de agenda de demonstração.
- Dados fictícios permanecem no armazenamento local; banco de dados continua para a última fase.
- HTML completo: `preview.html`; módulo: `index.html` no servidor local.


## V10 — Produtos e estoque: consumo e venda (30/12/2026)

- Uma aba de **Consumo interno** e outra de **Produtos para venda** com estoques segregados.
- Catálogo único de produtos com custos, preços, descrição e estoques mínimos por setor.
- Entradas por lote e validade; utilização dos lotes válidos com vencimento mais próximo.
- Registro de consumo ligado a um procedimento, com custo da operação; acesso pela etapa de procedimento no atendimento.
- Carrinho demonstrativo para registrar venda presencial de múltiplos itens, sem pagamentos.
- Histórico de compras fictícias na ficha da paciente, separado do prontuário clínico.
- Transferência rastreável entre os dois setores, com lançamentos de origem e destino.
- Alertas de estoque baixo e vencimento, histórico de movimentações e testes de consistência.
- Todas as operações são **locais**, sem banco de dados, meios de pagamento, loja online ou portal público.

HTML completo para demonstração: preview.html na raiz do repositório. Para executar o app modularmente: npm run dev.


## V11 — Portal do Paciente (30/12/2026)

- Prévia mobile-first da experiência da paciente, com navegação Início, Meu cuidado, Produtos e Solicitações.
- Tela da equipe para publicar **orientações explicitamente liberadas**, compartilhar ou retirar acesso a planos e gerenciar pedidos.
- A projeção enviada à experiência fictícia da paciente usa somente dados permitidos: próximos horários, resumos de planos compartilhados, orientações aprovadas, catálogo de varejo e solicitações próprias.
- Anamnese, evoluções clínicas, intercorrências, fotos, arquivos assinados, preços de custo, saldos internos e informações de contato não são publicados no portal.
- Solicitações de produtos **não** baixam estoque ou cobram pagamento. Solicitações de horário **não** criam agendamentos automaticamente.
- Seletor de paciente e troca de interface são apenas para testar o protótipo: **não existe autenticação nem controle real de acesso**.
- Nenhuma alteração em banco de dados ou projeto Lovable. Somente informações fictícias no navegador.

Abra preview.html para o HTML completo. Para testar a versão modular: npm run dev.


## V12 — Central de operações integradas (30/12/2026)

- Novo módulo Central de operações: reúne pedidos do portal, termos obrigatórios pendentes, alertas de estoque e próximos agendamentos.
- Solicitações de agendamento convertidas em **agendamentos reais do protótipo local** somente após decisão da equipe e validação dos horários disponíveis na agenda.
- Pedidos de produtos convertidos em venda de demonstração e baixa exclusiva do estoque para venda somente após **confirmação de entrega presencial**.
- Cada solicitação aceita apenas um vínculo final (agendamento ou venda); falhas de disponibilidade/estoque não encerram a solicitação.
- Pedidos encerrados aparecem com novo status no portal da paciente; a projeção não disponibiliza registros clínicos ou fotos.
- Fluxos da equipe e do portal permanecem separados e os módulos V1–V11 são preservados.
- Botão **Gerar cenário fictício** cria dois pedidos de exemplo para testar o fluxo, sem executar reservas ou vendas automaticamente.
- Para evitar sobreposição de comandos, o painel do portal encaminha pedidos à Central de operações em vez de marcar “Concluído” manualmente.
- Todas as operações são feitas em memória/localStorage do navegador. Nenhum banco, login real, notificações, cobrança ou integração externa foi habilitado.

Prévia HTML completa em preview.html e demo visual independente na conversa. Supabase externo é uma possibilidade para a implementação final, ainda sem decisão ou vinculação.


## V13 — Administração e Configurações da Clínica (30/12/2026)

- Novo menu Administração com cinco abas: Profissionais, Horários, Salas, Funções e equipe e Clínica.
- Profissionais: cadastro e edição de nome, especialidade, atividade e procedimentos habilitados; preserva agendamentos existentes.
- Escalas individuais: sete dias, com início/fim e intervalo por dia; agenda calcula disponibilidade a partir da escala do profissional.
- Alterar uma escala que conflite com compromissos existentes é impedido. A grade permanece de 15 em 15 minutos.
- Salas: cadastro/edição, situação e bloqueio de dupla reserva no mesmo horário para profissionais diferentes.
- Agenda e Central de Operações recebem seleção de sala (opcional no padrão) e validações de sala/procedimento/profissional.
- Funções da equipe: cadastros de exemplo e perfis **sem criar contas reais, senhas ou controles de acesso**.
- Clínica: nome, intervalo de retorno sugerido, grade de 15 minutos e opção de sala obrigatória; assinaturas físicas em todas as páginas continuam obrigatórias.
- V1–V12 preservados, dados apenas fictícios e persistência exclusivamente neste navegador.
- Nenhum Supabase, Lovable Cloud, SQL ou migração foi usado. A infraestrutura continua para a fase final.

O HTML completo para avaliação está em `preview.html`. Para rodar de modo modular use `npm run dev`.


## V14 — Financeiro e valor cobrado por procedimento (30/12/2026)

- Novo módulo **Financeiro** com visão mensal (mês/ano), contas a receber, contas a pagar e gráfico comparativo entre lançamentos e recebimentos.
- No **fluxo de atendimento, etapa Procedimento**, registre explicitamente o **valor efetivamente cobrado por cada procedimento realizado**, além da quantidade e de observações opcionais.
- O preço padrão do catálogo é apenas sugerido. Descontos, condições especiais e procedimentos gratuitos (R$ 0,00) ficam registrados no valor de cada sessão. Alterar a tabela não altera cobranças anteriores.
- É obrigatório registrar ao menos um valor, inclusive zero explícito, para o procedimento principal antes de avançar para a finalização; atendimentos já concluídos em versões anteriores NÃO ganham cobrança inventada.
- A etapa de Finalização resume total cobrado, recebido e saldo a receber. **Não** exige pagamento integral para concluir a sessão clínica.
- Pagamentos de sessões e vendas fictícias podem ser totais ou parciais e são lançados somente quando o usuário os registra; não ultrapassam o saldo em aberto.
- Despesas por vencimento e confirmação de quitação, sem tratá-las como pagas no lançamento.
- Custo demonstrativo de materiais consumidos vinculado à sessão, permitindo análise dos valores cobrados e dos custos, sem confundir lançamento com caixa.
- Dados locais e fictícios, sem banco, cobrança automática, emissão fiscal ou integração bancária.
- O sistema mantém as V1–V13 e o HTML completo para testes em `preview.html`.


## V14.1 — Parcelamento de dívidas e abatimentos (30/12/2026)

- Acordos de **1 a 36 parcelas** para cobranças de procedimentos, vendas a pacientes e contas de fornecedores. Calendário mensal com vencimentos calculados corretamente mesmo no fim do mês.
- **Pagamentos de qualquer valor**, inclusive menores que a parcela, baixam a dívida e são atribuídos automaticamente à parcela mais antiga. Juros ou multa **não são gerados automaticamente**.
- Recebimentos de pacientes mantêm registros de valor, forma e data; compras a pagar agora têm pagamentos parciais rastreáveis.
- Renegociação do saldo em aberto preserva o histórico do acordo anterior e gera novas parcelas apenas sobre o saldo não pago.
- Nova aba **Parcelamentos** no Financeiro com acordos, parcelas, progresso de abatimento e alertas de atraso.
- **Estoque > Entrada** permite indicar compra parcelada: cadastra lote e conta do fornecedor, com quantidade, custo unitário, fornecedor e vencimentos. Falhas de validação não deixam estoque ou dívida parcialmente registrados.
- **Contas a pagar** permite fornecedor e produto vinculados, com parcelamento no cadastro; o pagamento efetivo continua separado da dívida.
- Valores cobrados por procedimento e preço padrão permanecem independentes. Cobranças clínicas com acordo ativo não podem ser alteradas sem renegociação.
- Total a receber e a pagar preserva os saldos remanescentes, não contabilizando todo o parcelamento a cada mês. Caixa reflete somente pagamentos explicitamente lançados.
- Todos os dados continuam fictícios, em memória/localStorage, sem integração bancária, juros automáticos, emissão fiscal ou banco Supabase.


## V15 — Comunicação e Lembretes manuais (30/12/2026)

- Novo módulo **Comunicação**, ligado à agenda, às confirmações, aos lembretes e às datas de retorno do atendimento.
- Fila de mensagens propostas, com data prevista, paciente fictícia, contato e texto pré-visualizável.
- Quatro modelos editáveis: confirmação de horário, lembrete, convite para retorno e acompanhamento pós-atendimento.
- Campos automáticos limitados: {{paciente}}, {{nome_completo}}, {{clinica}}, {{data}}, {{horario}}, {{procedimento}}.
- Filtragem entre pendentes, todas, manualmente enviadas e dispensadas.
- **Copiar mensagem** apenas copia o texto quando o navegador permite; não envia nada. **Marcar enviada** exige confirmação explícita de que o contato aconteceu fora do Essenza.
- Cancelamento ou ausência de horário futuro não gera novo lembrete; notas clínicas, anamnese, fotos e documentos não entram nos textos automáticos.
- Sem integração efetiva com WhatsApp, SMS, e-mail, notificações push, contas reais ou banco de dados.
- V14.1 (parcelamentos e abatimentos) e módulos anteriores preservados. HTML completo na raiz em preview.html.


## V16 — Conferência Clínica e Revisão dos Fluxos (30/12/2026)

- Nova **Conferência Clínica Final**, no atendimento, com sete grupos: Chegada, Anamnese, Avaliação, Documentos, Procedimento, Valores cobrados e Finalização.
- **Revisão da anamnese antes de finalizar**; documentos físicos assinados continuam exigindo digitalização completa e conferência manual.
- A profissional precisa confirmar explicitamente a conferência antes de finalizar a sessão em andamento. Qualquer mudança relevante após a confirmação exige nova conferência.
- O resumo vincula termos físicos arquivados, procedimentos cobrados, valores recebidos e a receber, comparativos fictícios, consumos e custos de estoque, resultado, orientações, retorno e eventos da sessão.
- Nova aba **Conferência** na ficha da paciente com visão de cada sessão e resumo imprimível local. O documento é uma visualização de demonstração, NÃO substitui os termos assinados.
- Comparativos de fotos demonstrativas agora podem ser vinculados a uma sessão específica, sem upload de fotografia real.
- Correção de mensagens antigas que ainda anunciavam módulos já existentes como futuros.
- Sessões finalizadas antes da V16 permanecem históricas sem ganharem falsas confirmações retroativas. Dados continuam fictícios.
- **Sem banco, autenticação, prontuário real ou integração com Supabase**. A etapa de infraestrutura continua reservada para o final.


## V16.1 — Complementos administrativos após conclusão (30/12/2026)

- **Concluir atendimento clínico NÃO depende mais de anexar/arquivar termos assinados nem de registrar valores recebidos.** Os registros clínicos essenciais e o **valor cobrado por procedimento** continuam no fluxo profissional.
- Os termos continuam sendo assinados fisicamente; a **digitalização e conferência do arquivo** podem ocorrer depois da conclusão. Para resolver a pendência, vincular o termo ao atendimento correto, anexar todas as páginas e conferir as assinaturas manualmente.
- O pagamento não é presumido nem exigido para finalizar. Uma dívida em aberto permanece visível; recebimentos parciais são abatidos do saldo, inclusive após a conclusão clínica. O parcelamento V14.1 continua disponível.
- **Complementos e pendências** aparecem na tela do atendimento concluído, na etapa Finalização, na ficha da paciente (nova aba Pendências), na Central de Operações e no Dashboard.
- A Central continua mostrando os termos e recebimentos pendentes **mesmo para sessões concluídas**, com acesso direto ao documento e ao lançamento de pagamento.
- A conferência clínica exige apenas os requisitos clínicos e valores cobrados. Documentos digitalizados e pagamentos são **complementos não bloqueantes**; atualizações desses itens não invalidam a revisão clínica anterior.
- Arquivar o termo com assinaturas físicas continua exigindo a verificação de páginas e assinatura. Documentos históricos já arquivados, sessões antigas e pagamentos registrados são preservados.
- Todas as ações são locais e fictícias; sem Supabase, autenticação ou mensageria real. O banco segue reservado para a última etapa.


## V17 — Revisão de fluxos e testes de integração (30/12/2026)

- Integração **Agenda → Atendimento → Finalização**, sincronizando presença e conclusão do agendamento; impedir que um agendamento iniciado seja cancelado pela agenda.
- Preservação dos **Complementos administrativos** pós-atendimento: termos físicos escaneados e recebimentos parciais permanecem pendentes sem impedir a conclusão clínica.
- Portal e Central de Operações testados com criação de agendamento somente após validação e venda com baixa de estoque somente após confirmação de entrega.
- Consumo de materiais impedido em sessões concluídas; múltiplos procedimentos cobrados na mesma sessão podem ter consumo vinculado.
- Custos de materiais passam a utilizar o custo real do lote consumido, quando registrado na compra, mantendo o catálogo padrão separado do custo histórico.
- Novo diagnóstico manual **Verificar vínculos** na Central de Operações (somente leitura), para encontrar associações inconsistentes entre agenda, sessões, documentos, recebimentos e estoque.
- Testes de integração de ponta a ponta em tests/workflow-integration-v17.test.js, junto aos testes unitários anteriores.
- Dados continuam fictícios e locais; **não** usar pacientes reais nem migrar o banco antes da autorização final. Infraestrutura Supabase mantida para a última fase.


## V17.1 — Correções de integração após revisão (30/12/2026)

- Entrada pela ficha integra reserva confirmada e identifica a profissional; conflitos da própria paciente e datas inválidas são rejeitados.
- A presença é sincronizada somente quando confirmada na etapa de chegada. Conferências encerradas preservam a versão da anamnese utilizada; registros antigos sem snapshot são identificados explicitamente.
- Termos são conferidos por procedimento realizado/cobrado; complementos administrativos não bloqueiam a finalização clínica.
- Transferências preservam validade, custo e origem, a margem estimada deduz o custo de mercadorias vendidas e parcelas zeradas são rejeitadas.
- Diagnóstico de vínculos ampliado; nenhuma regularização histórica silenciosa. Ver [regras e validação](docs/V17-1-CORRECOES.md).
- Prévia sincronizada com as fontes por `npm run build:preview`, com verificação em `npm run check`. Seguem dados fictícios; Supabase e autenticação real somente na última fase.

## V18.2 — Navegação mobile e desktop

- Menu organizado pelos módulos em uso, com acesso por “Mais” no celular.
- Lista responsiva de pacientes, nove seções da ficha visíveis sem rolagem horizontal e acesso à ficha durante o atendimento.
- Contexto de retorno validado pela sessão e paciente, inclusive nas visitas a documentos, fotos, anamnese e estoque. Busca da lista preservada.
- Validação automatizada da navegação e HTML independente atualizado. Ver [escopo, testes e limitações](docs/V18-2-NAVEGACAO.md).
- Ambiente exclusivamente fictício; formulários, alertas, relatórios e infraestrutura real continuam nas respectivas fases planejadas.

## V18.3 — Formulários, filtros e ações

- Busca reutilizada nos módulos operacionais; histórico filtrável por situação, procedimentos por categoria, estoque por disponibilidade e financeiro por situação e período da lista.
- Horários livres ligados à profissional ativa correta, agendamento direto da ficha e escolha explícita de um horário disponível.
- Parcelamentos abertos no acordo exato, campos de compra a prazo condicionais, seleção de paciente da venda e comparativos vinculados ao contexto.
- Testes e detalhes: [V18.3 — escopo, validação e limitações](docs/V18-3-FORMULARIOS-FILTROS.md). Sem banco, dados reais ou alteração nas regras de encerramento clínico.

## V18.4 — Central de pendências e alertas
- Uma fila calculada a partir dos registros existentes, sem criar armazenamento de alertas nem duplicar cobranças.
- Indicadores clínicos separados de complementos administrativos; termos assinados e pagamentos continuam complementáveis após finalizar.
- Filtros por categoria, prioridade e prazo, busca textual e ações contextualizadas. Painel inicial usa o mesmo resumo.
- Testes e critérios: [V18.4 — Pendências e alertas](docs/V18-4-PENDENCIAS-ALERTAS.md).

## V18.5 — Relatórios e indicadores gerenciais
- Módulo Relatórios na gestão: atendimentos/produtividade, financeiro e produtos/estoque.
- Intervalo de datas inclusivo e profissional quando houver vínculo; exportação CSV e impressão/PDF do mesmo recorte.
- Critérios de faturamento, caixa, saldos atuais, custos históricos e posição atual de estoque são explicitados; sem estimar dados faltantes ou duplicar parcelas.
- [Critérios e validações V18.5](docs/V18-5-RELATORIOS.md). Dados fictícios locais, sem novas dependências.

## V18.6 — Anamnese compartilhada
- Convite individual para preencher a anamnese no portal fictício, salvar rascunho e enviar à clínica.
- Respostas originais preservadas; preenchimento profissional continua disponível. Conflitos com edição simultânea exigem escolha explícita.
- Revisão profissional, documento da versão conferida, impressão com assinaturas físicas por página, anexos e conferência do arquivo.
- [Fluxo, critérios e validação V18.6](docs/V18-6-ANAMNESE-COMPARTILHADA.md).

## V19.1 — Estrutura técnica
- Uma entrada para carregar, migrar, inicializar e restaurar a demonstração, mantendo a chave de armazenamento existente.
- Estado de navegação, projeção do dashboard, elementos de interface e conversão de horários compartilhados. Sem dependências novas.
- Registro de páginas da clínica e limites de ações/formulários do portal demonstrativo. Não equivalem a autenticação ou permissões reais.
- Prévia e cache offline derivados automaticamente do grafo de dependências; remoção de ciclo entre agenda e administração.
- [Arquitetura, validações e limites V19.1](docs/V19-1-ESTRUTURA-TECNICA.md).

## V19.2 — Acesso unificado e perfis
- Tela inicial única, com Profissional (CPF ou CNPJ do responsável + senha fictícia) e Paciente (CPF + data de nascimento fictícios). Sem cadastro público.
- Quatro perfis: administrador da clínica, profissional administrador, profissional e paciente. O administrador entra por Profissional.
- Em Administração > Funções e equipe, o responsável configura acessos profissionais e permissões por módulo, com níveis consulta/edição/controle. Registro de pacientes e acesso ao portal integrados.
- O login é apenas uma simulação local; não fornece autenticação, segurança de dados ou controle real de autorização. Nenhuma senha real deve ser informada.
- Consulte [fluxo, exemplos e limites da V19.2](docs/V19-2-ACESSOS-E-PERFIS.md).

## V19.3 — Preparação do aplicativo (PWA)
- Identidade visual do ícone unificada, arquivos PNG de 192/512 px, ícone adaptável e ícone Apple. Tela de abertura leve, manifesto único e suporte a HTTPS/localhost.
- Instruções de instalação; prompt nativo quando oferecido pelo navegador. Nada de instalação automática.
- Cache versionado apenas de arquivos estáticos dentro do escopo. Atualizações preparadas em segundo plano e aplicadas mediante confirmação; estado local demonstrativo mantido.
- Estado de conexão e recarga offline demonstrativa; sem sincronização real, sem cache de API ou documentos clínicos.
- Testes automatizados do worker, manifesto e interface de instalação. Teste E2E opcional: `npm run test:browser` (Playwright/Chromium necessários apenas para testes, não para usar o Essenza).
- [V19.3 — instalação, validação e estratégia proposta para V20](docs/V19-3-PWA-E-PUBLICACAO.md). A prévia HTML independente não instala o PWA.

## V20.2 — Preparação da hospedagem e sincronização

O código permanece independente de bibliotecas de runtime. `npm run build` gera o pacote estático `dist/`, `npm run preview` serve essa distribuição e `npm run dev` abre a versão modular em desenvolvimento (porta padrão 4173, configurável). O build conserva o PWA e a interface V19.3; o arquivo de preview autocontido continua disponível para conferência fora do build. Consulte [V20.2: importação e sincronização](docs/V20-2-IMPORTACAO-E-SYNC.md). Banco de dados ainda não conectado. Desenvolvimento pela main do GitHub, Lovable sem prompts de geração e SQL futuro manual pelo responsável.
