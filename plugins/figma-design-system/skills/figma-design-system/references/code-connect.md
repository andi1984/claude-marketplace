# Code Connect (only for the repo holding the plan's single slot)

Parserless templates: `<Name>.figma.ts` with a `figma.code` tagged template (never `.figma.tsx`
or `figma.connect()`). Load `figma:figma-code-connect` for the full API.

## Layout in the repo

```
figma.config.json                        ← templates/figma.config.json (set label/language)
design-system/code-connect/
  <Component>.figma.ts                   ← one per component set
  icons/Icon<Name>.figma.ts              ← generated: scripts/gen-icon-templates.mjs
```

Keep templates **outside the compiled source** so `tsc`/tests/bundlers ignore them. Write
import paths as seen from the components folder (where most usages live).

| Framework | `label` | `language` | Snippet style |
|---|---|---|---|
| React | `React` | `tsx` | `<Comp prop="x" />` |
| Svelte | `Svelte` | `html` | `<Comp prop="x" />` (parserless only) |
| Compose | `Compose` | `kotlin` | `Comp(prop = "x")` |
| SwiftUI | `SwiftUI` | `swift` | `Comp(prop: "x")` |

## Patterns that worked (Ferrico)

```ts
// url=https://www.figma.com/design/<fileKey>/<File>?node-id=6-26
// source=src/components/Kbd.tsx
// component=Kbd
import figma from 'figma'
const instance = figma.selectedInstance
// variant values = code ids → exhaustive 1:1 map
const shortcut = instance.getEnum('Shortcut', { newBookmark: 'newBookmark', focusSearch: 'focusSearch' /* …all */ })
const onAccent = instance.getEnum('Tone', { Default: false, 'On accent': true })
export default {
  example: figma.code`<Kbd shortcut="${shortcut}"${onAccent ? ' tone="onAccent"' : ''} />`,
  imports: ['import { Kbd } from "./Kbd"'],
  id: 'kbd',
  metadata: { nestable: true },
}
```

- **Size variant → two numeric props:** call `getEnum` twice on the same property
  (`Small → '28'`, `Small → '6'`) and interpolate `size={${size}} radius={${radius}}`.
- **INSTANCE_SWAP icon:** `const icon = instance.getInstanceSwap('Icon'); if (icon && icon.type === 'INSTANCE') iconCode = icon.executeTemplate().example`, then
  `${iconCode ? figma.code`icon={${iconCode}}` : ''}`.
- **Slot whose children build an array prop** (menu items): each item template emits one
  literal (`{ label: 'Open', action: () => {} },`); the parent interpolates
  `items: [${instance.getSlot('Items')}]`.
- **Slot as children:** `<ModalShell title="${title}">${instance.getSlot('Content')}</ModalShell>`.
- **Exposed nested instance text:** `instance.findText('label', { path: ['submit'], traverseInstances: true })`, check `.type === 'TEXT'`, then use `.textContent`.
- **Mode variant switching the API** (Desktop vs Touch): return different `figma.code` blocks.
- **Content from domain objects** (title, tags, dates): don't map. Emit `bookmark={bookmark}`.
- **Pure CSS classes** (`.ff` input): a template can still emit plain JSX with the class.
- Use the real call-site handler names (grep usages) so snippets paste cleanly.

Never emit props that aren't in the component's props type; omit Figma properties with no
code counterpart and say why in a comment.

## Validate and publish

1. `node --experimental-strip-types --check <file>` for each template (cheap syntax gate).
2. `npx @figma/code-connect connect parse` (needs the package; ask the user if downloading is blocked).
3. The user publishes the library in Figma (from a folder, not Drafts).
4. `npx @figma/code-connect connect publish` with `FIGMA_ACCESS_TOKEN`, or MCP
   `send_code_connect_mappings` with each template's contents
   (`templateDataJson: {"isParserless": true, ...}`). Before publishing, mappings fail with
   `CODE_CONNECT_COMPONENT_NOT_PUBLISHED`. Don't retry them unchanged.
5. Verify: `get_code_connect_map` on a component node returns a non-empty snippet.
