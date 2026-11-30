#!/usr/bin/env node
// Turn an icon source into icons.json ({ Name: { svg, size } }) for figma/create-icons.js.
//
// Usage:
//   node extract-icons.mjs --jsx src/components/icons.tsx [--prefix Icon] [--out icons.json]
//   node extract-icons.mjs --dir src/lib/icons            [--out icons.json]   # one .svelte/.svg/.vue per icon
//
// --jsx: finds `export const IconX = (...) => (<svg …>…</svg>)` or
//        `export function IconX(...) { return (<svg …>…</svg>) }` and converts JSX to SVG.
// --dir: every *.svg / *.svelte / *.vue / *.astro file holding one <svg>; name = file name.
// Output SVGs are normalized to a 24px box with black stroke/fill (recolored in Figma),
// and `size` is the default size found in code (size = 16 default) when detectable.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'

const args = process.argv.slice(2)
const get = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null }
const jsx = get('--jsx'), dir = get('--dir'), out = get('--out'), prefix = get('--prefix') ?? 'Icon'
if (!jsx && !dir) { console.error('usage: extract-icons.mjs --jsx <file> | --dir <folder> [--out icons.json]'); process.exit(1) }

const camelAttrs = ['strokeWidth', 'strokeLinecap', 'strokeLinejoin', 'strokeMiterlimit', 'strokeDasharray', 'strokeOpacity', 'fillRule', 'clipRule', 'fillOpacity', 'clipPath']
function normalize(svg) {
  let s = svg
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\s(width|height)=\{[^}]*\}/g, ' $1="24"')
    .replace(/\s(width|height)="[^"]*"/g, ' $1="24"')
    .replace(/=\{(-?[\d.]+)\}/g, '="$1"')
    .replace(/=\{'([^']*)'\}/g, '="$1"')
    .replace(/\s(aria-hidden|class|className|style|role|focusable|\{\.\.\.[^}]*\})(=("[^"]*"|\{[^}]*\}))?/g, '')
    .replace(/\s\{\.\.\.[^}]*\}/g, '')
    .replace(/\s[\w-]+=\{[^}]*\}/g, '') // any remaining dynamic attribute
  for (const a of camelAttrs) s = s.replace(new RegExp(`\\b${a}=`, 'g'), a.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()) + '=')
  s = s.replace(/currentColor/g, '#000000').replace(/\s+/g, ' ').replace(/>\s+</g, '><').trim()
  if (!/xmlns=/.test(s)) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')
  if (!/\swidth=/.test(s)) s = s.replace('<svg', '<svg width="24" height="24"')
  return s
}

const icons = {}
if (jsx) {
  const src = readFileSync(jsx, 'utf8')
  const re = new RegExp(`export\\s+(?:const|function)\\s+(${prefix}\\w+)([\\s\\S]*?)(<svg[\\s\\S]*?<\\/svg>)`, 'g')
  for (const m of src.matchAll(re)) {
    const size = (m[2].match(/size\s*=\s*(\d+)/) || [])[1]
    icons[m[1].replace(new RegExp(`^${prefix}`), '')] = { svg: normalize(m[3]), size: size ? +size : 16, export: m[1] }
  }
} else {
  for (const f of readdirSync(dir)) {
    if (!['.svg', '.svelte', '.vue', '.astro'].includes(extname(f))) continue
    const src = readFileSync(join(dir, f), 'utf8'); const svg = src.match(/<svg[\s\S]*?<\/svg>/)
    if (!svg) continue
    const name = basename(f, extname(f)).replace(/(^|[-_ ])(\w)/g, (_, __, c) => c.toUpperCase())
    const size = (src.match(/size\s*=\s*(\d+)/) || [])[1]
    icons[name] = { svg: normalize(svg[0].replace(/\{size\}/g, '24')), size: size ? +size : 16, export: basename(f, extname(f)) }
  }
}
const bad = Object.entries(icons).filter(([, v]) => /[{}]/.test(v.svg)).map(([k]) => k)
if (bad.length) console.error('WARN: unconverted expressions left in:', bad.join(', '))
const json = JSON.stringify(icons)
if (out) { writeFileSync(out, json); console.error(`wrote ${Object.keys(icons).length} icons to ${out}`) } else console.log(json)
