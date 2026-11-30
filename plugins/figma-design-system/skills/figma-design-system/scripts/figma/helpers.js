// ===== figma-design-system helpers (prepended by build-figma-script.mjs) =====
// Variables, styles and components are looked up BY NAME, so scripts don't need IDs from
// earlier calls. Throws with a clear message when a name is missing.
const __vars = await figma.variables.getLocalVariablesAsync();
const __textStyles = await figma.getLocalTextStylesAsync();
const __effectStyles = await figma.getLocalEffectStylesAsync();
const VAR = (name) => { const v = __vars.find((x) => x.name === name); if (!v) throw new Error(`missing variable "${name}"`); return v; };
const hasVar = (name) => __vars.some((x) => x.name === name);
const hex = (h) => { const s = h.replace('#', ''); const f = s.length === 3 ? s.split('').map((c) => c + c).join('') : s; return { r: parseInt(f.slice(0, 2), 16) / 255, g: parseInt(f.slice(2, 4), 16) / 255, b: parseInt(f.slice(4, 6), 16) / 255 }; };
const solid = (h, opacity) => (opacity == null ? { type: 'SOLID', color: hex(h) } : { type: 'SOLID', color: hex(h), opacity });
// Bound paint from a color variable name (optionally with paint opacity).
const P = (name, opacity) => { const p = figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }, 'color', VAR(name)); return opacity == null ? p : { ...p, opacity }; };
// Linear gradient whose stops are bound to color variables (top → bottom by default).
const gradient = (names, transform = [[0, 1, 0], [-1, 0, 1]]) => ({ type: 'GRADIENT_LINEAR', gradientTransform: transform, gradientStops: names.map((n, i) => ({ position: i / (names.length - 1), color: { r: 0, g: 0, b: 0, a: 1 }, boundVariables: { color: { type: 'VARIABLE_ALIAS', id: VAR(n).id } } })) });
const R = (node, name) => { for (const k of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) node.setBoundVariable(k, VAR(name)); };
const GAP = (node, name) => node.setBoundVariable('itemSpacing', VAR(name));
const PAD = (node, t, r = t, b = t, l = r) => { node.paddingTop = t; node.paddingRight = r; node.paddingBottom = b; node.paddingLeft = l; };
const STROKE = (node, name, weight = 1, align = 'INSIDE') => { node.strokes = [P(name)]; node.strokeWeight = weight; node.strokeAlign = align; };
const BORDER_BOTTOM = (node, name) => { node.strokes = [P(name)]; node.strokeTopWeight = 0; node.strokeLeftWeight = 0; node.strokeRightWeight = 0; node.strokeBottomWeight = 1; node.strokeAlign = 'INSIDE'; };
const TS = (name) => { const s = __textStyles.find((x) => x.name === name); if (!s) throw new Error(`missing text style "${name}"`); return s.id; };
const ES = (name) => { const s = __effectStyles.find((x) => x.name === name); if (!s) throw new Error(`missing effect style "${name}"`); return s.id; };
async function loadFonts(list) { for (const f of list) await figma.loadFontAsync(f); }
async function loadStyleFonts() { const seen = new Set(); for (const s of __textStyles) { const k = s.fontName.family + '|' + s.fontName.style; if (!seen.has(k)) { seen.add(k); await figma.loadFontAsync(s.fontName); } } }
// Text node with a text style and a color variable.
async function text(name, styleName, chars, colorVar) { const t = figma.createText(); t.name = name; await t.setTextStyleIdAsync(TS(styleName)); t.characters = chars; if (colorVar) t.fills = [P(colorVar)]; return t; }
// Plain text for documentation (font must be loaded).
function docText(chars, size, style, colorVar, family) { const t = figma.createText(); t.fontName = { family: family || DOC_FONT, style }; t.fontSize = size; t.characters = chars; if (colorVar) t.fills = [P(colorVar)]; return t; }
// Recolor every vector in an instance (icons) to a variable name or a hex.
function recolor(inst, colorVarOrHex, opacity) { const paint = colorVarOrHex.startsWith('#') ? solid(colorVarOrHex, opacity) : P(colorVarOrHex, opacity); inst.findAll((n) => n.type === 'VECTOR' || n.type === 'ELLIPSE' || n.type === 'RECTANGLE' || n.type === 'LINE' || n.type === 'POLYGON').forEach((n) => { if (n.strokes.length) n.strokes = [paint]; if (n.fills.length) n.fills = [paint]; }); }
// Set instance properties by their base names: setProps(inst, { Label: 'Save', 'Show icon': false, Icon: compId }).
function setProps(inst, map) { const props = inst.componentProperties; const out = {}; for (const [n, v] of Object.entries(map)) { const k = Object.keys(props).find((k) => k.split('#')[0] === n); if (!k) throw new Error(`instance has no property "${n}"`); out[k] = v; } inst.setProperties(out); }
const pageByName = (name) => { const p = figma.root.children.find((x) => x.name === name); if (!p) throw new Error(`missing page "${name}"`); return p; };
// Find a component / component set anywhere by exact name (searches the given page, or all loaded pages' top level).
async function findComponent(name, pageName) {
  const pages = pageName ? [pageByName(pageName)] : figma.root.children;
  for (const p of pages) { if (p !== figma.currentPage) await p.loadAsync(); const n = p.findOne((x) => (x.type === 'COMPONENT_SET' || x.type === 'COMPONENT') && x.name === name); if (n) return n; }
  throw new Error(`missing component "${name}"`);
}
const variantOf = (set, props) => { const want = Object.entries(props).map(([k, v]) => `${k}=${v}`); const n = set.children.find((c) => want.every((w) => c.name.split(', ').includes(w))); if (!n) throw new Error(`no variant ${want.join(', ')} in ${set.name}`); return n; };
// Hug both axes AFTER sizing calls (resize() silently switches to FIXED).
function hug(node) { if ('layoutMode' in node && node.layoutMode !== 'NONE') { node.primaryAxisSizingMode = 'AUTO'; node.counterAxisSizingMode = 'AUTO'; } }
// Build a variant set from axes. build(c, combo) fills one component (an auto-layout COMPONENT).
// layout: { cols: ['State'], rows: ['Size','Variant'], gap: 32, pad: 32 } → grid with headers left/top.
async function variantSet({ name, axes, build, layout = {}, description, bg }) {
  const keys = Object.keys(axes); const combos = keys.reduce((acc, k) => acc.flatMap((c) => axes[k].map((v) => ({ ...c, [k]: v }))), [{}]);
  if (combos.length > 30) throw new Error(`${name}: ${combos.length} variants > 30, split the set`);
  const comps = [];
  for (const combo of combos) { const c = figma.createComponent(); c.name = keys.map((k) => `${k}=${combo[k]}`).join(', '); c.fills = []; await build(c, combo); comps.push(c); }
  const set = figma.combineAsVariants(comps, figma.currentPage); set.name = name; if (description) set.description = description;
  const cols = layout.cols || [], rows = layout.rows || keys.filter((k) => !cols.includes(k));
  const key = (combo, ks) => ks.map((k) => combo[k]).join(' · ');
  const colKeys = [...new Set(combos.map((c) => key(c, cols)))], rowKeys = [...new Set(combos.map((c) => key(c, rows)))];
  const gap = layout.gap ?? 32, pad = layout.pad ?? 32;
  const cellW = Math.max(...comps.map((c) => c.width)) + gap, cellH = Math.max(...comps.map((c) => c.height)) + gap;
  set.layoutMode = 'NONE';
  combos.forEach((combo, i) => { const c = comps[i]; c.x = pad + colKeys.indexOf(key(combo, cols)) * cellW; c.y = pad + rowKeys.indexOf(key(combo, rows)) * cellH; });
  set.resize(pad * 2 + colKeys.length * cellW - gap, pad * 2 + rowKeys.length * cellH - gap);
  set.fills = bg ? [P(bg)] : [solid('#1b1a18')]; set.cornerRadius = 12;
  return { set, comps, colKeys, rowKeys, cellW, cellH, pad };
}
// Add a property to a component set (or a single component) and wire it to layers by name in every variant.
// bind: { layer: 'label', field: 'characters' | 'visible' | 'mainComponent' }  (array allowed)
function addProp(set, name, type, def, bind) {
  const key = set.addComponentProperty(name, type, def);
  for (const v of (set.type === 'COMPONENT_SET' ? set.children : [set])) for (const b of [].concat(bind || [])) { const n = v.findOne((x) => x.name === b.layer); if (n) n.componentPropertyReferences = { ...(n.componentPropertyReferences || {}), [b.field]: key }; }
  return key;
}
// Documentation header (title + description) at the page's top-left, plus row/col labels for a variantSet grid.
function docHeader(title, desc, x = 40, y = 60) {
  const t = docText(title, 32, 'SemiBold', ROLES.text); t.x = x; t.y = y;
  const d = docText(desc, 14, 'Regular', ROLES.textMuted); d.x = x; d.y = y + 52; d.resize(900, 20); d.textAutoResize = 'HEIGHT';
  return [t.id, d.id];
}
function gridLabels(g, x0, y0) {
  const ids = [];
  g.colKeys.forEach((k, i) => { if (!k) return; const t = docText(k, 12, 'Medium', ROLES.textSubtle); t.x = x0 + g.pad + i * g.cellW; t.y = y0 - 24; ids.push(t.id); });
  g.rowKeys.forEach((k, i) => { if (!k) return; const t = docText(k, 12, 'Medium', ROLES.textSubtle); t.x = x0 - 8 - t.width; t.y = y0 + g.pad + i * g.cellH + 6; ids.push(t.id); });
  return ids;
}
// Next free x to the right of everything on the current page.
const nextX = (gap = 80) => figma.currentPage.children.reduce((m, n) => Math.max(m, n.x + n.width), 0) + gap;
// ROLES maps documentation roles to this file's variable names. Fill once per repo
// (build-figma-script --set ROLES=@roles.json) and keep it in the state ledger.
const ROLES = __ROLES__;
const DOC_FONT = ROLES.font || 'Inter';
// ===== end helpers =====
