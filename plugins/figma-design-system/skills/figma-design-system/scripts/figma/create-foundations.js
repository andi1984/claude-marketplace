// Create OR update foundations from tokens.json (schema: references/foundations.md).
// Idempotent: collections/variables/styles are matched by name and updated in place, so the
// same script is the reconciliation tool after token changes. Never deletes anything; it
// reports names that exist in Figma but not in tokens.json under `orphans`.
// Build with: node build-figma-script.mjs figma/create-foundations.js --no-helpers --set TOKENS=@tokens.json
const T = __TOKENS__;

function parseColor(v) {
  v = v.trim();
  let m;
  if ((m = v.match(/^#([0-9a-f]{3,8})$/i))) {
    let h = m[1]; if (h.length <= 4) h = h.split('').map((c) => c + c).join('');
    return { r: parseInt(h.slice(0, 2), 16) / 255, g: parseInt(h.slice(2, 4), 16) / 255, b: parseInt(h.slice(4, 6), 16) / 255, a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1 };
  }
  if ((m = v.match(/^rgba?\(([^)]+)\)$/i))) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return { r: p[0] / 255, g: p[1] / 255, b: p[2] / 255, a: p[3] ?? 1 };
  }
  throw new Error(`unsupported color "${v}" (use #hex, #hexAA or rgba())`);
}
const SCOPES = {
  surface: ['FRAME_FILL', 'SHAPE_FILL'],
  border: ['STROKE_COLOR'],
  text: ['TEXT_FILL', 'SHAPE_FILL', 'STROKE_COLOR'],
  any: ['FRAME_FILL', 'SHAPE_FILL', 'TEXT_FILL', 'STROKE_COLOR', 'EFFECT_COLOR'],
  effect: ['EFFECT_COLOR'],
  radius: ['CORNER_RADIUS'],
  spacing: ['GAP', 'WIDTH_HEIGHT'],
  size: ['WIDTH_HEIGHT'],
};
const scopesFor = (s, fallback) => (Array.isArray(s) ? s : SCOPES[s || fallback]);
function setSyntax(v, tok) {
  const cs = tok.codeSyntax || (tok.code ? { WEB: tok.code } : {});
  for (const [platform, val] of Object.entries(cs)) v.setVariableCodeSyntax(platform, val);
}
const report = { created: [], updated: [], orphans: [] };
const collections = await figma.variables.getLocalVariableCollectionsAsync();
const allVars = await figma.variables.getLocalVariablesAsync();
const byName = new Map(allVars.map((v) => [v.name, v]));

async function ensureCollection(name, modeNames) {
  let col = collections.find((c) => c.name === name);
  if (!col) { col = figma.variables.createVariableCollection(name); col.renameMode(col.modes[0].modeId, modeNames[0]); report.created.push(`collection ${name}`); }
  const ids = {};
  for (const m of modeNames) {
    let mode = col.modes.find((x) => x.name === m);
    if (!mode) { const id = col.addMode(m); mode = { modeId: id, name: m }; }
    ids[m] = mode.modeId;
  }
  return { col, ids };
}
function ensureVar(col, name, type) {
  let v = allVars.find((x) => x.name === name && x.variableCollectionId === col.id);
  if (!v) { v = figma.variables.createVariable(name, col, type); report.created.push(name); } else report.updated.push(name);
  byName.set(name, v);
  return v;
}
function orphansIn(col, names) { for (const v of allVars) if (v.variableCollectionId === col.id && !names.includes(v.name)) report.orphans.push(v.name); }

