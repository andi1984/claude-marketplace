---
name: figma-design-system
description: Build and maintain a Figma design-system library generated from an app repo's real tokens and components (variables with code syntax, text/effect styles, icons, component sets, documentation pages, Code Connect), so new features are designed in Figma first and implemented from the frame. Use when setting up a Figma library for a repo (React, Svelte, Compose, Astro, …), syncing tokens/components between code and Figma, writing Code Connect templates for it, or implementing a feature from one of its frames.
---

# Figma design system per repo (design-first)

One Figma library per product, **generated from the repo** and kept in step with it. Bigger
features are designed in a feature file with library instances, then implemented from the
frame. This skill brings tested scripts for every step; the official Figma skills cover the
Plugin API.

**Load first:** `figma:figma-use` and `figma:figma-generate-library` (before any `use_figma`
write; pass both in `skillNames`), plus `figma:figma-code-connect` (templates) and
`figma:figma-design-to-code` (implementing a frame) when you get there.
`SKILL_DIR` below = this skill's base directory. Scripts need Node 20+.

## Ground rules

- Code is the source of truth for values and APIs: never invent tokens, sizes or props.
  Mismatches you find (invisible borders, hardcoded colors, pattern-only components) are
  **findings** to report, not silent Figma fixes.
- Everything is looked up **by name** (variables, styles, components, pages), and scripts are
  idempotent. Edit existing assets in place; never rebuild a component that has instances or
  Code Connect.
- One `use_figma` call per page, strictly sequential. Return IDs, take one screenshot per
  finished set, fix with targeted scripts.
- Keep the durable inputs **in the repo** under `design-system/figma/`: `tokens.json`,
  `roles.json`, `overview.json`, `ledger.json` (file key, node IDs, inventory, findings). They
  make later syncs and new sessions possible. `icons.json` can be regenerated.

## How to run a Figma script

```bash
node $SKILL_DIR/scripts/build-figma-script.mjs figma/<script>.js --set ROLES=@design-system/figma/roles.json --set KEY=@file.json > /tmp/<script>.js
```
Read the output file and pass it **verbatim** as `code` to `use_figma` (it prepends
`figma/helpers.js` and fills `__PLACEHOLDERS__`; unset ones abort; inputs larger than ~45 KB must
be split). Foundations and pages use `--no-helpers`.

## Workflow: set up a new product

1. **Figma home** (read `references/figma-structure.md`). Ask the user for the product folder
   URL. Folders can't be created via the API, and Drafts files can't be published. Call `whoami`
   for the plan key, then `create_new_file` named `<App> — Design System` with
   `projectId` = the folder id, then `create_session`.
2. **Discovery** (read-only): find the token source, inventory components (real vs
   pattern-only vs composite, see `references/components.md`), collect the text sizes, radii
   and shadows used, check fonts with `listAvailableFontsAsync`, and run `get_libraries` +
   `search_design_system`. Post one scope checklist (foundations, pages, component list,
   deferred items) and go.
3. **tokens.json** (read `references/foundations.md`):
   `node $SKILL_DIR/scripts/extract-css-tokens.mjs <css> --mode 'Dark=:root' --mode 'Light=[data-theme="light"]' --out design-system/figma/tokens.json`
   (or translate W3C/Compose tokens). Rename groups, write descriptions from real usage, and add
   radius/spacing/text/effects. `templates/tokens.example.json` is a complete example. Write
   `roles.json` (`templates/roles.example.json`).
4. **Pages:** `figma/create-pages.js --no-helpers --set COMPONENT_PAGES='[…]' --set CANVAS='"#141312"'`.
5. **Foundations:** `figma/create-foundations.js --no-helpers --set TOKENS=@…/tokens.json`. Check
   `created`/`orphans` in the result.
6. **Icons:** `node $SKILL_DIR/scripts/extract-icons.mjs --jsx src/components/icons.tsx --out /tmp/icons.json`
   (or `--dir` for one-file-per-icon libraries), then `figma/create-icons.js --set ICONS=@/tmp/icons.json --set BASE=16 --set SOURCE='"…"'`.
   Save the returned ids in the ledger. Split big sets.
