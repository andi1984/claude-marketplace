# Design system (Figma)

<App>'s UI is mirrored in a Figma library so that bigger features can be **designed first,
then built**. The library is generated from this repo (<token source> and <component dir>)
and stays in step with it.

- **Library file:** [<App> — Design System](<file url>)
- **Figma home:** team `<team>` → folder `<App>/` (library + one file per feature)
- **Code Connect:** <`design-system/code-connect/**/*.figma.ts` + `figma.config.json` | not enabled (Pro plan: only one library can use Code Connect)>

## Workflow: design first

1. Create a feature file in the `<App>/` folder named `<App> — <Feature>` and enable the
   library (Assets → Libraries).
2. Build screens only from library instances, variables and text/effect styles. No raw
   colors, no detached instances.
3. If something is missing, sketch it on the library's `_Scratch` page under the name the
   code component will get, and mark it as proposed.
4. Link the frame (with `node-id`) in the issue. Implementation reads it through the Figma
   MCP and maps instances to the components below.
5. A PR that adds or changes a component or token **also updates the library** (same name,
   same props) and adds a Changelog entry there.

## Tokens

| Figma collection | Modes | Maps to |
|---|---|---|
| `Color` (<n>) | <Dark, Light> | <where the CSS vars / theme values live> |
| `Radius` (<n>) | Value | <…> |
| `Spacing` (<n>) | Value | <…> |

Every variable's code syntax is the real code token (e.g. `var(--accent)`), so Dev Mode and
the MCP show the code name. Text styles (<n>) and effect styles (<n>) mirror the sizes and
shadows used in code.

## Component map

| Figma component | Node | Code | Code Connect |
|---|---|---|---|
| `Icon/*` (<n>) | Icons page | `<icon source>` | `icons/*.figma.ts` |
| <Name> | `<node id>` | `<Component>` (`<file>`) | `<Name>.figma.ts` / — |

Naming: Figma names are the code names with spaces; variant values map to prop values.
Pure interaction states (Hover, Focused, Open) are variants in Figma but not props.

## Publishing Code Connect

1. Publish the library in Figma (Assets → Publish). The file must be in a team folder, not
   Drafts.
2. `npx @figma/code-connect connect parse` (validate), then
   `npx @figma/code-connect connect publish` with `FIGMA_ACCESS_TOKEN` set, or ask Claude to
   push the templates with the Figma MCP (`send_code_connect_mappings`).

## Keeping Figma and code in sync

Update the affected Figma asset in place (keep its name and node so instances and Code
Connect survive), then its template, then the library Changelog. Token changes: re-run the
skill's `create-foundations.js` with the updated `tokens.json`. It updates by name and
reports orphans.

## Known gaps

- <findings from the extraction: invisible borders, hardcoded values, pattern-only components …>
