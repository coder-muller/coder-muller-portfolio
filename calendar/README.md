# Müller Calendar, dentro do portfólio

`web/`, `ui/` e `api/` são cópias sem alteração de
[coder-muller/muller-calendar](https://github.com/coder-muller/muller-calendar)
(commit `6be7e6a`, licença MIT em `LICENSE`): a tela do calendário e tudo o que
ela importa. Para atualizar, copie os arquivos de novo; não edite aqui.

Ficou de fora o que a demonstração nunca abre (exportar, pesquisar, conta,
trocar de espaço). `vite.config.ts` troca esses imports por `unseen.ts`, para
que ninguém baixe código que não vai ver.

São daqui só:

- `server.ts`: responde às rotas `/api` com uma semana de exemplo, em memória.
- `main.tsx`: monta as rotas que a tela usa e avisa a janela do portfólio.
- `demo.ts`: o cursor que usa o app sozinho, com eventos de mouse de verdade.
- `unseen.ts`: os substitutos vazios do que ficou de fora.
- `index.html`: a página exibida na janela.
