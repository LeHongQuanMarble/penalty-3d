// The players, drawn as cute chibi figures in 3D. Each one is a few numbers: nobody's photo, face or kit is used; they are original cartoons that only
// remind you of the star (hair, kit colour, number, a famous celebration).

export const CHARACTERS = [
  { id: 'cr', name: 'Cờ Rô', number: 7, skin: '#e2a67f', hair: { style: 'quiff', color: '#2a1810' }, beard: null, brow: 'strong', size: 1.04,
    kit: { main: '#c8102e', pattern: 'plain', stripe: '#c8102e', trim: '#0b6b3a', shorts: '#0b6b3a', socks: '#c8102e', boots: '#ffd166' }, celebrate: 'siu', cheer: { vi: 'SIUUUU!', en: 'SIUUUU!', a: '#ff3b30', b: '#ffd60a' }, hint: 'Số 7 · SIUUU' },
  { id: 'ms', name: 'Mét Xi', number: 10, skin: '#ebbf9d', hair: { style: 'short', color: '#6a4528' }, beard: '#6a4528', brow: 'soft', size: 0.94,
    kit: { main: '#7ab8e8', pattern: 'stripes', stripe: '#ffffff', trim: '#1b2a49', shorts: '#1b2a49', socks: '#7ab8e8', boots: '#2d2d2d' }, celebrate: 'sky', cheer: { vi: 'LÊN TRỜI!', en: 'TO THE SKY!', a: '#8fd3ff', b: '#ffffff' }, hint: 'Số 10 · chỉ tay lên trời' },
  { id: 'mb', name: 'Mờ Bắp', number: 10, skin: '#8a5a3c', hair: { style: 'buzz', color: '#14100e' }, beard: null, brow: 'soft', size: 0.99,
    kit: { main: '#1d3a8a', pattern: 'plain', stripe: '#1d3a8a', trim: '#e63946', shorts: '#ffffff', socks: '#e63946', boots: '#ffffff' }, celebrate: 'cross', cheer: { vi: 'NHANH NHƯ CHỚP!', en: 'LIGHTNING FAST!', a: '#3b82f6', b: '#ff3b30' }, hint: 'Số 10 · khoanh tay' },
  { id: 'ny', name: 'Nây Ma', number: 11, skin: '#c58b64', hair: { style: 'mohawk', color: '#f4d35e' }, beard: null, brow: 'soft', size: 0.97,
    kit: { main: '#ffd60a', pattern: 'plain', stripe: '#ffd60a', trim: '#0a7a3d', shorts: '#1d4ed8', socks: '#ffffff', boots: '#ff6b9d' }, celebrate: 'dance', cheer: { vi: 'SAMBA!', en: 'SAMBA!', a: '#ffd60a', b: '#16a34a' }, hint: 'Số 11 · nhảy samba' },
  { id: 'ha', name: 'Hô Lan', number: 9, skin: '#f1cdb1', hair: { style: 'bun', color: '#e8c36a' }, beard: null, brow: 'soft', size: 1.07,
    kit: { main: '#9bd0f5', pattern: 'plain', stripe: '#9bd0f5', trim: '#ffffff', shorts: '#ffffff', socks: '#9bd0f5', boots: '#111827' }, celebrate: 'zen', cheer: { vi: 'THIỀN & SÚT!', en: 'ZEN MODE!', a: '#a78bfa', b: '#67e8f9' }, hint: 'Số 9 · ngồi thiền' },
];

export const KEEPER_KITS = {
  green: { main: '#2fbf71', trim: '#0b3d2a', shorts: '#0b3d2a', socks: '#0b3d2a', glove: '#ffd166' },
  orange: { main: '#ff8a3d', trim: '#7a2e00', shorts: '#3a1a00', socks: '#3a1a00', glove: '#ffffff' },
  purple: { main: '#8b5cf6', trim: '#2e1065', shorts: '#2e1065', socks: '#2e1065', glove: '#fde047' },
  pink: { main: '#f472b6', trim: '#831843', shorts: '#831843', socks: '#831843', glove: '#ffffff' },
};
export const KIT_IDS = Object.keys(KEEPER_KITS);

export const byId = (id, fallback = 0) => CHARACTERS.find((c) => c.id === id) || CHARACTERS[fallback];

/** What a character wears in a role: the striker keeps the star's kit, the keeper puts a keeper's kit over the same face and hair. */
export function outfit(char, role, kitId) {
  if (role !== 'keeper') return { ...char.kit, glove: null, number: char.number };
  const k = KEEPER_KITS[kitId] || KEEPER_KITS.green;
  return { main: k.main, pattern: 'plain', stripe: k.main, trim: k.trim, shorts: k.shorts, socks: k.socks, boots: '#222222', glove: k.glove, number: 1 };
}
