// Create icon components on the Icons page from icons.json (scripts/extract-icons.mjs).
// Idempotent: icons whose component name already exists are skipped (pass the full set again
// after adding icons in code). Returns { "Icon/Close": "5:5", ... } for Code Connect.
// Build with: node build-figma-script.mjs figma/create-icons.js --set ROLES=@roles.json \
//   --set ICONS=@icons.json --set BASE=16 --set SOURCE='"src/components/icons.tsx"'
// BASE: component size in px (the most common size in code). Larger sets (>~60 icons or
// >45 KB) must be split across calls: build with a subset of icons.json each time.
const ICONS = __ICONS__;
const BASE = __BASE__;
const SOURCE = __SOURCE__;
await figma.setCurrentPageAsync(pageByName('Icons'));
await loadFonts([{ family: DOC_FONT, style: 'Regular' }, { family: DOC_FONT, style: 'SemiBold' }, { family: ROLES.monoFont || DOC_FONT, style: 'Regular' }]);
const existing = new Set(figma.currentPage.findAllWithCriteria({ types: ['COMPONENT'] }).map((n) => n.name));
let grid = figma.currentPage.findOne((n) => n.name === 'Icons / Grid' && n.type === 'FRAME');
const created = {}, skipped = [], errors = [];
if (!grid) {
  docHeader('Icons', `${Object.keys(ICONS).length} icons from ${SOURCE}. Base component ${BASE}px; swap via the Icon property on components. Color comes from the bound variable (${ROLES.text}); override per use.`);
  grid = figma.createAutoLayout('HORIZONTAL', { name: 'Icons / Grid', itemSpacing: 12, counterAxisSpacing: 12 });
  grid.layoutWrap = 'WRAP'; grid.fills = []; grid.x = 40; grid.y = 200; grid.resize(960, 100); grid.primaryAxisSizingMode = 'FIXED'; grid.counterAxisSizingMode = 'AUTO';
}
for (const [name, { svg, size, export: exp }] of Object.entries(ICONS)) {
  const compName = 'Icon/' + name;
  if (existing.has(compName)) { skipped.push(name); continue; }
  try {
    const node = figma.createNodeFromSvg(svg.replace(/width="[^"]*" height="[^"]*"/, `width="${BASE}" height="${BASE}"`));
    const comp = figma.createComponent(); comp.name = compName; comp.resize(BASE, BASE); comp.fills = [];
    for (const ch of [...node.children]) comp.appendChild(ch);
    node.remove();
    comp.findAll((n) => 'strokes' in n && n.type !== 'COMPONENT').forEach((n) => {
      if (n.strokes.length) n.strokes = [P(ROLES.text)];
      if (n.fills && n.fills.length && n.fills[0].type === 'SOLID') n.fills = [P(ROLES.text)];
      if ('constraints' in n) n.constraints = { horizontal: 'SCALE', vertical: 'SCALE' };
    });
    comp.description = `${exp || name} from ${SOURCE}. Default size in code: ${size}px. Recolor with a text/accent variable.`;
    const cell = figma.createAutoLayout('VERTICAL', { name: 'cell / ' + name, itemSpacing: 10, counterAxisAlignItems: 'CENTER' });
    PAD(cell, 16, 8, 12, 8); cell.resize(96, 80); cell.counterAxisSizingMode = 'FIXED'; cell.primaryAxisSizingMode = 'AUTO';
    cell.fills = [P(ROLES.surface)]; cell.cornerRadius = 8;
    cell.appendChild(comp);
    const t = docText(name, 9.5, 'Regular', ROLES.textMuted, ROLES.monoFont); cell.appendChild(t);
    grid.appendChild(cell);
    created[compName] = comp.id;
  } catch (e) { errors.push(`${name}: ${e.message}`); }
}
return { created, createdCount: Object.keys(created).length, skipped, errors, gridId: grid.id };
