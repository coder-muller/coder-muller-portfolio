@AGENTS.md

# Gastar pouca máquina

As conferências continuam todas. O que muda é não repetir nem empilhar trabalho.

- `bun run build` já confere os tipos. Não rode `tsc` no mesmo comando.
- Enquanto edita, use `bunx tsc -b` e `bun run lint`. O build fica para antes do
  commit ou para quando for preciso ver a página pronta.
- No máximo duas tarefas pesadas ao mesmo tempo, contando todos os agentes: build,
  navegador sem janela, `ffmpeg`, conversão de imagens. Antes de começar outra,
  veja a carga com `uptime`: acima do número de núcleos, espere.
- Um script avulso de navegador tem limite de tempo e termina com
  `await browser.close(); process.exit(0)`. Sem isso, o processo pode ficar vivo
  depois de terminar.
- Reaproveite o servidor que já está de pé. Ao terminar, encerre só o que você
  abriu, pela porta.
- Não meça quadros por segundo com um build rodando, nem no Modo Pouca Energia
  (`pmset -g | grep lowpowermode`): ele limita o Chrome a 30.
