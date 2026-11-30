const test = require('node:test');
const assert = require('node:assert/strict');

const { sha256, safeEqual } = require('../../src/utils/tokens');

test('sha256 genera 64 caracteres hexadecimales', () => {
  const hash = sha256('patasana');
  assert.equal(hash.length, 64);
  assert.match(hash, /^[0-9a-f]{64}$/);
});

test('safeEqual compara cadenas iguales', () => {
  assert.equal(safeEqual('abc', 'abc'), true);
});

test('safeEqual rechaza cadenas distintas', () => {
  assert.equal(safeEqual('abc', 'abd'), false);
  assert.equal(safeEqual('abc', 'abcd'), false);
});
