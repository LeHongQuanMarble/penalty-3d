import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fold, words, pickChoice } from '../src/match.js';

const abcd = (a, b, c, d) => [['A', a], ['B', b], ['C', c], ['D', d]].map(([key, text]) => ({ key, text, html: text }));

test('fold: accents, case, punctuation', () => {
  assert.equal(fold('  Hà Nội!, Đà Nẵng '), 'ha noi da nang');
});

test('number words become digits', () => assert.deepEqual(words('bốn quả'), ['4', 'qua']));

test('the whole answer, loosely', () => {
  const cs = abcd('Hà Nội', 'Huế', 'Đà Nẵng', 'Cần Thơ');
  assert.equal(pickChoice('hà nội', cs).key, 'A');
  assert.equal(pickChoice('thủ đô là hà nội', cs).key, 'A');
  assert.equal(pickChoice('da nang', cs).key, 'C');
  assert.equal(pickChoice('cần thơ ạ', cs).key, 'D');
});

test('a letter, however it is heard', () => {
  const cs = abcd('Hà Nội', 'Huế', 'Đà Nẵng', 'Cần Thơ');
  assert.equal(pickChoice('đáp án B', cs).key, 'B');
  assert.equal(pickChoice('chọn xê', cs).key, 'C');
  assert.equal(pickChoice('đê', cs).key, 'D');
  assert.equal(pickChoice('a', cs).key, 'A');
});

test('a spoken number meets a numeric answer', () => {
  const cs = abcd('3', '4', '5', '6');
  assert.equal(pickChoice('bốn', cs).key, 'B');
  assert.equal(pickChoice('4', cs).key, 'B');
  assert.equal(pickChoice('năm', cs).key, 'C');
});

test('unclear: nothing matches, or two match equally', () => {
  const cs = abcd('Hà Nội', 'Huế', 'Đà Nẵng', 'Cần Thơ');
  assert.equal(pickChoice('', cs), null);
  assert.equal(pickChoice('xin chào các bạn', cs), null);
  assert.equal(pickChoice('huế hà nội', cs), null);
});

test('the exact answer beats a close one', () => {
  const cs = abcd('40', '4', '14', '400');
  assert.equal(pickChoice('4', cs).key, 'B');
  assert.equal(pickChoice('40', cs).key, 'A');
});

test('true and false by their words; a letter is not a thing there', () => {
  const tf = [{ key: 'T', text: 'Đúng', html: 'Đúng' }, { key: 'F', text: 'Sai', html: 'Sai' }];
  assert.equal(pickChoice('đúng rồi', tf, 'truefalse').key, 'T');
  assert.equal(pickChoice('sai', tf, 'truefalse').key, 'F');
  assert.equal(pickChoice('b', tf, 'truefalse'), null);
});

test('a long answer read in part counts; a wrong one does not', () => {
  const cs = abcd('Nước sôi ở một trăm độ C', 'Nước đóng băng ở không độ C', 'Nước bay hơi ở bốn mươi độ', 'Nước không có nhiệt độ');
  assert.equal(pickChoice('nước đóng băng ở không độ', cs).key, 'B');
  assert.equal(pickChoice('nước sôi ở một trăm độ c', cs).key, 'A');
});

test('only the last words count (the question read aloud first)', () => {
  const cs = abcd('Hà Nội', 'Huế', 'Đà Nẵng', 'Cần Thơ');
  assert.equal(pickChoice('thủ đô của việt nam là gì một hai ba bốn năm sáu bảy tám chín mười mười một hà nội', cs).key, 'A');
});
