// O que o app abre só quando alguém pede e a demonstração nunca pede: exportar,
// pesquisar, trocar de espaço, criar passkey, sair da conta. Estes nomes tomam o
// lugar dos módulos originais (ver vite.config.ts), que assim nem são baixados.
const nothing = () => null
const skip = () => {}

export const LazyExportPanel = nothing
export const preloadExportPanel = skip
export const LazySearchPalette = nothing
export const preloadSearchPalette = skip
export const LazySpaceSwitcherPanel = nothing
export const preloadSpaceSwitcherPanel = skip
export const LazyCreateSpaceDialog = nothing
export const preloadCreateSpaceDialog = skip
export const LazyPasskeyNudge = nothing
export const preloadPasskeyNudge = skip
export const authClient = {}
export const preloadAuthClient = skip
export const useSignOut = () => ({ isPending: false, mutate: skip })
export const useSetActiveSpace = () => ({ mutateAsync: async () => {} })

// `recurrence.ts` declara um esquema do zod que só o servidor de verdade usa. A
// declaração roda sobre este objeto, que aceita qualquer encadeamento.
type Anything = (() => Anything) & { [key: string]: Anything }
export const z: Anything = new Proxy(() => z, { get: () => z }) as unknown as Anything
