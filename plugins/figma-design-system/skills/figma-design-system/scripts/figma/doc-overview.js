// (Re)build Cover, Getting started or Changelog. Rerunnable: replaces "Doc / <PAGE>".
// Build with: node build-figma-script.mjs figma/doc-overview.js --set ROLES=@roles.json \
//   --set PAGE='"Cover"' --set CONTENT=@overview.json
// overview.json (all fields used by the respective page):
// {
//   "app": "Ferrico", "headline": "Design System",
//   "tagline": "Tokens, components and patterns for …\nBuilt from the React code in src/ …",
//   "meta": [["Version", "0.1 · app v0.18.2"], ["Source", "owner/repo · src/"], ["Updated", "2026-11-30"]],
//   "intro": "This file is the <App> component library …",
//   "cards": [["Design-first workflow", "1. …\n2. …"], ["Rules", "• …"], ["Where things live", "…"]],
//   "map": [["Figma component", "Code", "File"], ["Kbd", "<Kbd shortcut tone />", "src/components/Kbd.tsx"]],
//   "changelog": [["0.1", "2026-11-30", "Initial library …"]]
// }
const PAGE = __PAGE__;
const C = __CONTENT__;
await figma.setCurrentPageAsync(pageByName(PAGE));
const mono = ROLES.monoFont || DOC_FONT;
await loadFonts([{ family: DOC_FONT, style: 'Regular' }, { family: DOC_FONT, style: 'Medium' }, { family: DOC_FONT, style: 'SemiBold' }, { family: DOC_FONT, style: 'Bold' }, { family: mono, style: 'Regular' }]);
const old = figma.currentPage.findOne((n) => n.name === `Doc / ${PAGE}`); if (old) old.remove();
const lead = (t, pct = 150) => { t.lineHeight = { unit: 'PERCENT', value: pct }; return t; };
const wrapText = (t, parent) => { parent.appendChild(t); t.layoutSizingHorizontal = 'FILL'; t.textAutoResize = 'HEIGHT'; return t; };
const label = (s) => { const t = docText(s, 12, 'SemiBold', ROLES.accent); t.letterSpacing = { unit: 'PERCENT', value: 8 }; t.textCase = 'UPPER'; return t; };
const card = (name) => { const c = figma.createAutoLayout('VERTICAL', { name, itemSpacing: 14 }); c.fills = [P(ROLES.surface)]; STROKE(c, ROLES.border); c.cornerRadius = 12; PAD(c, 28); return c; };
let root;

if (PAGE === 'Cover') {
  root = figma.createFrame(); root.name = 'Doc / Cover'; root.fills = [P(ROLES.bg)];
  root.layoutMode = 'VERTICAL'; root.primaryAxisAlignItems = 'SPACE_BETWEEN'; PAD(root, 110, 120);
  root.resize(1920, 960); root.primaryAxisSizingMode = 'FIXED'; root.counterAxisSizingMode = 'FIXED';
  root.appendChild(docText(C.app, 22, 'SemiBold', ROLES.text));
  const mid = figma.createAutoLayout('VERTICAL', { name: 'headline', itemSpacing: 24 }); mid.fills = []; root.appendChild(mid);
  const bar = figma.createRectangle(); bar.name = 'accent-bar'; bar.resize(160, 6); bar.cornerRadius = 3; bar.fills = [P(ROLES.accent)]; mid.appendChild(bar);
  const h = docText(C.headline || 'Design System', 120, 'Bold', ROLES.text); h.letterSpacing = { unit: 'PERCENT', value: -4 }; lead(h, 100); mid.appendChild(h);
  mid.appendChild(lead(docText(C.tagline || '', 26, 'Regular', ROLES.textMuted), 145));
  const foot = figma.createAutoLayout('HORIZONTAL', { name: 'meta', itemSpacing: 48 }); foot.fills = []; root.appendChild(foot);
  for (const [k, v] of C.meta || []) { const col = figma.createAutoLayout('VERTICAL', { name: k, itemSpacing: 6 }); col.fills = []; foot.appendChild(col); const a = docText(k, 12, 'SemiBold', ROLES.textSubtle); a.textCase = 'UPPER'; a.letterSpacing = { unit: 'PERCENT', value: 8 }; col.appendChild(a); col.appendChild(docText(v, 15, 'Regular', ROLES.text, mono)); }
}
if (PAGE === 'Getting started') {
  root = figma.createAutoLayout('VERTICAL', { name: 'Doc / Getting started', itemSpacing: 40 }); root.fills = [P(ROLES.bg)]; PAD(root, 64, 72); root.cornerRadius = 16;
  root.resize(1440, 10); root.counterAxisSizingMode = 'FIXED'; root.primaryAxisSizingMode = 'AUTO';
  root.appendChild(docText('Getting started', 40, 'SemiBold', ROLES.text));
  wrapText(lead(docText(C.intro || '', 16, 'Regular', ROLES.textMuted)), root);
  const cols = figma.createAutoLayout('HORIZONTAL', { name: 'columns', itemSpacing: 32 }); cols.fills = []; root.appendChild(cols); cols.layoutSizingHorizontal = 'FILL';
  for (const [t, body] of C.cards || []) { const c = card(t); cols.appendChild(c); c.layoutSizingHorizontal = 'FILL'; c.layoutSizingVertical = 'FILL'; c.appendChild(label(t)); wrapText(lead(docText(body, 14, 'Regular', ROLES.text)), c); }
  if (C.map && C.map.length) {
    const tbl = card('component-map'); tbl.itemSpacing = 0; root.appendChild(tbl); tbl.layoutSizingHorizontal = 'FILL';
    tbl.appendChild(label('Component ↔ code'));
    C.map.forEach((r, i) => {
      const row = figma.createAutoLayout('HORIZONTAL', { name: 'row', itemSpacing: 24 }); row.fills = []; row.paddingTop = row.paddingBottom = 10; if (i < C.map.length - 1) BORDER_BOTTOM(row, ROLES.border);
      tbl.appendChild(row); row.layoutSizingHorizontal = 'FILL';
      r.forEach((cell, j) => wrapText(docText(cell, i === 0 ? 11 : j === 0 ? 13 : 12, i === 0 ? 'SemiBold' : j === 0 ? 'Medium' : 'Regular', i === 0 ? ROLES.textSubtle : j === 0 ? ROLES.text : ROLES.textMuted, j === 0 ? DOC_FONT : mono), row));
    });
  }
}
if (PAGE === 'Changelog') {
  root = figma.createAutoLayout('VERTICAL', { name: 'Doc / Changelog', itemSpacing: 28 }); root.fills = [P(ROLES.bg)]; PAD(root, 64, 72); root.cornerRadius = 16;
  root.resize(1100, 10); root.counterAxisSizingMode = 'FIXED'; root.primaryAxisSizingMode = 'AUTO';
  root.appendChild(docText('Changelog', 40, 'SemiBold', ROLES.text));
  for (const [ver, date, body] of C.changelog || []) { const c = card(ver); root.appendChild(c); c.layoutSizingHorizontal = 'FILL'; c.appendChild(docText(`${ver}  ·  ${date}`, 13, 'Regular', ROLES.accent, mono)); wrapText(lead(docText(body, 14, 'Regular', ROLES.text), 155), c); }
}
if (!root) throw new Error(`PAGE must be Cover, Getting started or Changelog, got ${PAGE}`);
root.x = 0; root.y = 0;
return { root: root.id, page: PAGE, height: Math.round(root.height) };
