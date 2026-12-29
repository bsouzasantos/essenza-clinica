# Essenza V5 — experiência clínica fictícia

## Escopo
Evolução funcional no próprio protótipo, sem banco de dados ou Lovable Cloud, preservando o layout mobile aprovado e o design da V3 para computador.

- Catálogo: consulta e cadastro de procedimentos fictícios, categoria, duração e descrição.
- Planos por paciente: procedimento, título, objetivo, número de sessões e andamento.
- Iniciar uma sessão a partir do plano: atendimento guiado existente com vínculo ao plano.
- Linha do tempo: eventos de abertura, pausas, etapas e conclusão por paciente.
- Agendamentos: serviços ativos do catálogo demonstrativo.
- Os dados ficam no localStorage do navegador; são migrados suavemente do formato V3.
- O portal, a base de dados, fotos reais, assinaturas e estoque NÃO foram implementados.

## Teste manual sugerido

1. Abra /preview.html ou execute python3 -m http.server 4173 e abra o aplicativo.
2. Navegue no menu lateral para Procedimentos e adicione um serviço fictício.
3. Entre em Pacientes > Marina Oliveira > Tratamentos. Confira o plano fictício; crie outro.
4. Clique Iniciar sessão no plano; percorra a jornada com observações fictícias.
5. Finalize a sessão, volte à ficha da paciente e verifique progresso e Linha do tempo.
6. Recarregue o navegador: o plano e os registros devem continuar.
7. Use Restaurar demonstração para descartar todos os testes locais.
8. Teste no celular e no computador. Nenhuma informação deve depender de rede remota.

## Limitações

Esta é uma simulação para validação de fluxo e interface; não oferece controle de acesso, prontuário legal, backup de dados, sincronização entre dispositivos ou armazenamento seguro de fotografias. **Não utilizar com pacientes reais.** O código proposto de banco em docs/database/ESSENZA-CORE-REVISAO.sql continua apenas para revisão e não foi aplicado.
