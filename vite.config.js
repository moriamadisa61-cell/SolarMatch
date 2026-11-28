import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'node:path'

export default defineConfig({
  plugins: [
    tailwindcss(),
  ],

  build: {
    rollupOptions: {
      input: {
        main: resolve(process.cwd(), 'index.html'),
        register: resolve(process.cwd(), 'register.html'),
        solar: resolve(process.cwd(), 'solar.html'),
      },
    },
  },
})