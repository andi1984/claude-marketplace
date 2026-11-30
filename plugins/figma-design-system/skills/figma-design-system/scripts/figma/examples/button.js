// EXAMPLE (Ferrico): variant matrix + icon INSTANCE_SWAP + optional nested component.
// Copy, then change names/tokens to the target repo. Shows: variantSet grid, bound fills,
// gradient fill bound to variables, effect style, text style, addProp wiring, grid labels.
// Build: node build-figma-script.mjs figma/examples/button.js --set ROLES=@roles.json
await figma.setCurrentPageAsync(pageByName('Button'));
await loadStyleFonts(); await loadFonts([{ family: DOC_FONT, style: 'Regular' }, { family: DOC_FONT, style: 'Medium' }, { family: DOC_FONT, style: 'SemiBold' }]);
if (figma.currentPage.findOne((n) => n.type === 'COMPONENT_SET' && n.name === 'Button')) return { error: 'Button exists: edit it in place instead of rebuilding' };
const plus = await findComponent('Icon/Plus', 'Icons');
const variants = ['Default', 'Accent', 'Accent outline', 'Danger'];
const g = await variantSet({
  name: 'Button',
  axes: { Size: ['Header', 'Dialog'], Variant: variants, State: ['Default', 'Hover'] },
  layout: { rows: ['Size', 'Variant'], cols: ['State'] },
  description: 'Text button (patterns in src/CLAUDE.md). Default, Accent (.btn-accent, one per surface), Accent outline (toggles), Danger. Header 32px / 12px, Dialog 34px / 12.5px. Code: inline styles today.',
  build: async (c, { Size, Variant, State }) => {
    c.layoutMode = 'HORIZONTAL'; c.primaryAxisAlignItems = 'CENTER'; c.counterAxisAlignItems = 'CENTER';
    c.resize(80, Size === 'Header' ? 32 : 34); c.primaryAxisSizingMode = 'AUTO'; c.counterAxisSizingMode = 'FIXED'; // resize first, then hug
    PAD(c, 0, Size === 'Header' ? 11 : 16); GAP(c, 'space/1_5'); R(c, 'radius/lg');
    const hover = State === 'Hover'; let ink;
    if (Variant === 'Default') { c.fills = [P(hover ? 'state/btn-hover' : 'surface/input-bg')]; STROKE(c, 'border/soft'); ink = 'text/primary'; }
    if (Variant === 'Danger') { c.fills = [P('surface/input-bg')]; STROKE(c, hover ? 'status/danger' : 'border/soft'); ink = 'status/danger'; }
    if (Variant === 'Accent outline') { c.fills = hover ? [P('accent/dim')] : []; STROKE(c, 'accent/default'); ink = 'accent/default'; }
    if (Variant === 'Accent') { c.fills = hover ? [gradient(['accent/default', 'accent/deep']), solid('#ffffff', 0.06)] : [gradient(['accent/default', 'accent/deep'])]; ink = 'accent/on-accent'; await c.setEffectStyleIdAsync(ES('Shadow/Accent Button')); }
    const icon = plus.createInstance(); icon.name = 'icon'; icon.resize(13, 13); recolor(icon, ink); c.appendChild(icon);
    c.appendChild(await text('label', Size === 'Header' ? 'Control/Small' : 'Control/Base', 'Add', ink));
  },
});
addProp(g.set, 'Label', 'TEXT', 'Add', { layer: 'label', field: 'characters' });
addProp(g.set, 'Show icon', 'BOOLEAN', true, { layer: 'icon', field: 'visible' });
addProp(g.set, 'Icon', 'INSTANCE_SWAP', plus.id, { layer: 'icon', field: 'mainComponent' });
g.set.x = 200; g.set.y = 240;
const docs = [...docHeader('Button', 'Text buttons for toolbar and dialog actions. One Accent button per surface.'), ...gridLabels(g, 200, 240)];
return { set: g.set.id, variants: g.comps.length, props: Object.keys(g.set.componentPropertyDefinitions), docs };
