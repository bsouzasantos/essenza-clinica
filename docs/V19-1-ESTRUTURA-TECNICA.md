# V19.1 — Preparação técnica

## Organização

- `src/demo-data.js`: entrada única para inicializadores existentes, preservando ordem, migração de sessões, chave `essenza-demo-prototipo-v1` e versão de dados 1. A restauração explícita reinicializa também estados transitórios.
- `src/app-state.js`: estado inicial da interface e projeção dos indicadores do painel, sem persistir projeções duplicadas.
- `src/ui-kit.js`: mesmos elementos visuais, escape HTML e formatador monetário compartilhado.
- `src/time-utils.js`: conversor de horário reutilizado, removendo dependência circular entre agenda e administração; API anterior preservada.
- `src/patient-environment.js`: separação de ações, formulários e modais do portal na demonstração. A clínica possui registro explícito de páginas e o portal mantém sua renderização própria. Solicitações validam a paciente selecionada; troca de paciente fecha modal anterior.
- `scripts/project-assets.mjs`: dependências transitivas do app modular, recursos locais do HTML e manifesto. A prévia e o cache são gerados juntos e conferidos no CI; a ativação do cache remove apenas caches anteriores do Essenza.
- `scripts/check-sources.mjs`: verifica sintaxe de fontes e ferramentas sem lista manual de módulos.

## Garantias e limites

Não há banco de dados, login, permissões reais, isolamento de armazenamento, migração remota, novos módulos ou redesign. A separação é apenas de interface/eventos: o ambiente de demonstração continua compartilhando dados fictícios locais e permitindo alternar perfis. Ver V20 para autenticação, autorização e privacidade reais. A redução de processamento vem da reutilização da projeção do painel e do formatador, não de benchmark de desempenho ou garantia de velocidade.

Execute `npm run build:preview` após alterações de fontes. Execute `npm run check` para verificar sintaxe, artefatos gerados e toda a regressão. Testes da nova arquitetura cobrem preservação de dados, restauração, projeções, arquivos transitivos, limites de interface e solicitações no portal. Os testes de HTML utilizam DOM mínimo via VM; não substituem validação em navegador real.
