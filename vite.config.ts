import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))

// Os endereços que o Müller Calendar usa por dentro (ver calendar/README.md).
const api = {
  'auth-constants': 'auth/constants',
  'images-shared': 'images/shared',
  'spaces-shared': 'spaces/shared',
  'admin-shared': 'admin/shared',
  'audit-shared': 'audit/shared',
  'calendar-shared': 'calendar/shared',
  'calendar-recurrence': 'calendar/recurrence',
  'calendar-rule': 'calendar/recurrence-rule',
  holidays: 'calendar/holidays',
}

// O que a demonstração do calendário nunca abre é trocado por um módulo vazio, e
// não chega a quem visita (ver calendar/unseen.ts).
const UNSEEN =
  /\/(lazy-(create-space-dialog|export-panel|passkey-nudge|search-palette|space-switcher-panel)|auth\/lazy-client|account\/mutations|spaces\/space-mutations)$/

function leaveOutUnseen(): Plugin {
  return {
    name: 'leave-out-unseen',
    enforce: 'pre',
    resolveId(source, importer) {
      const serverOnly =
        source === 'zod' && importer?.endsWith('/calendar/api/calendar/recurrence.ts')
      const unseen = importer?.includes('/calendar/web/') && UNSEEN.test(source)
      return serverOnly || unseen ? here('./calendar/unseen.ts') : null
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ isSsrBuild }) => ({
  plugins: [leaveOutUnseen(), react(), tailwindcss()],
  resolve: {
    alias: [
      { find: /^@\//, replacement: here('./calendar/web/') },
      { find: '@workspace/ui/globals.css', replacement: here('./calendar/ui/styles/globals.css') },
      { find: /^@workspace\/ui\//, replacement: here('./calendar/ui/') },
      ...Object.entries(api).map(([name, file]) => ({
        find: `api/${name}`,
        replacement: here(`./calendar/api/${file}.ts`),
      })),
    ],
  },
  build: isSsrBuild
    ? { outDir: 'node_modules/.prerender', copyPublicDir: false }
    : {
        rollupOptions: {
          // só abre os ícones que a página usa, não os milhares da biblioteca
          experimental: { lazyBarrel: true },
          input: { main: here('./index.html'), calendar: here('./calendar/index.html') },
        },
      },
}))
