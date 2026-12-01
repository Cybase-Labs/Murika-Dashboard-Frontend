import path from 'path'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'

function createProxyTarget(value: string, localPrefix: string) {
  try {
    const target = new URL(value)
    const basePath = target.pathname.replace(/\/+$/, '')

    return {
      target: target.origin,
      changeOrigin: true,
      secure: true,
      rewrite: (requestPath: string) =>
        `${basePath}${requestPath.replace(localPrefix, '')}`,
    }
  } catch {
    return undefined
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiProxy = createProxyTarget(
    env.VITE_PUBLIC_API_BASE_URL || '',
    '/__murika-api'
  )
  const fileProxy = createProxyTarget(
    env.VITE_PUBLIC_API_FILE_URL || env.VITE_PUBLIC_API_BASE_URL || '',
    '/__murika-files'
  )

  return {
    plugins: [
      tanstackRouter({
        target: 'react',
        autoCodeSplitting: true,
      }),
      react(),
      tailwindcss(),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      proxy: {
        ...(apiProxy ? { '/__murika-api': apiProxy } : {}),
        ...(fileProxy ? { '/__murika-files': fileProxy } : {}),
      },
    },
  }
})