const out = { collections: {}, variables: {} };
// Primitives (optional): raw palette, single mode, hidden from pickers; semantic colors alias them.
if (T.primitives && T.primitives.length) {
  const { col, ids } = await ensureCollection(T.primitivesCollection || 'Primitives', ['Value']);
  for (const tok of T.primitives) { const v = ensureVar(col, tok.name, 'COLOR'); v.setValueForMode(ids.Value, parseColor(tok.value)); v.scopes = []; v.description = tok.description || ''; setSyntax(v, tok); out.variables[tok.name] = v.id; }
  out.collections[T.primitivesCollection || 'Primitives'] = col.id;
}
// Colors
if (T.color && T.color.length) {
  const name = T.colorCollection || 'Color';
  const { col, ids } = await ensureCollection(name, T.modes);
  for (const tok of T.color) {
    const v = ensureVar(col, tok.name, 'COLOR');
    for (const m of T.modes) {
      const raw = tok.values[m] ?? tok.values[T.modes[0]];
      if (typeof raw === 'string' && raw.startsWith('{')) { // alias: "{primitive/copper/400}"
        const target = byName.get(raw.slice(1, -1)); if (!target) throw new Error(`${tok.name}: alias ${raw} not found (define primitives first)`);
        v.setValueForMode(ids[m], { type: 'VARIABLE_ALIAS', id: target.id });
      } else v.setValueForMode(ids[m], parseColor(raw));
    }
    v.scopes = scopesFor(tok.scopes, 'any'); v.description = tok.description || ''; setSyntax(v, tok);
    out.variables[tok.name] = v.id;
  }
  orphansIn(col, T.color.map((t) => t.name)); out.collections[name] = col.id;
}
// Number collections
for (const [key, colName, scopeKey] of [['radius', T.radiusCollection || 'Radius', 'radius'], ['spacing', T.spacingCollection || 'Spacing', 'spacing'], ['size', T.sizeCollection || 'Size', 'size']]) {
  const list = T[key]; if (!list || !list.length) continue;
  const { col, ids } = await ensureCollection(colName, ['Value']);
  for (const tok of list) {
    const v = ensureVar(col, tok.name, 'FLOAT'); v.setValueForMode(ids.Value, tok.value);
    v.scopes = scopesFor(tok.scopes, scopeKey); v.description = tok.description || ''; setSyntax(v, tok);
    out.variables[tok.name] = v.id;
  }
  orphansIn(col, list.map((t) => t.name)); out.collections[colName] = col.id;
}
// Text styles
if (T.text && T.text.length) {
  const fonts = new Set(T.text.map((t) => t.family + '|' + t.style));
  for (const f of fonts) { const [family, style] = f.split('|'); await figma.loadFontAsync({ family, style }); }
  const existing = await figma.getLocalTextStylesAsync(); out.textStyles = {};
  for (const t of T.text) {
    let s = existing.find((x) => x.name === t.name);
    if (!s) { s = figma.createTextStyle(); s.name = t.name; report.created.push(`text ${t.name}`); } else report.updated.push(`text ${t.name}`);
    s.fontName = { family: t.family, style: t.style }; s.fontSize = t.size;
    s.lineHeight = t.lineHeight == null ? { unit: 'AUTO' } : typeof t.lineHeight === 'number' ? (t.lineHeight <= 4 ? { unit: 'PERCENT', value: t.lineHeight * 100 } : { unit: 'PIXELS', value: t.lineHeight }) : t.lineHeight;
    s.letterSpacing = { unit: 'PERCENT', value: t.letterSpacing || 0 }; // percent of font size (0.08em → 8)
    s.textCase = t.textCase || 'ORIGINAL'; s.description = t.description || '';
    out.textStyles[t.name] = s.id;
  }
}
// Effect styles. effect: { type: 'drop'|'inner'|'blur'|'bg-blur', x, y, blur, spread, color: 'rgba(...)', colorVar?: 'accent/glow' }
if (T.effects && T.effects.length) {
  const existing = await figma.getLocalEffectStylesAsync(); out.effectStyles = {};
  const vars = await figma.variables.getLocalVariablesAsync();
  for (const e of T.effects) {
    let s = existing.find((x) => x.name === e.name);
    if (!s) { s = figma.createEffectStyle(); s.name = e.name; report.created.push(`effect ${e.name}`); } else report.updated.push(`effect ${e.name}`);
    s.effects = e.effects.map((f) => {
      if (f.type === 'blur' || f.type === 'bg-blur') return { type: f.type === 'blur' ? 'LAYER_BLUR' : 'BACKGROUND_BLUR', blurType: 'NORMAL', radius: f.blur, visible: true };
      let fx = { type: f.type === 'inner' ? 'INNER_SHADOW' : 'DROP_SHADOW', color: parseColor(f.color || 'rgba(0,0,0,0.25)'), offset: { x: f.x || 0, y: f.y || 0 }, radius: f.blur || 0, spread: f.spread || 0, visible: true, blendMode: 'NORMAL' };
      if (f.colorVar) { const v = vars.find((x) => x.name === f.colorVar); if (!v) throw new Error(`effect ${e.name}: missing variable ${f.colorVar}`); fx = figma.variables.setBoundVariableForEffect(fx, 'color', v); }
      return fx;
    });
    s.description = e.description || ''; out.effectStyles[e.name] = s.id;
  }
}
return { ...out, created: report.created.length, updated: report.updated.length, createdNames: report.created, orphans: report.orphans };
