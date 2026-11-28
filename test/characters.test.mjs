import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTERS, KEEPER_KITS, byId, outfit } from '../src/characters.js';

const hex = /^#[0-9a-f]{6}$/i;
test('every character is complete and unique', () => {
  assert.ok(CHARACTERS.length >= 5); assert.equal(new Set(CHARACTERS.map((c) => c.id)).size, CHARACTERS.length);
  for (const c of CHARACTERS) {
    assert.ok(c.name && c.number > 0 && hex.test(c.skin) && hex.test(c.hair.color), c.id);
    for (const k of ['main', 'stripe', 'trim', 'shorts', 'socks', 'boots']) assert.ok(hex.test(c.kit[k]), c.id + ' ' + k);
    assert.ok(['siu', 'sky', 'cross', 'dance', 'zen'].includes(c.celebrate));
    assert.ok(c.cheer.vi && c.cheer.en && hex.test(c.cheer.a) && hex.test(c.cheer.b), c.id + ' cheer');
  }
});
test('the two famous ones are recognisable by their number and kit', () => {
  assert.equal(byId('cr').number, 7); assert.equal(byId('cr').kit.main, '#c8102e'); assert.equal(byId('cr').celebrate, 'siu');
  assert.equal(byId('ms').number, 10); assert.equal(byId('ms').kit.pattern, 'stripes'); assert.ok(byId('ms').beard);
});
test('a keeper keeps the face and wears a keeper kit with gloves and number 1', () => {
  const o = outfit(byId('cr'), 'keeper', 'orange'); assert.equal(o.main, KEEPER_KITS.orange.main); assert.ok(o.glove); assert.equal(o.number, 1);
  assert.equal(outfit(byId('cr'), 'striker').number, 7); assert.equal(outfit(byId('cr'), 'striker').glove, null);
  assert.equal(byId('nope', 2).id, CHARACTERS[2].id);
});
