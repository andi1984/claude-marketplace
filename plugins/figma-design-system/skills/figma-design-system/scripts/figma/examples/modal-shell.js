// EXAMPLE (Ferrico): container with a SLOT for free content, a nested instance whose icon is
// swapped, and an exposed nested instance (edit its props from the parent instance).
// Requires: Button (examples/button.js), Icon/Close. Build:
//   node build-figma-script.mjs figma/examples/modal-shell.js --set ROLES=@roles.json
await figma.setCurrentPageAsync(pageByName('Modal'));
await loadStyleFonts(); await loadFonts([{ family: DOC_FONT, style: 'Regular' }, { family: DOC_FONT, style: 'SemiBold' }]);
if (figma.currentPage.findOne((n) => n.type === 'COMPONENT' && n.name === 'Modal Shell')) return { error: 'Modal Shell exists' };
const button = await findComponent('Button', 'Button');
const close = await findComponent('Icon/Close', 'Icons');

// Modal Actions: two Button instances; the submit one is exposed so its Label is editable
// from a Modal Actions instance. (componentPropertyReferences can NOT target a layer inside
// a nested instance; exposing the instance is the supported way.)
const actions = figma.createComponent(); actions.name = 'Modal Actions';
actions.layoutMode = 'HORIZONTAL'; actions.resize(384, 42); actions.primaryAxisSizingMode = 'FIXED'; actions.counterAxisSizingMode = 'AUTO'; actions.itemSpacing = 8; actions.paddingTop = 8; actions.fills = [];
const cancel = variantOf(button, { Size: 'Dialog', Variant: 'Default', State: 'Default' }).createInstance(); cancel.name = 'cancel'; actions.appendChild(cancel); cancel.layoutSizingHorizontal = 'FILL';
const submit = variantOf(button, { Size: 'Dialog', Variant: 'Accent', State: 'Default' }).createInstance(); submit.name = 'submit'; actions.appendChild(submit); submit.layoutSizingHorizontal = 'FILL';
setProps(cancel, { Label: 'Cancel', 'Show icon': false }); setProps(submit, { Label: 'Create tag', 'Show icon': false });
submit.isExposedInstance = true;
actions.description = 'Cancel + submit row ending a modal form. Code: <ModalActions onClose submitLabel /> in src/components/ModalShell.tsx.';
actions.x = 40; actions.y = 240;

const ms = figma.createComponent(); ms.name = 'Modal Shell';
ms.layoutMode = 'VERTICAL'; ms.resize(448, 100); ms.counterAxisSizingMode = 'FIXED'; ms.clipsContent = true;
R(ms, 'radius/xl'); ms.fills = [P('surface/bg-elev')]; STROKE(ms, 'border/default'); await ms.setEffectStyleIdAsync(ES('Shadow/Modal'));
const head = figma.createAutoLayout('HORIZONTAL', { name: 'header', primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER' }); head.fills = []; PAD(head, 10, 20); BORDER_BOTTOM(head, 'border/soft');
ms.appendChild(head); head.layoutSizingHorizontal = 'FILL';
const title = await text('title', 'Label/Section', 'New Tag', 'text/secondary'); head.appendChild(title);
const x = close.createInstance(); x.name = 'close'; x.resize(14, 14); recolor(x, 'text/secondary'); head.appendChild(x);
addProp(ms, 'Title', 'TEXT', 'New Tag', { layer: 'title', field: 'characters' });
const slot = ms.createSlot(); slot.name = 'Content'; slot.layoutMode = 'VERTICAL'; slot.fills = []; PAD(slot, 24); GAP(slot, 'space/5');
slot.layoutSizingHorizontal = 'FILL';
const a = actions.createInstance(); slot.appendChild(a); a.layoutSizingHorizontal = 'FILL';
slot.layoutSizingVertical = 'HUG'; ms.layoutSizingVertical = 'HUG'; // both, AFTER filling the slot
ms.description = 'Dialog container: 448px, radius xl, bg-elev, border, Shadow/Modal. Put the form in the Content slot. Code: <ModalShell title onClose>{form}</ModalShell>.';
ms.x = 520; ms.y = 240;
docHeader('Modal', 'Dialogs: Modal Shell with a Content slot, ending in Modal Actions.');
return { actions: actions.id, shell: ms.id, props: Object.keys(ms.componentPropertyDefinitions), height: Math.round(ms.height) };
