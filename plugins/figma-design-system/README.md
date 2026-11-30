# Figma Design System per Repo

Generate and maintain a Figma design-system library from an app repo, so bigger features are
designed in Figma first and implemented from the frame. Built and tested on Ferrico
(React/Tauri); made for reuse on Feedrico (Svelte), Primico (Compose) and andi1984.dev.

## Triggers

Setting up a Figma library for a repo, syncing tokens/components between code and Figma,
writing Code Connect templates for that library, or implementing a feature from one of its
frames.

## Requires

- The official Figma plugin (Figma MCP + its `figma-use`, `figma-generate-library`,
  `figma-code-connect`, `figma-design-to-code` skills).
- Node 20+ for the scripts.
- A Figma Professional plan or higher. Code Connect on Pro: one library + one framework.

## What's inside

| | |
|---|---|
| **Extractors** | CSS custom properties → `tokens.json` (per theme); JSX icon module / icon folder → `icons.json` |
| **Figma scripts** | page skeleton; foundations from `tokens.json` (create *or update* by name: also the sync tool); icon components; documentation pages (Colors with Dark/Light columns, Typography, Spacing & Radius, Effects, Cover, Getting started, Changelog) |
| **Helpers** | by-name prelude for component scripts: bound paints/gradients, radius/gap/padding binding, text styles, `variantSet` grid builder, `addProp` wiring, instance props, doc labels |
| **Recipes** | worked component scripts: variant matrix + icon swap (`button.js`), slot + exposed nested instance (`modal-shell.js`) |
| **Code Connect** | parserless template patterns per framework + icon template generator |
| **Repo templates** | `docs/design-system.md`, CLAUDE.md section, `figma.config.json`, `tokens`/`roles`/`overview`/`ledger` examples |
| **References** | Figma organization for several products on Pro, token schema per stack, component inventory/property mapping, Plugin API traps |

Every Figma script was run end to end against a scratch file before release.

## Install

```
/plugin install figma-design-system@andi1984-marketplace
```
