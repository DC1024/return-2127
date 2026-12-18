import { build } from 'esbuild'
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const wav = readFileSync('assets/2127-Return-Flight-loop.wav')
if (
  createHash('sha256').update(wav).digest('hex') !==
  '473f79fce2a249e1401f4f9adfc3c1ba1fcb481e013696c69b25c176a3a154a0'
)
  throw Error('Expected the approved Return Flight WAV master')
const js = (
  await build({
    entryPoints: ['src/ui.ts'],
    write: false,
    bundle: true,
    loader: { '.wav': 'base64' },
    target: 'es2020',
    charset: 'utf8',
    minify: true,
  })
).outputFiles[0].text
const read = (p) => readFileSync('src/' + p, 'utf8')
writeFileSync(
  `2127-v${version}.html`,
  read('index.html')
    .replace('/*style*/', () => read('style.css'))
    .replace('/*script*/', () => js)
    .replace('/*master*/', () => wav.toString('base64')),
)
