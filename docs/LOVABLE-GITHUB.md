# Estratégia GitHub + Lovable Cloud sem geração paga

- Fonte única de código: `main` do GitHub. Alterações sempre autorizadas previamente pelo usuário.
- Lovable será usado para infraestrutura e pré-visualização, não para enviar prompts de geração de código.
- A sincronização oficial do Lovable, quando iniciada no projeto novo, cria um repositório GitHub novo e ativa sync bidirecional. Não criaremos um repositório não sincronizável por acidente.
- O conector GitHub atualmente disponível nesta sessão NÃO oferece a ação de criar novos repositórios. Este pacote é um ponto de partida local, não um commit remoto.
- Lovable Cloud pode consumir créditos de execução, mesmo sem prompts de construção. Verificar franquias e limites antes de ativar.
- Migrations de banco ficarão no repositório e serão aplicadas de forma controlada; um push Git não aplica migrations automaticamente.
- Nunca colocar `service_role`, segredos nem dados clínicos em código frontend.
- Este protótipo é apenas demonstração com dados fictícios em armazenamento local. Não usar com pacientes reais.

Fontes oficiais:
- https://docs.lovable.dev/integrations/github
- https://lovable.dev/pricing

## Envio da V3 para um repositório novo

Neste momento `bsouzasantos/essenza-clinica` não foi encontrado na conta GitHub conectada. A integração GitHub desta conversa permite criar arquivos e commits na `main` de um repositório existente, mas não criar o repositório.

1. Criar um repositório **privado** vazio chamado `essenza-clinica` em https://github.com/new, sem README inicial, `.gitignore` ou licença.
2. Enviar a pasta fornecida para a `main` (incluindo `.github/workflows/ci.yml`); ou disponibilizar o repositório na conexão ChatGPT GitHub para que os arquivos sejam enviados aqui na `main` após autorização.
3. Aguardar aprovação de projeto Lovable e integração GitHub antes de qualquer sincronização. Não executar o agente de geração de código.
4. Não ativar banco de dados real até existirem autenticação, permissões, auditoria e testes de isolamento dos pacientes.

A V3 é uma aplicação demonstrativa sem banco remoto. A adoção futura de React/TypeScript e o vínculo com Lovable Cloud são decisões separadas.
