import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

process.loadEnvFile('.env') // DATABASE_URL etc., the same file Next.js reads

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: {
    include: ['tests/**/*.test.ts'],
    fileParallelism: false, // both files use the same database
  },
})
