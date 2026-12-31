# V19.3 — Preparação do aplicativo e publicação

## Um aplicativo, quatro perfis

A entrada única permanece com Profissional (administrador da clínica, profissional administrador ou profissional) e Paciente. O manifesto aponta sempre para a mesma tela de login. Não há aplicativos separados, registro público, autenticação real, alteração do banco existente ou projeto Lovable criado nesta versão.

## Instalação e identidade

- Ícone Essenza com o verde da identidade aprovada, letra e minúscula e ponto bege. Ícones PNG 192×192 e 512×512, PNG adaptável 512×512 com fundo integral e ícone Apple 180×180. Os SVGs são os arquivos vetoriais de origem. A tela inicial de carregamento é leve e substituída pelo login após inicializar.
- Manifesto único e escopo relativo, permitindo hospedar o app em um subdiretório. Em ambiente de teste, executar `npm run dev` e abrir `http://localhost:4173`. Em operação, o endereço precisa ser servido por HTTPS.
- Android: usar “Instalar Essenza” se o navegador oferecer o prompt, ou usar a opção correspondente no menu. iPhone/iPad: Safari > Compartilhar > Adicionar à Tela de Início; habilitar Abrir como App quando disponível. Desktop: usar o recurso de instalação do navegador que o suporta.
- A prévia HTML autocontida é somente para experimentar a interface, não instala o service worker, não referencia manifesto ou ícones externos. O modo de tela instalada respeita áreas seguras.

## Cache e atualização

O service worker carrega a lista de arquivos estáticos já derivada das dependências do projeto e dos ícones. Não grava respostas de API, requisições de escrita, parâmetros dinâmicos, arquivos de outros escopos, URLs externas ou documentos clínicos. O cache identifica versão e escopo. Uma atualização só fica disponível depois de todos os recursos serem baixados; falha preserva a versão anterior. O cache ativo mantém as fontes da mesma versão enquanto a atualização está em espera. Limpeza de caches afeta apenas versões anteriores com o mesmo escopo; caches legados sem identificação de escopo não são apagados automaticamente.

Ao receber aviso de atualização, concluir os formulários e salvar os rascunhos, depois confirmar Atualizar. Só após troca do controlador o aplicativo recarrega, retornando ao login simulado. Dados demonstrativos já salvos em localStorage permanecem. Se outra aba ativar a atualização, a aba atual informa que está pronta para recarregar, sem recarga automática. O indicador offline usa o estado de conexão informado pelo navegador, não atesta disponibilidade do servidor.

Sem conexão após cache completo, a demonstração pode ser reaberta e usada com dados fictícios daquele navegador. Não há sincronização, fila de envio, durabilidade clínica ou suporte a uso offline de prontuários reais. A V20 deverá reavaliar o trabalho offline para dados sensíveis; por padrão, não armazenar registros clínicos reais ou credenciais no cache e não simular sucesso se uma gravação remota não ocorreu.

## Validação

- `npm run check`: sintaxe, geração sincronizada e regressão, testes de manifesto/PNG, elegibilidade, registro do service worker, atualização consentida, ativação, escopo e exclusão de requisições dinâmicas, cache incompleto, perda de conexão e fallback.
- `npm run test:browser`: teste E2E no Chromium em 390×844 e 1440×900, login dos quatro perfis, navegação, limites de permissões, largura das páginas, cadastro e recarga offline. Instalação real no dispositivo, Safari/iOS e teste manual de dispositivo não são substituídos por emulação. O Playwright é usado apenas no teste, sem dependência de runtime: `npm install --no-save --package-lock=false playwright@1.51.1`, `npx playwright install chromium`, depois `npm run test:browser`.

## Estratégia proposta para V20 (a aprovar antes de executar)

1. Escolher a infraestrutura definitiva: projeto único Essenza, manter GitHub como fonte de verdade; confirmar se será Supabase externo ou o backend do Lovable Cloud. Definir ambiente de teste, produção, domínio e publicação HTTPS. Não criar recursos nem usar créditos sem aprovação.
2. Modelar o banco por organização (clínica), pessoas/pacientes e vínculos com profissionais, agendamentos, sessões, anamnese versionada/solicitações, termos e anexos, fotos, estoque/movimentações, financeiro, parcelas e recebimentos. Planejar migrações reversíveis, transações e integridade referencial; não transportar os dados fictícios para produção.
3. Autenticação e autorização reais, avaliadas no servidor: contas individuais, associações à clínica, restrição por paciente e profissional, permissões administrativas explícitas e auditoria. CPF/CNPJ são identificadores; CPF/data de nascimento não bastam para proteger prontuários. Confirmar fluxo de verificação segura de identidade da paciente (por exemplo, código de uso único em canal previamente verificado no cadastro), criação e recuperação de conta pelo fluxo da clínica. Não armazenar senhas locais ou utilizar a senha fictícia da demonstração.
4. Integrar armazenamento privado de fotos e termos, controle de acesso por registro e URLs temporárias, backups/restauração testados, trilha de alterações, sincronização autorizada, tratamento de falhas sem duplicidade e controles de sessão.
5. Homologar em ambiente separado, com dados fictícios primeiro. Revisar permissões de servidor, isolamento de clínicas/usuários, expiração de sessão, fluxos de atendimento/anamnese/financeiro/estoque, qualidade mobile e desktop e Android/iOS real.
6. Somente após aprovação da homologação, publicar no domínio definitivo, configurar backup, monitoramento e plano de reversão. Liberar piloto a usuários autorizados; cadastrar dados reais apenas após a aprovação da segurança e operação.

Referências técnicas:
- MDN — Making PWAs installable: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable
- Apple — adicionar site à tela de início no Safari: https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/ios