7. **Components**, in dependency order, one page each: copy the nearest example
   (`figma/examples/button.js` = variant matrix + icon swap + gradient; `modal-shell.js` = slot +
   exposed nested instance), adapt it to the real code (sizes, tokens, props, states), build, run,
   screenshot, fix. Write a code-signature description on every set. Record node ids in the ledger.
8. **Docs pages:** `figma/doc-foundations.js` for each of `Colors`, `Typography`,
   `Spacing & Radius` and `Effects` (`--set PAGE='"Colors"' --set INTRO='"…"'`), then
   `figma/doc-overview.js` for `Cover`, `Getting started` and `Changelog`
   (`--set CONTENT=@design-system/figma/overview.json`, see `templates/overview.example.json`;
   put the findings into the changelog entry). All of them rebuild only their own
   `Doc / <Page>` frame.
9. **Repo side:** `docs/design-system.md` from `templates/design-system.md` (token table,
   component map with node ids, findings), the CLAUDE.md section from
   `templates/claude-md-section.md`, and the `design-system/figma/*.json` inputs. If this repo
   holds the Code Connect slot: `figma.config.json` + templates (`references/code-connect.md`;
   icons via `scripts/gen-icon-templates.mjs`). Syntax-check them with
   `node --experimental-strip-types --check`.
10. **Hand-off:** the user publishes the library (Assets → Publish). Then publish Code Connect
    (CLI or `send_code_connect_mappings`) and verify with `get_code_connect_map`. Report what was
    built, the findings, and what's deferred.

## Workflow: keep in sync

- **Token change in code:** update `tokens.json` (re-run the extractor, keep names), re-run
  `create-foundations.js`. It updates by name and lists orphans; ask before deleting any.
  Then re-run `doc-foundations.js` for affected pages.
- **Component added or changed:** edit the Figma set in place (targeted script using the
  helpers: add the variant/property, keep node ids), update its description and template,
  append a Changelog entry (`doc-overview.js`, `PAGE = Changelog`), and update the ledger and
  `docs/design-system.md`.
- **New icons:** re-run `extract-icons` + `create-icons.js` (existing icons are skipped) +
  `gen-icon-templates.mjs` for the new ids.

## Workflow: design-first feature

1. Create `<App> — <Feature>` in the product folder (`create_new_file` with `projectId`).
   Compose screens from library instances only (`figma:figma-generate-design`). Missing pieces
   go on the library's `_Scratch` page under the future code name.
2. The user reviews; approved frames move to `Ready for dev`, and the frame URL goes in the
   issue.
3. Implement with `figma:figma-design-to-code`: `get_design_context` on the frame. Instances
   resolve to repo components via Code Connect, or via the component map in
   `docs/design-system.md` when this repo has no Code Connect.
4. New components introduced by the feature get added to the library in the same PR.

## Files

| Path | Purpose |
|---|---|
| `scripts/extract-css-tokens.mjs` | CSS custom properties (per theme selector) → draft `tokens.json` |
| `scripts/extract-icons.mjs` | JSX icon module or icon folder → `icons.json` (normalized SVG) |
| `scripts/build-figma-script.mjs` | assembles a `use_figma` script (helpers + placeholders) |
| `scripts/gen-icon-templates.mjs` | icon Code Connect templates (React/Svelte/Compose) |
| `scripts/figma/helpers.js` | by-name helpers: `P`, `gradient`, `R`, `GAP`, `PAD`, `STROKE`, `text`, `recolor`, `setProps`, `findComponent`, `variantOf`, `variantSet`, `addProp`, `docHeader`, `gridLabels` |
| `scripts/figma/create-pages.js` · `create-foundations.js` · `create-icons.js` | skeleton, tokens → variables/styles (create or update), icon components |
| `scripts/figma/doc-foundations.js` · `doc-overview.js` | Colors / Typography / Spacing & Radius / Effects; Cover / Getting started / Changelog |
| `scripts/figma/examples/*.js` | worked component recipes to copy |
| `templates/` | `tokens`, `roles`, `overview`, `ledger` examples; `design-system.md`; CLAUDE.md section; `figma.config.json` |
| `references/` | `figma-structure.md`, `foundations.md`, `components.md` (inventory, property mapping, API traps), `code-connect.md` |
