#!/usr/bin/env node
// Assemble a use_figma script: prepends figma/helpers.js (unless --no-helpers) and fills
// __PLACEHOLDERS__. Print the result and pass it verbatim as `code` to use_figma.
//
// Usage:
//   node build-figma-script.mjs figma/create-foundations.js --set TOKENS=@tokens.json
//   node build-figma-script.mjs figma/doc-cover.js --set ROLES=@roles.json --set APP='"Ferrico"'
//
// --set KEY=@file   inserts the file's contents (JSON files are inserted as JS literals)
// --set KEY=value   inserts the raw value (quote strings yourself: APP='"Ferrico"')
// Every __KEY__ in the script must be set; unset placeholders abort.
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const args = process.argv.slice(2)
const scriptArg = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--set')
if (!scriptArg) { console.error('usage: build-figma-script.mjs <figma/script.js> [--set KEY=@file|value]... [--no-helpers]'); process.exit(1) }
const scriptPath = [resolve(scriptArg), join(here, scriptArg), join(here, 'figma', scriptArg)].find((p) => { try { readFileSync(p); return true } catch { return false } })
if (!scriptPath) { console.error(`script not found: ${scriptArg}`); process.exit(1) }

let code = readFileSync(scriptPath, 'utf8')
if (!args.includes('--no-helpers')) code = readFileSync(join(here, 'figma', 'helpers.js'), 'utf8') + '\n' + code

for (let i = 0; i < args.length; i++) {
  if (args[i] !== '--set') continue
  const [key, ...rest] = args[++i].split('='); let val = rest.join('=')
  if (val.startsWith('@')) {
    const raw = readFileSync(val.slice(1), 'utf8')
    val = val.endsWith('.json') ? JSON.stringify(JSON.parse(raw)) : raw
  }
  if (!code.includes(`__${key}__`)) console.error(`warn: __${key}__ not used in script`)
  code = code.split(`__${key}__`).join(val)
}
const left = [...new Set(code.match(/__[A-Z][A-Z0-9_]+__/g) || [])]
if (left.length) { console.error('unset placeholders: ' + left.join(', ')); process.exit(1) }
if (code.length > 50000) console.error(`warn: ${code.length} chars; use_figma accepts at most 50000. Split the input.`)
process.stdout.write(code)
