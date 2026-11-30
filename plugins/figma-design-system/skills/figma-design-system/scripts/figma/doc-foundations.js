// (Re)build one foundations documentation page from the file's own variables and styles.
// Rerunnable: replaces the frame named "Doc / <PAGE>" on that page and nothing else.
// Build with: node build-figma-script.mjs figma/doc-foundations.js --set ROLES=@roles.json \
//   --set PAGE='"Colors"' --set INTRO='"Semantic color tokens from src/index.css …"'
// PAGE: "Colors" | "Typography" | "Spacing & Radius" | "Effects"
const PAGE = __PAGE__;
const INTRO = __INTRO__;
await figma.setCurrentPageAsync(pageByName(PAGE));
const mono = ROLES.monoFont || DOC_FONT;
await loadFonts([{ family: DOC_FONT, style: 'Regular' }, { family: DOC_FONT, style: 'Medium' }, { family: DOC_FONT, style: 'SemiBold' }, { family: mono, style: 'Regular' }]);
await loadStyleFonts();
const old = figma.currentPage.findOne((n) => n.name === `Doc / ${PAGE}`); if (old) old.remove();

const root = figma.createAutoLayout('VERTICAL', { name: `Doc / ${PAGE}`, itemSpacing: 32 }); root.fills = []; root.x = 40; root.y = 60;
const title = docText(PAGE, 32, 'SemiBold', ROLES.text); root.appendChild(title);
const intro = docText(INTRO, 14, 'Regular', ROLES.textMuted); root.appendChild(intro); intro.resize(1100, 20); intro.textAutoResize = 'HEIGHT';
const panel = (name, width) => { const f = figma.createAutoLayout('VERTICAL', { name, itemSpacing: 24 }); f.fills = [P(ROLES.bg)]; f.cornerRadius = 16; PAD(f, 32); f.resize(width, 10); f.counterAxisSizingMode = 'FIXED'; f.primaryAxisSizingMode = 'AUTO'; return f; };
const row = (name, gap = 14) => { const r = figma.createAutoLayout('HORIZONTAL', { name, itemSpacing: gap }); r.counterAxisAlignItems = 'CENTER'; r.fills = []; return r; };
const fixedText = (t, w) => { t.resize(w, t.height); t.textAutoResize = 'HEIGHT'; return t; };
const allVars = await figma.variables.getLocalVariablesAsync();
const collections = await figma.variables.getLocalVariableCollectionsAsync();

