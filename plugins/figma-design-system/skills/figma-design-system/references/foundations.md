# Foundations: tokens.json → Figma variables and styles

`scripts/figma/create-foundations.js` turns one neutral `tokens.json` into collections,
variables, text styles and effect styles. It **creates or updates by name**, so the same file
and script are used for the first build and for every later sync. It never deletes. Names
present in Figma but missing from the file come back as `orphans` for you to handle.

## Schema

```jsonc
{
  "modes": ["Dark", "Light"],            // first = default mode (match the app's default theme)
  "colorCollection": "Color",            // optional, default "Color"
  "primitives": [                        // optional raw palette (hidden, 1 mode)
    { "name": "copper/400", "value": "#cc9268" }
  ],
  "color": [{
    "name": "accent/default",            // group/role, slash-separated
    "code": "var(--accent)",             // shorthand for codeSyntax.WEB
    "codeSyntax": { "WEB": "var(--accent)", "ANDROID": "MaterialTheme.colorScheme.primary" }, // optional, per platform
    "values": { "Dark": "#cc9268", "Light": "#b8743d" },   // #hex, #hexAA, rgba(), or "{copper/400}" alias
    "scopes": "any",                     // surface | border | text | any | effect | [explicit Figma scopes]
    "description": "Brand accent: active states, focus ring"
  }],
  "radius":  [{ "name": "radius/lg", "value": 8, "code": "var(--radius-lg)", "description": "Buttons, inputs" }],
  "spacing": [{ "name": "space/3", "value": 12, "code": "calc(var(--spacing) * 3)" }],
  "size":    [],                         // optional: fixed sizes (control heights, icon sizes)
  "text": [{
    "name": "Title/Row", "family": "Geist", "style": "SemiBold", "size": 14.5,
    "lineHeight": 1.4,                   // ≤4 → multiplier (percent); >4 → px; omit → auto
    "letterSpacing": -0.5,               // percent of font size (0.08em → 8)
    "textCase": "UPPER",                 // optional
    "description": "List row title"
  }],
  "effects": [{
    "name": "Shadow/Card",
    "effects": [{ "type": "drop", "x": 0, "y": 1, "blur": 3, "spread": 0, "color": "rgba(0,0,0,0.12)" },
                { "type": "inner", "y": 1, "color": "rgba(255,255,255,0.18)" }],
    "description": ".bm-card resting"    // type: drop | inner | blur | bg-blur; add "colorVar" to bind
  }]
}
```

`templates/tokens.example.json` is a complete, working example (tested end to end).

Scope keys → Figma scopes: `surface` FRAME_FILL+SHAPE_FILL · `border` STROKE_COLOR ·
`text` TEXT_FILL+SHAPE_FILL+STROKE_COLOR (icons use text colors as strokes) · `any` fills,
text, stroke, effect · radius CORNER_RADIUS · spacing GAP+WIDTH_HEIGHT. Primitives get `[]`
(hidden from pickers). Variable names can't contain `.`, so write `space/0_5`.

## Getting tokens.json per stack

| Stack | How |
|---|---|
| **CSS custom properties** (React, Svelte, Astro, plain) | `node scripts/extract-css-tokens.mjs src/index.css --mode 'Dark=:root' --mode 'Light=[data-theme="light"]' --out tokens.json`. It extracts colors per mode (later modes inherit missing values from the first) and skips `var()` aliases. Then rename groups (`text/1` → `text/primary`), write descriptions from how the token is used, and add radius/spacing/text/effects by hand. |
| **Tailwind v4** | Colors as above if defined in CSS. Spacing = the 4px scale actually used in `className` (`space/N`, code `calc(var(--spacing) * N)`); radius → `var(--radius-sm…2xl)`. Tailwind v3 config: read `theme.extend`. |
| **W3C / Style Dictionary JSON** (e.g. `tokens/primitive`, `tokens/semantic`) | Primitive tokens → `primitives`; semantic tokens whose `$value` is `{alias}` → `color[].values` with the same `{alias}` string (the script resolves it). Use the generated CSS var name as `code`. Modes = the theme files. |
| **Compose Multiplatform / Android** (`Color.kt`, `Theme.kt`, `Type.kt`) | Read `lightColorScheme(...)` / `darkColorScheme(...)`, and use the scheme role as the name (`color/primary`, `color/surface-container`) with `codeSyntax.ANDROID: "MaterialTheme.colorScheme.primary"`. `Type.kt` gives text styles (`sp` → px 1:1). Shapes → radius. |
| **SwiftUI** | Asset catalog colors (Any/Dark appearances) → modes; `codeSyntax.iOS: "Color.accentColor"`. |

Rules: mirror what the code has. If the code defines semantic tokens directly per theme, don't
invent primitives. If a value is hardcoded in components (no token), add it as a variable
whose code syntax is the literal and say so in the description, then report it as a finding.

## roles.json (for documentation + helpers)

Maps documentation roles to this repo's variable names. It's needed by every helper-based
script.

```json
{ "text": "text/primary", "textMuted": "text/secondary", "textSubtle": "text/tertiary",
  "bg": "surface/bg", "surface": "surface/bg-elev", "card": "surface/card-bg", "border": "border/soft",
  "accent": "accent/default", "accentTint": "accent/dim",
  "font": "Geist", "monoFont": "Geist Mono",
  "colorCollection": "Color", "spacingCollection": "Spacing", "radiusCollection": "Radius",
  "typeSample": "Bookmark everything worth keeping", "monoSample": "example.com · Nov 28 · 128" }
```

Check fonts first (`listAvailableFontsAsync` in a read-only `use_figma`): style strings
differ per family (Geist `SemiBold`, Inter `Semi Bold`). If the app's font isn't available
in Figma, use the closest available one and note it.
