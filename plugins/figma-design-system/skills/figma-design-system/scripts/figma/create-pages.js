// Create the library page skeleton (idempotent: existing pages are kept and reused).
// Build with: node build-figma-script.mjs figma/create-pages.js --no-helpers \
//   --set COMPONENT_PAGES='["Button","Icon Button","Modal"]' --set CANVAS='"#141312"'
// CANVAS: page background (use the app's darkest surface for dark-first apps, "#F5F5F5" for light).
const COMPONENT_PAGES = __COMPONENT_PAGES__;
const CANVAS = __CANVAS__;
const names = ['Cover', 'Getting started', 'Changelog', '——— FOUNDATIONS ———', 'Colors', 'Typography', 'Spacing & Radius', 'Effects', 'Icons', '——— COMPONENTS ———', ...COMPONENT_PAGES, '——— UTILITIES ———', '_Scratch'];
const h = CANVAS.replace('#', '');
const bg = [{ type: 'SOLID', color: { r: parseInt(h.slice(0, 2), 16) / 255, g: parseInt(h.slice(2, 4), 16) / 255, b: parseInt(h.slice(4, 6), 16) / 255 } }];
const out = {};
const first = figma.root.children[0];
if (first.name === 'Page 1' && first.children.length === 0 && !figma.root.children.some((p) => p.name === 'Cover')) first.name = 'Cover';
for (const n of names) {
  let p = figma.root.children.find((x) => x.name === n);
  if (!p) { p = figma.createPage(); p.name = n; }
  if (!n.startsWith('———')) p.backgrounds = bg;
  out[n] = p.id;
}
// keep the canonical order (other user pages stay after ours)
names.forEach((n, i) => { const p = figma.root.children.find((x) => x.name === n); figma.root.insertChild(i, p); });
return out;
