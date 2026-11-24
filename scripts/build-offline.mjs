import { Buffer } from 'node:buffer'
import { log } from 'node:console'
import { randomUUID } from 'node:crypto'
import { readFile, rename, rm, writeFile } from 'node:fs/promises'
import { fileURLToPath, URL } from 'node:url'
import { build } from 'vite'

const root = new URL('../', import.meta.url)
const result = await build({
  root: fileURLToPath(root),
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    write: false,
    lib: {
      entry: fileURLToPath(new URL('src/main.tsx', root)),
      formats: ['iife'],
      name: 'AetherLab',
      fileName: 'aetherlab',
      cssFileName: 'aetherlab',
    },
  },
})

const [bundle] = Array.isArray(result) ? result : [result]
const script = bundle.output.find((file) => file.type === 'chunk' && file.isEntry)
const style = bundle.output.find((file) => file.type === 'asset' && file.fileName === 'aetherlab.css')
if (bundle.output.length !== 2 || !script || !style || script.imports.length || script.dynamicImports.length) {
  throw new Error('The offline build must contain only a self-contained entry script and stylesheet.')
}

function dataUrl(type, contents) {
  return `data:${type};charset=utf-8;base64,${Buffer.from(contents).toString('base64')}`
}

const template = await readFile(new URL('index.html', root), 'utf8')
const entry = '<script type="module" src="/src/main.tsx"></script>'
if (!template.includes(entry) || !template.includes('</head>')) {
  throw new Error('Could not locate the application entry and head in index.html.')
}

// Data URLs keep the generated CSS and JavaScript safe inside HTML and require no other files.
const page = template
  .replace('</head>', `  <link rel="stylesheet" href="${dataUrl('text/css', style.source)}" />\n  </head>`)
  .replace(entry, `<script defer src="${dataUrl('text/javascript', script.code)}"></script>`)

const destination = new URL('AetherLab.html', root)
const temporary = new URL(`.AetherLab-${randomUUID()}.tmp`, root)
try {
  await writeFile(temporary, page, { flag: 'wx' })
  await rename(temporary, destination)
} finally {
  await rm(temporary, { force: true })
}

log('Created AetherLab.html in the project folder.')
