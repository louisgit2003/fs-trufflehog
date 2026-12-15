import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

function isPublicSupabaseKey(key: string) {
  if (/^sb_publishable_[\w-]+$/.test(key)) return true
  if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(key)) return false

  try {
    // Older local stacks still issue an anon key as a JWT.
    const payload: unknown = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString('utf8'))
    return typeof payload === 'object' && payload !== null && 'role' in payload && payload.role === 'anon'
  } catch {
    return false
  }
}

export default defineConfig(({ mode }) => {
  const { VITE_SUPABASE_PUBLISHABLE_KEY: key } = loadEnv(mode, process.cwd(), 'VITE_SUPABASE_')
  if (key && !isPublicSupabaseKey(key)) {
    throw new Error('VITE_SUPABASE_PUBLISHABLE_KEY muss ein öffentlicher Supabase Publishable Key oder ein älterer anon-Key sein.')
  }

  return {
    plugins: [react(), tailwindcss()],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('/node_modules/@supabase/')) return 'supabase'
            if (/\/node_modules\/(?:motion|motion-dom|motion-utils|framer-motion)\//.test(id)) return 'motion'
          },
        },
      },
    },
  }
})
