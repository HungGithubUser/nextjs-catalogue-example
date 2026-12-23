import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

process.loadEnvFile('.env') // DATABASE_URL etc., the same file Next.js reads

export default defineConfig({
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // Next.js handles this import itself; outside Next.js it needs an (empty) file.
      'server-only': 'next/dist/compiled/server-only/empty.js',
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    fileParallelism: false, // both files use the same database
  },
})
