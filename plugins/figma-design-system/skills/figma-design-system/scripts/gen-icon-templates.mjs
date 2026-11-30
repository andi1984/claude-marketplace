#!/usr/bin/env node
// Generate one Code Connect template per icon from icons.json + the id map returned by
// figma/create-icons.js ({ "Icon/Close": "5:5", ... }).
//
// Usage:
//   node gen-icon-templates.mjs --icons icons.json --ids icon-ids.json \
//     --file-url https://www.figma.com/design/<fileKey>/<File-Name> \
//     --framework react|svelte|compose --source src/components/icons.tsx \
//     --import 'import { {export} } from "./icons"' --out design-system/code-connect/icons
//
// {export} is replaced with the icon's export name (from icons.json), {name} with the bare name.
// react  → <IconClose />          svelte → <IconClose />          compose → IconClose()
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const a = process.argv.slice(2); const get = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d }
const icons = JSON.parse(readFileSync(get('--icons'), 'utf8'))
const ids = JSON.parse(readFileSync(get('--ids'), 'utf8'))
const fileUrl = get('--file-url'), framework = get('--framework', 'react'), source = get('--source', ''), out = get('--out')
const importTpl = get('--import', '')
if (!fileUrl || !out) { console.error('missing --file-url or --out'); process.exit(1) }
mkdirSync(out, { recursive: true })
const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
let n = 0; const missing = []
for (const [name, meta] of Object.entries(icons)) {
  const id = ids['Icon/' + name] || ids[name]
  if (!id) { missing.push(name); continue }
  const exp = meta.export || 'Icon' + name
  const snippet = framework === 'compose' ? `${exp}()` : `<${exp} />`
  const imp = importTpl ? `  imports: ['${importTpl.replaceAll('{export}', exp).replaceAll('{name}', name).replace(/'/g, "\\'")}'],\n` : ''
  writeFileSync(join(out, `${exp}.figma.ts`),
`// url=${fileUrl}?node-id=${id.replace(':', '-')}
// source=${source}
// component=${exp}
import figma from 'figma'

export default {
  example: figma.code\`${snippet}\`,
${imp}  id: 'icon-${kebab(name)}',
  metadata: { nestable: true },
}
`)
  n++
}
console.error(`wrote ${n} templates to ${out}` + (missing.length ? `; no Figma id for: ${missing.join(', ')}` : ''))
