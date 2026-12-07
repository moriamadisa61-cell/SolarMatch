import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { resolve, relative, extname } from 'node:path'
import { readdirSync, statSync } from 'node:fs'

const rootDir = process.cwd()

// Automatically find all HTML pages in the project
function getHtmlEntries(directory = rootDir, entries = {}) {
  const files = readdirSync(directory)

  for (const file of files) {
    if (['node_modules', 'dist', '.git'].includes(file)) {
      continue
    }

    const fullPath = resolve(directory, file)

    if (statSync(fullPath).isDirectory()) {
      getHtmlEntries(fullPath, entries)
    } else if (extname(file) === '.html') {
      const name = relative(rootDir, fullPath)
        .replace(/\\/g, '/')
        .replace(/\.html$/, '')

      entries[name] = fullPath
    }
  }

  return entries
}

export default defineConfig({
  plugins: [
    tailwindcss(),
  ],

  build: {
    rollupOptions: {
      input: getHtmlEntries(),
    },
  },
})