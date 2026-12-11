// Copy the Stockfish WASM engine (lite, single-threaded) from node_modules into
// public/engine so it can be loaded as a Web Worker at runtime.
import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = join(root, 'node_modules/stockfish/bin')
const dest = join(root, 'public/engine')
const files = ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm']

mkdirSync(dest, { recursive: true })
for (const file of files) copyFileSync(join(src, file), join(dest, file))
console.log(`Copied Stockfish engine to ${dest}`)
