# Essenza V20.2 — Preparação de importação e sincronização

**Base:** V20.1 / commit `fdc8a6537024e0e48675eff0f794d1e7c4b97f32`. **Aplicação:** 0.20.2. Somente dados fictícios. Nenhum banco, usuário real, migração ou publicação autorizado nesta etapa.

## Regras de trabalho

- Desenvolvimento, arquivos, correções e validações na branch `main` do GitHub. A sincronização do Lovable deve acompanhar a fonte de código definida uma vez, não criar dois repositórios ativos.
- Lovable somente infraestrutura, sincronização e preview; não pedir à IA que gere/reescreva código, nem autorizar compra de créditos. SQL/migrations reais serão escritos, versionados e entregues ao responsável para execução manual no SQL editor, somente após aprovação da etapa correspondente. Um commit não significa que o SQL foi aplicado.
- Não ativar Cloud nesta fase. Uso de backend em funcionamento pode consumir a franquia de execução mesmo sem prompt ou SQL gerado pela IA; não prometer operação com custo zero. Antes de dados reais, confirmar condições contratuais para dados clínicos, termos, segurança e continuidade definidos em V20.1.
- Não alterar o projeto antigo nem a visibilidade da origem GitHub. Nenhum dado de pacientes reais, segredo, token ou arquivo clínico faz parte da importação.

## Ajustes de compatibilidade no GitHub

- Comandos convencionais `npm run dev`, `npm run build`, `npm run preview`, `npm start`, `npm run check`. Node >=20, lockfile sem dependências de execução.
- O build em `dist/` copia exatamente a página inicial, CSS, módulos importados, manifesto, ícones e service worker; não publica documentação, scripts SQL, dados externos, testes ou a prévia HTML autocontida. Não há bundler/reconstrução visual.
- Servidor local Node com configuração de host/porta por `--host`, `--port` ou variáveis HOST/PORT; apenas recursos allowlist. `npm run dev -- --host 0.0.0.0 --port 4173` para a rede local e `npm run build && npm run preview` para o build. O servidor é para preview local; em Lovable usar a infraestrutura nativa.
- A V19.3 visual e suas validações permanecem; incremento técnico 0.20.2 atualiza a versão de cache. GitHub Actions testa a distribuição estática em Chromium para celular e desktop, além da suíte de regressão e verificação de recursos. A demonstração fica local até haver integração real.
- O Lovable pode reconstruir código importado para seu stack. A compatibilidade final depende do resultado real do importador/preview; não assumir que ele manterá todas as fontes. Se o importador exigir geração não gratuita, ativação de Cloud ou modificações de UI, parar antes de confirmar.

## Vinculação — ação manual quando necessário

A documentação oficial atual diz que Git sync não importa um repositório existente na primeira conexão; cria um repo novo para o projeto. O caminho suportado para começar com código existente é baixar ZIP do GitHub e usar **Import project to Lovable → Upload code** na nova área de trabalho.

1. No repositório `bsouzasantos/essenza-clinica` abrir a branch main, usar Code → Download ZIP. Este ZIP deve conter a V20.2 validada; não usar o HTML demonstrativo como código-fonte.
2. No workspace do proprietário, abrir o painel Lovable, **+ → Import project to Lovable → Upload code**. Escolher o ZIP da main. Verificar explicitamente a marca Free/gratuito para a primeira importação e que não provisionará Cloud. Se não houver garantia de importação sem créditos e sem ativar banco, **não prosseguir**. Não enviar mensagens a um projeto existente nem criar projeto por prompt.
3. Conferir nome Essenza Clínica e preview do novo projeto. Se uma conta ou dispositivo não permitir fazer o upload, solicitar que o responsável efetue esta etapa. Não publicar.
4. No projeto novo, abrir More → Developer → Git/GitHub (ou Configurações → GitHub na UI vigente). Conferir conta, branch e opções. Como a primeira sincronização cria repositório, pedir autorização expressa **antes** de trocar o repo principal ou criar a conexão que exija a mudança. Recomendação: privado, branch main; manter a origem e seu histórico intactos.
5. Se o responsável aprovar o repo sincronizado, registrar o ID/URL do novo projeto e do repositório, confrontar conteúdo e build com os arquivos atuais, reaplicar fontes/testes preservando o scaffolding indispensável à hospedagem, validar um commit não funcional e conferir preview. Tratar divergências por ocorrência, sem reescrever o app. Continuar todos os commits apenas pela main sincronizada.

## Aceite e estado

- Preparação local e GitHub: build estático, manifesto e lista offline, rotas HTTP, regressão. O artefato dist é gerado a partir do código rastreado.
- A etapa não está inteiramente concluída enquanto o novo projeto, o custo zero da importação, a sincronização real e o preview do Lovable não forem comprovados. Caso uma ação dependa do usuário, registrar o bloqueio e aguardar. Não iniciar V20.3/banco antes disso.

Fontes oficiais:
- https://docs.lovable.dev/integrations/github
- https://docs.lovable.dev/introduction/faq
- https://lovable.dev/free-import
- https://docs.lovable.dev/features/cloud
