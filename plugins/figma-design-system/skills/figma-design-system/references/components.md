# Components: inventory, recipes, traps

## Inventory (decide before building)

Read each candidate component's source and sort it:

| Kind | Example | In Figma | Code Connect |
|---|---|---|---|
| Real component with props | `<SearchBox mobile?>`, `<Favicon size radius>` | component (set) with matching variants/properties | yes |
| Pattern only (copy-pasted inline styles / CSS class) | header buttons, `.tag-pill`, 26px icon buttons | component that documents the pattern | no. Suggest extracting it in code. |
| Domain composite | `BookmarkRow`, `TaskItem` | composed from the atoms as instances | yes; content comes from the domain object |
| Screen / layout | `App.tsx` | not in the library (it goes in feature files) | — |

Build in dependency order: **icons → atoms** (kbd, tag, button, icon button, input) **→
molecules** (favicon, search, menu item) **→ containers** (menu, modal, popover) **→ composites**
(row, card, sidebar item) **→ mobile variants**. One page per family; ≤ 30 variants per set.

## Mapping code to Figma properties

- **Prop enum** → VARIANT axis with code-like values (`Tone=On accent` ↔ `tone="onAccent"`). For
  data-driven enums (shortcut ids, status codes) use the code ids as variant values, so Code
  Connect maps 1:1.
- **Interaction state** (hover, focus, open, selected, drop target) → `State` variant. It's not a
  prop, so templates ignore it.
- **Optional element** → BOOLEAN (`Show icon`, `Show count`, `Bin view`).
- **Text content** → TEXT property, default = realistic copy.
- **Icon prop / slot of a fixed component** → INSTANCE_SWAP (`Icon`), default = most common
  icon. Never one variant per icon.
- **Free content region** (modal body, menu items, card body) → SLOT via
  `component.createSlot()`.
- **Nested component the parent configures** (submit button label) → set
  `instance.isExposedInstance = true`. You can't bind a parent property to a layer inside a
  nested instance.
- **Description** on every set: what, when, sizes/states, then `Code: <Signature props /> in
  path/File.tsx`. This is what `get_design_context` and Dev Mode show.

## Writing a component script

Start from `scripts/figma/examples/button.js` (variant matrix) or `modal-shell.js` (slot +
exposed instance) and build with `build-figma-script.mjs … --set ROLES=@roles.json`.
Helpers (all by name): `P('accent/default')` bound paint, `gradient([...])`, `R(node,'radius/lg')`,
`GAP`, `PAD`, `STROKE`, `BORDER_BOTTOM`, `text(name, 'Body/Small', chars, colorVar)`,
`recolor(instance, var)`, `setProps(inst, {Label:'Save'})`, `findComponent(name, page)`,
`variantOf(set, {Size:'Dialog'})`, `variantSet({...})`, `addProp(set, name, type, default, {layer, field})`,
`docHeader`, `gridLabels`, `nextX`.

One script per component page; guard with "exists → return error" (edit existing sets in place,
never rebuild them, since instances and Code Connect hang on the node). After each set, take one
screenshot (`await set.screenshot({scale:1})`), compare it against the code (sizes, colors,
states), and fix with a targeted script.

## Plugin API traps (hit in practice)

- `resize()` switches sizing to FIXED. On auto-layout frames call `resize` first, then
  `primaryAxisSizingMode = 'AUTO'` (or `hug(node)`); otherwise pills/columns/doc frames
  don't hug and get clipped. Re-check widths when something looks cut off.
- Slots: after filling, set `layoutSizingVertical = 'HUG'` on the slot **and** the component.
- `componentPropertyReferences` on a layer inside a nested instance throws. Expose the
  instance instead.
- Wrapping text: append first, then `layoutSizingHorizontal = 'FILL'` +
  `textAutoResize = 'HEIGHT'`. Line clamp: `textTruncation = 'ENDING'` **then** `maxLines`.
- `FILL`/`HUG` only work after the node is inside an auto-layout parent.
- Gradient stops bind variables via `boundVariables.color` per stop (see `gradient()`).
- `figma.notify`, `setFileThumbnailNodeAsync`, `loadAllPagesAsync` aren't supported. Set the
  current page once per call (`await figma.setCurrentPageAsync`).
- Downscaled screenshots can drop thin glyphs (⌘) or tint colors wrongly. Zoom in on the single
  node (`screenshot({scale:4})`) before "fixing" something that's correct.
- After an error, read the page before retrying. Scripts usually roll back, but verify.
- Never run `use_figma` calls in parallel when building a library.

## Visual checks that find real bugs

When a token pair renders invisible in Figma (border equals background, text on equal fill),
check the code: it's usually invisible in the app too. Record it as a finding in the
Changelog and `docs/design-system.md`, and don't "fix" it silently in Figma.
