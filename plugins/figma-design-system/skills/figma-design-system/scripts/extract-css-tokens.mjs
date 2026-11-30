#!/usr/bin/env node
// Extract color custom properties from a CSS file into a draft tokens.json
// (the neutral format consumed by figma/create-foundations.js).
//
// Usage:
//   node extract-css-tokens.mjs <file.css> \
//     --mode 'Dark=:root' --mode 'Light=[data-theme="light"]' [--out tokens.json]
//
// Each --mode is "<ModeName>=<substring of the rule's selector>". The first mode is the
// default/base: a variable missing from a later mode inherits the base value. Variables
// whose value is another var() (legacy aliases) are skipped and listed in `skipped`.
// Group names are guessed (surface/border/text/state/accent/status); review the output,
// fix names/descriptions, then add radius/spacing/text/effects by hand (see
// references/foundations.md for the full schema).
import { readFileSync, writeFileSync } from 'node:fs'

const args = process.argv.slice(2)
const file = args.find((a) => !a.startsWith('--') && !args[args.indexOf(a) - 1]?.startsWith('--'))
const modes = []
let out = null
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--mode') { const [name, ...sel] = args[++i].split('='); modes.push({ name, sel: sel.join('=') }) }
  if (args[i] === '--out') out = args[++i]
}
if (!file || !modes.length) {
  console.error('usage: extract-css-tokens.mjs <file.css> --mode Dark=:root --mode \'Light=[data-theme="light"]\' [--out tokens.json]')
  process.exit(1)
}

const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const blocks = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2] }))
const isColor = (v) => /^(#[0-9a-f]{3,8}|rgba?\([^)]*\)|hsla?\([^)]*\))$/i.test(v)

const values = {} // cssVar -> { mode: value }
const order = []
const skipped = []
for (const { name, sel } of modes) {
  const block = blocks.find((b) => b.selector.split(',').some((s) => s.trim().includes(sel)))
  if (!block) { console.error(`no rule matches selector "${sel}" for mode ${name}`); process.exit(1) }
  for (const m of block.body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    const [, v, raw] = m; const val = raw.trim()
    if (val.startsWith('var(')) { if (!skipped.includes(v)) skipped.push(v); continue }
    if (!isColor(val)) continue
    if (!values[v]) { values[v] = {}; order.push(v) }
    values[v][name] = val
  }
}

function group(v) {
  const n = v.replace(/^--/, '')
  if (/^(accent|brand|primary)/.test(n) || /-sel-/.test(n)) return 'accent'
  if (/^(red|green|yellow|orange|danger|error|success|warning|info)/.test(n)) return 'status'
  if (/^border/.test(n)) return 'border'
  if (/^(text|fg|ink)/.test(n)) return 'text'
  if (/(hover|active|pressed|tag|scrollbar|overlay|focus)/.test(n)) return 'state'
  return 'surface'
}
const scopeFor = { surface: 'surface', border: 'border', text: 'text', state: 'surface', accent: 'any', status: 'any' }
function figmaName(v) {
  const g = group(v); let n = v.replace(/^--/, '')
  n = n.replace(new RegExp(`^${g}-?`), '') || 'default'
  return `${g}/${n}`
}

const base = modes[0].name
const color = order.map((v) => {
  const vals = {}
  for (const { name } of modes) vals[name] = values[v][name] ?? values[v][base]
  return { name: figmaName(v), code: `var(${v})`, values: vals, scopes: scopeFor[group(v)], description: '' }
})

const tokens = {
  modes: modes.map((m) => m.name),
  color,
  radius: [],
  spacing: [],
  text: [],
  effects: [],
  _source: file,
  _skippedAliases: skipped,
}
const json = JSON.stringify(tokens, null, 2)
if (out) { writeFileSync(out, json + '\n'); console.error(`wrote ${color.length} colors to ${out} (skipped ${skipped.length} aliases)`) }
else console.log(json)
