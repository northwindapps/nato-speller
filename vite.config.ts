import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** Writes sw.js with the list of built files, versioned by their content. */
function offline(): Plugin {
  let root = ''
  let outDir = ''
  return {
    name: 'offline',
    apply: 'build',
    configResolved(config) {
      root = config.root
      outDir = join(config.root, config.build.outDir)
    },
    closeBundle() {
      const files = readdirSync(outDir, { recursive: true, encoding: 'utf8' })
        .map((f) => join(outDir, f))
        .filter((f) => statSync(f).isFile() && relative(outDir, f) !== 'sw.js')
        .sort()
      const template = readFileSync(join(root, 'sw.template.js'), 'utf8')
      const hash = createHash('sha256').update(template)
      for (const f of files) hash.update(relative(outDir, f)).update(readFileSync(f))
      const urls = files.map((f) => relative(outDir, f).split(sep).join('/'))
        .map((f) => (f === 'index.html' ? './' : f))
      writeFileSync(join(outDir, 'sw.js'), template
        .replace('__VERSION__', () => JSON.stringify(hash.digest('hex').slice(0, 12)))
        .replace('__FILES__', () => JSON.stringify(urls)))
    },
  }
}

export default defineConfig({ base: './', plugins: [react(), offline()] })
