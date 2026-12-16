import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const wav = readFileSync('assets/2127-Signal-From-Home-loop.wav')
if (
  createHash('sha256').update(wav).digest('hex') !==
  'cee533e85f79d2a76c8020475736f13c4355ad1bde9a0a6ba80fca44c611eeb9'
)
  throw Error('Expected the approved Signal From Home WAV master')
const js = (
  await build({
    entryPoints: ['src/ui.ts'],
    write: false,
    bundle: true,
    target: 'es2020',
    charset: 'utf8',
    minify: true,
  })
).outputFiles[0].text
const read = (p) => readFileSync('src/' + p, 'utf8')
writeFileSync(
  '2127-v0.2.1.html',
  read('index.html')
    .replace('/*style*/', () => read('style.css'))
    .replace('/*script*/', () => js)
    .replace('/*master*/', () => wav.toString('base64')),
)
