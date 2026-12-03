import { fileURLToPath, URL } from 'node:url'
import type { Connect, Plugin, ProxyOptions } from 'vite'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

/** One .env for the whole application, in the repository root. */
const envDir = fileURLToPath(new URL('..', import.meta.url))

/** Local path the frontend posts to; the dev server forwards it to AI_FLOW_URL. */
export const FLOW_PROXY_PATH = '/api/flow'

/**
 * Proxy for the AI flow. The API key is added here, on the server side, so it never
 * ends up in the browser bundle (that is why the variables have no VITE_ prefix).
 */
function flowProxy(flowUrl: string, apiKey: string): Record<string, ProxyOptions> {
  let target: URL
  try {
    target = new URL(flowUrl)
  } catch {
    return {}
  }
  return {
    [FLOW_PROXY_PATH]: {
      target: target.origin,
      changeOrigin: true,
      rewrite: () => `${target.pathname}${target.search}`,
      headers: apiKey ? { 'x-api-key': apiKey } : {},
    },
  }
}

/** Without a (valid) AI_FLOW_URL: answer with a clear message instead of a bare 404. */
function flowNotConfigured(): Plugin {
  const handler: Connect.NextHandleFunction = (_req, res) => {
    res.statusCode = 503
    res.setHeader('Content-Type', 'application/json')
    res.end(
      JSON.stringify({
        error:
          'AI_FLOW_URL ontbreekt of is ongeldig in .env. Herstart de dev-server na het invullen.',
      }),
    )
  }
  return {
    name: 'flow-not-configured',
    configureServer: (server) => void server.middlewares.use(FLOW_PROXY_PATH, handler),
    configurePreviewServer: (server) => void server.middlewares.use(FLOW_PROXY_PATH, handler),
  }
}

export default defineConfig(({ mode }) => {
  // '' = load every variable, not only VITE_ ones. These stay in Node and are not exposed.
  const env = loadEnv(mode, envDir, '')
  const proxy = flowProxy(env.AI_FLOW_URL ?? '', env.AI_FLOW_API_KEY ?? '')
  const configured = Object.keys(proxy).length > 0

  return {
    // Relative base so the build can be hosted from any sub path.
    base: './',
    envDir,
    plugins: [vue(), ...(configured ? [] : [flowNotConfigured()])],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: { port: 8001, strictPort: true, proxy },
    preview: { proxy },
    test: {
      include: ['tests/**/*.test.ts'],
      environment: 'node',
    },
  }
})
