// SPDX-License-Identifier: AGPL-3.0-only
const signals = [['👋', 'Hello'], ['👍', 'OK'], ['🆘', 'Help'], ['⏳', 'Wait'], ['🙏', 'Thanks'], ['✅', 'Done'], ['😅', 'Oops'], ['🎉', 'Yay']];

const sayMs = 5000;

function nameOK(value) {
  return typeof value === 'string' && Array.from(value).length <= 12 && (value === '' || /^[\p{L}\p{N}][\p{L}\p{N}\p{M} .'’_\-]*$/u.test(value) && value === value.trim() && !/\p{Default_Ignorable_Code_Point}/u.test(value));
}

function thought(p, a, o) {
  if (p.energy < 20) return ['😴', 'Low energy'];
  if (a?.done && !p.inv.trayDirty && !p.inv.trayEmpty && !p.inv.bag) return ['✅', 'Job done'];
  if (!a) return ['🤔', 'Choosing a job'];
  if (o?.kind === 'wait') return ['⏳', 'Waiting'];
  if (o?.station === 'wash') return ['🧼', 'Wash hands'];
  if (o?.station === 'trayReturn' || p.inv.trayDirty) return ['🍽️', 'Return tray'];
  return {
    hot: ['☕', 'Hot drinks'],
    cold: ['🥤', 'Cold drinks'],
    fries: ['🍟', 'Fries'],
    burger: ['🍔', 'Burgers'],
    pack: ['🛍️', 'Assembly'],
    spill: ['🧹', 'Mop the floor'],
    bin: ['🗑️', 'Rubbish'],
    toilet: ['🚽', 'Restroom'],
    shelf: ['🧽', 'Clean shelf'],
    table: ['🧽', 'Clean table']
  }[a.type] || ['📋', 'Jobs'];
}

export { nameOK, sayMs, signals, thought };
