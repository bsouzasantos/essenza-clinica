# V19.2 — Entrada unificada e perfis demonstrativos

## Como experimentar

Abra `preview.html` ou sirva `index.html` localmente. A tela inicial contém somente Profissional e Paciente. Abra “Experimentar com dados fictícios” para selecionar e preencher um exemplo, depois clique em Entrar. Todos os números abaixo são deliberadamente fictícios e não correspondem a CPFs/CNPJs válidos.

| Perfil | Identificação fictícia | Credencial de demonstração |
|---|---|---|
| Administrador da clínica | 00000000001 ou 00000000000100 | essenza-demo |
| Profissional administrador (Helena) | 00000000002 | essenza-demo |
| Profissional (Lívia) | 00000000003 | essenza-demo |
| Profissional (Camila) | 00000000004 | essenza-demo |
| Paciente (Marina) | 00000000101 | 15/04/1992 |

A senha de demonstração é fixa, não é uma senha real. A seleção de exemplo faz preenchimento, não autenticação automática. Sair limpa o estado da interface; recarregar exige novo login fictício. Os dados fictícios anteriores permanecem na mesma chave.

## Perfis e permissões

- Administrador da clínica: todos os módulos; único perfil que configura acessos, concede permissões e restaura a demonstração.
- Profissional: módulos clínicos, cadastro e portal das pacientes, agenda própria, registro clínico de valor cobrado e recebimento no atendimento, consumo vinculado ao atendimento.
- Profissional administrador: módulos clínicos e os módulos administrativos explicitamente concedidos.
- Paciente: somente o portal da paciente selecionada pelo login, sem seletor de outras pacientes e sem retorno para o ambiente clínico. A prévia de paciente na área da equipe continua disponível para conferir o fluxo fictício da anamnese.

Em Administração > Funções e equipe > Acessos profissionais, o administrador define CPF fictício, perfil, situação e permissões por módulo. O login subsequente reflete a configuração. Para novos profissionais, o cadastro e a configuração de acesso são etapas separadas; profissional inativa não consegue entrar. Em Pacientes, o novo cadastro exige CPF fictício e data de nascimento, e o acesso de cadastros existentes pode ser ajustado em “Acesso ao portal” na ficha.

Níveis: sem acesso (módulo oculto), visualizar (consulta e exportação se existir), visualizar e editar (ações usuais) e controle do módulo (inclui as ações especiais existentes, por exemplo renegociação, cancelamento geral da agenda, dispensa de comunicação e inativação de profissional/sala). Onde o módulo não possui ações especiais, edição e controle têm o mesmo efeito. Controle nunca concede gestão de credenciais. As operações que envolvem módulos adicionais verificam também as permissões necessárias para esses módulos. Recebimentos e consumo clínico vinculados continuam acessíveis no atendimento, mesmo sem gestão administrativa geral.

## Estrutura e limitações

`access-demo.js` centraliza o cadastro e a verificação demonstrativa; `access-policy.js` aplica guardas de páginas, ações e formulários; `access-view.js` e `access.css` implementam a tela e as configurações mantendo os componentes existentes. A migração é idempotente e não cria registros administrativos adicionais além da configuração de acesso. Não foram adicionadas dependências de runtime.

Os perfis e o login são somente uma simulação de interface; dados permanecem no navegador e podem ser acessados tecnicamente. Não há garantia de confidencialidade, identidade ou autorização por paciente/registro/profissional. Os dados de nascimento e identificadores servem somente ao fluxo demonstrativo; não são autenticação suficiente para prontuários reais. A V20 deverá definir autenticação individual segura, recuperação de conta, permissões por registro, verificação no servidor, armazenamento e auditoria privados. Não utilizar dados ou credenciais reais.

A regressão antiga entra explicitamente como administrador fictício e conserva as suas verificações funcionais. A suíte da V19.2 cobre entrada/saída, migração, cadastros, perfis, acesso restrito de paciente, permissão por módulo, limitações de agenda e operações clínicas. A prévia é validada em VM com DOM mínimo; o CSS possui regras responsivas, mas essa validação não substitui inspeção visual em navegador real.
