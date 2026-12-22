// Último passo do build: escreve a página já montada, e o CSS dela, dentro do
// dist/index.html. O texto aparece antes de qualquer JavaScript chegar.
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const dist = resolve('dist')
const server = resolve('node_modules/.prerender')
const { render } = await import(pathToFileURL(`${server}/prerender.js`).href)
rmSync(server, { recursive: true })

function swap(html, pattern, text) {
  if (!pattern.test(html)) throw new Error(`prerender: ${pattern} não está no index.html`)
  return html.replace(pattern, () => text)
}

let html = readFileSync(`${dist}/index.html`, 'utf8')
html = swap(html, /<div id="root"><\/div>/, `<div id="root">${render()}</div>`)

const sheet = /<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/
const css = readFileSync(dist + html.match(sheet)?.[1], 'utf8')
html = swap(html, sheet, `<style>${css}</style>`)

const font = readdirSync(`${dist}/assets`).find((f) => /^host-grotesk-latin-wght.*\.woff2$/.test(f))
if (!font) throw new Error('prerender: a fonte do título mudou de nome')
html = swap(
  html,
  /<title>/,
  `<link rel="preload" as="font" type="font/woff2" crossorigin href="/assets/${font}" />\n    <title>`,
)
writeFileSync(`${dist}/index.html`, html)
console.log(`✓ página pronta no HTML (${Math.round(html.length / 1024)} kB)`)
