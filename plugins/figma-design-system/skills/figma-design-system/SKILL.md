---
name: figma-design-system
description: Build and maintain a Figma design-system library that mirrors an app repo's real tokens and components (with Code Connect where the plan allows), so new features are designed in Figma first and then implemented from the design. Use when setting up a Figma library for a repo, adding/reconciling components or tokens between code and Figma, or implementing a feature from a Figma frame of such a library.
---

# Figma design system per repo (design-first workflow)

One Figma library per product, generated **from the repo's code** and kept in step with it.
New, bigger features are designed in Figma with library instances first, then implemented
from the frame. This skill is the playbook; the official Figma plugin skills do the Plugin
API work.

**Load alongside:** `figma:figma-use` + `figma:figma-generate-library` (before any `use_figma`
write), `figma:figma-code-connect` (templates), `figma:figma-design-to-code` (implementing a
frame). Pass their names in `skillNames` on every `use_figma` call.

## Ground rules

- **Code is the source of truth for values and APIs.** The library mirrors it; never invent
  tokens, sizes or props the code doesn't have. Differences you find are reported as
  findings, not silently "fixed" in Figma.
- **Figma is the source of truth for intent** of new features. Implementation reuses the
  mapped components instead of restyling from scratch.
- Every variable gets explicit **scopes** and **code syntax** = the real code token
  (`var(--accent)` for CSS, the Kotlin/Swift name for native).
- Names match code: `BookmarkRow` → Figma `Bookmark Row`; variant values map to prop values
  (`Tone=On accent` ↔ `tone="onAccent"`). Pure interaction states (Hover, Focused, Open)
  are variants in Figma but not props.

## Figma organization (Professional plan, multiple products)

```
Team (one, personal)
  <App>/                       ← one folder per product (repo)
    <App> — Design System      ← the library (publish from here, never from Drafts)
    <App> — <Feature>          ← one file per bigger feature, consumes the library
```

Library file pages: `Cover`, `Getting started`, `Changelog`, `——— FOUNDATIONS ———`, `Colors`,
`Typography`, `Spacing & Radius`, `Effects`, `Icons`, `——— COMPONENTS ———`, one page per
component family, `——— UTILITIES ———`, `_Scratch` (proposed components).

**Plan limits that shape the setup (Professional):**
- Folders/projects and files are unlimited; folders can't be created via the API (ask the
  user). `create_new_file` lands in Drafts, and a Drafts file must be moved into a folder
  before it can be published.
- Variable collections: up to 4 modes (enough for Light/Dark).
- **Code Connect: one active library + one active framework.** With several repos on
  different stacks, give Code Connect to one (usually the React/most-active one). The others
  still get a full library, variables with code syntax, and descriptions naming the source
  file, plus the repo-side component map. That covers the design-first workflow without
  Code Connect.
- Libraries publish to the one team; cross-team publishing needs Org.

## Phase 1 — Discovery (read-only)

1. Find the token source: CSS custom properties (`index.css`, `theme.css`), W3C/Style
   Dictionary JSON (`tokens/`), Tailwind theme, Compose `Color.kt`/`Type.kt`/`Theme.kt`,
   SwiftUI asset catalogs. Note theme modes and how they switch.
2. Inventory components: real components with props (map 1:1) vs **patterns** that only
   exist as copy-pasted inline styles or CSS classes (Button, IconButton, pill…). Patterns can
   be drawn in Figma but can't get Code Connect until extracted. Flag them as a code
   follow-up instead of pretending.
3. Collect text sizes, radii, shadows and spacing actually used in code.
4. Check fonts with `listAvailableFontsAsync()` (style strings differ per family, e.g. Geist
   `SemiBold`, Inter `Semi Bold`). Check whether the app really loads the declared font
   (CSP, offline bundling).
5. `get_libraries` then `search_design_system` on the target file before creating anything.
6. Post one scope checklist to the user (foundations, pages, component inventory, what's
   deferred), then build.

## Phase 2 — Foundations

- `Color` collection with the code's theme modes (default mode first). If the code defines
  semantic tokens directly per theme (no primitive layer), mirror that, and don't invent
  primitives. Group names: `surface/`, `border/`, `text/`, `state/`, `accent/`, `status/`.
- Scopes: surfaces `FRAME_FILL, SHAPE_FILL`; borders `STROKE_COLOR`; text
  `TEXT_FILL, SHAPE_FILL, STROKE_COLOR` (icons use them as strokes); accents broad; glows
  add `EFFECT_COLOR`.
- `Radius` and `Spacing` collections. For Tailwind v4 use its vars as code syntax:
  `var(--radius-lg)`, `calc(var(--spacing) * 3)`. Variable names can't contain `.`: use
  `space/0_5`.
- Text styles from real usage (`Title/Row`, `Body/Small`, `Label/Section`, `Mono/Meta`…),
  effect styles from real shadows. Bind effect colors to variables where a token exists.
- Hardcoded values with no token (e.g. ink on accent) become a variable whose code syntax is
  the literal, with a description saying "no token yet": report it as a finding.

## Phase 3 — Components (dependency order)