if (PAGE === 'Colors') {
  const col = collections.find((c) => c.name === (ROLES.colorCollection || 'Color'));
  const vars = allVars.filter((v) => v.variableCollectionId === col.id);
  const groups = {}; for (const v of vars) (groups[v.name.split('/')[0]] ||= []).push(v);
  const cols = row('modes', 32); cols.counterAxisAlignItems = 'MIN'; root.appendChild(cols);
  for (const mode of col.modes) {
    const p = panel(`Colors / ${mode.name}`, 640); cols.appendChild(p);
    p.setExplicitVariableModeForCollection(col, mode.modeId);
    p.appendChild(docText(mode.name, 18, 'SemiBold', ROLES.text));
    for (const [g, list] of Object.entries(groups)) {
      const sec = figma.createAutoLayout('VERTICAL', { name: g, itemSpacing: 8 }); sec.fills = []; p.appendChild(sec); sec.layoutSizingHorizontal = 'FILL';
      const gl = docText(g.toUpperCase(), 10.5, 'SemiBold', ROLES.textSubtle); gl.letterSpacing = { unit: 'PERCENT', value: 8 }; sec.appendChild(gl);
      for (const v of list) {
        const r = row(v.name); sec.appendChild(r); r.layoutSizingHorizontal = 'FILL';
        const sw = figma.createRectangle(); sw.resize(40, 28); sw.cornerRadius = 6; sw.fills = [P(v.name)]; sw.strokes = [P(ROLES.border)]; sw.strokeWeight = 1; r.appendChild(sw);
        r.appendChild(fixedText(docText(v.name, 13, 'Medium', ROLES.text), 190));
        r.appendChild(fixedText(docText(Object.values(v.codeSyntax)[0] || '—', 11.5, 'Regular', ROLES.textMuted, mono), 170));
        const d = docText(v.description || ' ', 11, 'Regular', ROLES.textSubtle); r.appendChild(d); d.layoutSizingHorizontal = 'FILL'; d.textAutoResize = 'HEIGHT';
      }
    }
  }
}
if (PAGE === 'Typography') {
  const p = panel('Typography / Styles', 1100); p.itemSpacing = 0; root.appendChild(p);
  for (const s of __textStyles) {
    const r = row(s.name, 24); r.paddingTop = r.paddingBottom = 14; BORDER_BOTTOM(r, ROLES.border); p.appendChild(r); r.layoutSizingHorizontal = 'FILL';
    const meta = figma.createAutoLayout('VERTICAL', { name: 'meta', itemSpacing: 2 }); meta.fills = []; r.appendChild(meta); meta.resize(280, 10); meta.counterAxisSizingMode = 'FIXED'; meta.primaryAxisSizingMode = 'AUTO';
    const n = docText(s.name, 12.5, 'Medium', ROLES.text); meta.appendChild(n); n.layoutSizingHorizontal = 'FILL';
    const lh = s.lineHeight.unit === 'PERCENT' ? (s.lineHeight.value / 100).toFixed(2) : s.lineHeight.unit === 'PIXELS' ? s.lineHeight.value + 'px' : 'auto';
    const spec = docText(`${s.fontName.family} ${s.fontName.style} · ${s.fontSize}px · lh ${lh}${s.letterSpacing.value ? ' · ls ' + s.letterSpacing.value + '%' : ''}${s.textCase === 'UPPER' ? ' · upper' : ''}`, 10.5, 'Regular', ROLES.textSubtle, mono);
    meta.appendChild(spec); spec.layoutSizingHorizontal = 'FILL'; spec.textAutoResize = 'HEIGHT';
    const sample = figma.createText(); await sample.setTextStyleIdAsync(s.id); sample.characters = /mono/i.test(s.fontName.family) || /^mono/i.test(s.name) ? (ROLES.monoSample || 'example.com · Nov 28 · 128') : (ROLES.typeSample || 'The quick brown fox jumps over the lazy dog'); sample.fills = [P(ROLES.text)]; r.appendChild(sample); sample.layoutSizingHorizontal = 'FILL';
    r.appendChild(fixedText(docText(s.description || ' ', 11, 'Regular', ROLES.textSubtle), 260));
  }
}
if (PAGE === 'Spacing & Radius') {
  const wrap = row('panels', 32); wrap.counterAxisAlignItems = 'MIN'; root.appendChild(wrap);
  for (const [colName, kind] of [[ROLES.spacingCollection || 'Spacing', 'spacing'], [ROLES.radiusCollection || 'Radius', 'radius']]) {
    const col = collections.find((c) => c.name === colName); if (!col) continue;
    const p = panel(colName, kind === 'spacing' ? 520 : 560); p.itemSpacing = kind === 'spacing' ? 10 : 20; wrap.appendChild(p);
    p.appendChild(docText(colName, 18, 'SemiBold', ROLES.text));
    const vars = allVars.filter((v) => v.variableCollectionId === col.id);
    const holder = kind === 'radius' ? (() => { const g = row('grid', 20); g.layoutWrap = 'WRAP'; g.counterAxisSpacing = 20; p.appendChild(g); g.layoutSizingHorizontal = 'FILL'; return g; })() : p;
    for (const v of vars) {
      const val = v.valuesByMode[col.modes[0].modeId]; const cs = Object.values(v.codeSyntax)[0] || '';
      if (kind === 'spacing') {
        const r = row(v.name, 16); holder.appendChild(r);
        r.appendChild(fixedText(docText(v.name, 12.5, 'Medium', ROLES.text), 100));
        r.appendChild(fixedText(docText(val + 'px', 11.5, 'Regular', ROLES.textMuted, mono), 48));
        const bar = figma.createRectangle(); bar.resize(Math.max(val, 1), 12); bar.cornerRadius = 2; bar.fills = [P(ROLES.accent)]; r.appendChild(bar); if (val > 0) bar.setBoundVariable('width', v);
        r.appendChild(docText(cs, 11, 'Regular', ROLES.textSubtle, mono));
      } else {
        const c = figma.createAutoLayout('VERTICAL', { name: v.name, itemSpacing: 8, counterAxisAlignItems: 'CENTER' }); c.fills = []; holder.appendChild(c);
        const sq = figma.createRectangle(); sq.resize(64, 64); sq.fills = [P(ROLES.accentTint || ROLES.surface)]; sq.strokes = [P(ROLES.accent)]; sq.strokeWeight = 1; R(sq, v.name); c.appendChild(sq);
        c.appendChild(docText(v.name, 12, 'Medium', ROLES.text)); c.appendChild(docText(val >= 999 ? 'full' : val + 'px', 10.5, 'Regular', ROLES.textSubtle, mono));
      }
    }
  }
}
if (PAGE === 'Effects') {
  const g = row('grid', 40); g.layoutWrap = 'WRAP'; g.counterAxisSpacing = 48; g.fills = [P(ROLES.bg)]; g.cornerRadius = 16; PAD(g, 48); g.resize(1100, 10); g.primaryAxisSizingMode = 'FIXED'; g.counterAxisSizingMode = 'AUTO'; g.counterAxisAlignItems = 'MIN';
  root.appendChild(g);
  for (const s of __effectStyles) {
    const c = figma.createAutoLayout('VERTICAL', { name: s.name, itemSpacing: 12 }); c.fills = []; g.appendChild(c);
    const sq = figma.createRectangle(); sq.resize(200, 110); sq.cornerRadius = 12; sq.fills = [P(ROLES.card || ROLES.surface)]; sq.strokes = [P(ROLES.border)]; sq.strokeWeight = 1; await sq.setEffectStyleIdAsync(s.id); c.appendChild(sq);
    c.appendChild(docText(s.name, 12.5, 'Medium', ROLES.text));
    c.appendChild(fixedText(docText(s.description || ' ', 11, 'Regular', ROLES.textSubtle), 200));
  }
}
root.clipsContent = false;
return { root: root.id, page: PAGE };