Icons → atoms (Kbd, Tag, Button, IconButton) → molecules (Favicon, SearchBox, menu items) →
containers (Menu, Modal) → domain composites (Row, Card, Sidebar item).

- **Icons:** parse the icon source file into SVG, `createNodeFromSvg`, wrap in a component
  `Icon/<Name>` at the most common size, and bind strokes/fills to `text/primary`. Other
  components use them via `INSTANCE_SWAP` (`Icon` property), never one variant per icon.
- Variant matrices ≤ 30; split into separate sets otherwise.
- Expose content as TEXT/BOOLEAN/INSTANCE_SWAP properties. Use **SLOT** properties
  (`component.createSlot()`) for free content regions (modal body, menu items).
- Set `description` on every component set: what it is, when to use it, sizes, states, and
  the code signature + file path (`<ModalShell title onClose> in src/components/ModalShell.tsx`).
- Prefer showing data-driven variants as an enum named after the code ids (e.g. `Shortcut`
  variants = keys of the shortcuts map), so Code Connect can map them exactly.
- Build one call per page, return all IDs, keep a state ledger file (IDs of collections,
  variables, pages, component sets) in the session scratchpad. Screenshot each finished set
  once and fix before moving on.

### Plugin API traps hit in practice

- `resize()` sets sizing to FIXED. On auto-layout frames, set `primaryAxisSizingMode =
  'AUTO'` (or `layoutSizingVertical = 'HUG'`) **after** resizing, or pills/columns won't hug.
- A component with a slot doesn't grow with the slot until both the slot and the component
  get `layoutSizingVertical = 'HUG'` after filling it.
- `componentPropertyReferences` can't be set on a sublayer inside a nested instance. Expose
  the nested instance instead (`instance.isExposedInstance = true`).
- Text that should wrap: `layoutSizingHorizontal = 'FILL'` + `textAutoResize = 'HEIGHT'`.
  For a clamp, set `textTruncation = 'ENDING'` **then** `maxLines`.
- Gradient stops can bind color variables via `boundVariables.color` on each stop.
- `figma.setFileThumbnailNodeAsync` and `figma.notify` aren't supported.
- Downscaled screenshots can misrender thin glyphs or colors. Zoom in (`screenshot({scale:4})`)
  on a single node before "fixing" something that's actually correct.
- After a failed write, read the page before retrying (scripts usually roll back, but verify).

## Phase 4 — Documentation pages

Colors (Dark and Light columns via `setExplicitVariableModeForCollection`, showing swatch,
name, code syntax, description), Typography (specimen + spec per style), Spacing & Radius
(bars/squares bound to the variables), Effects, Cover, Getting started (workflow, rules,
where things live, component ↔ code table), Changelog (versions + code findings).

## Phase 5 — Repo side

- `docs/design-system.md`: library link, workflow, token mapping, component map with node
  IDs and template files, publishing steps, sync rules, known gaps.
- A short CLAUDE.md section: library link + "implement from the frame, reuse mapped
  components; component/token changes update Figma + templates in the same PR".
- Code Connect (only for the repo that holds the plan's single slot): parserless `.figma.ts`
  templates in a folder outside the compiled source (e.g. `design-system/code-connect/`) so
  `tsc` and tests ignore them; `figma.config.json` at the root with that include glob,
  `label` and `language`. One template per component set; icons generated by a script. Map
  only to props that exist; data-driven content (title, tags…) comes from the domain object,
  not props. Syntax-check locally (`node --experimental-strip-types --check`), validate with
  `npx @figma/code-connect connect parse`.
- Publishing order: the user publishes the library in Figma (manual), then templates are
  pushed via `npx @figma/code-connect connect publish` (token) or MCP
  `send_code_connect_mappings`. Mappings fail with `CODE_CONNECT_COMPONENT_NOT_PUBLISHED`
  before that. Don't retry them unchanged.

## Ongoing: reconcile and design-first

- **Code changed** (component/prop/token): update the affected Figma asset in place (keep its
  node so instances and mappings survive), then its template, then a Changelog entry.
  Use `figma-generate-library` in reconciliation scope; don't rebuild valid assets.
- **New feature:** create `<App> — <Feature>` in the product folder, compose from library
  instances, propose missing components on `_Scratch`, link the frame in the issue. When
  implementing, load `figma-design-to-code`, read the frame with `get_design_context`, and map
  instances back to the repo components via Code Connect or the repo's component map.

## Per-stack notes

| Stack | Token source → code syntax | Code Connect |
|---|---|---|
| React + CSS vars / Tailwind | `index.css` vars → `WEB: var(--x)` | first-class (`label: React`, `language: tsx`) |
| Svelte | CSS vars or Style Dictionary output → `WEB: var(--x)` | parserless templates only; use `label: Svelte` |
| Compose Multiplatform | `Color.kt` / `Theme.kt` → `ANDROID: MaterialTheme.colorScheme.x` or the object path | first-class (`Compose`) |
| Astro / static site | CSS vars in global stylesheet → `WEB` | usually unnecessary |
| W3C tokens (Style Dictionary) | token JSON maps ~1:1 to collections/modes; aliases → `VARIABLE_ALIAS` | — |
