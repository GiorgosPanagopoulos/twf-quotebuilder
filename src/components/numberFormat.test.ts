import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLocaleNumber, rawNumber } from './numberFormat.ts';

const cases: [string, number][] = [
  ['5.30', 5.3],
  ['5,30', 5.3],
  ['1.500', 1500],
  ['1500', 1500],
  ['1.500,50', 1500.5],
  ['0.5', 0.5],
];

for (const [input, expected] of cases) {
  test(`parseLocaleNumber("${input}") → ${expected}`, () => {
    assert.equal(parseLocaleNumber(input), expected);
  });
}

test('dot before 1 or 2 trailing digits is decimal', () => {
  assert.equal(parseLocaleNumber('5.3'), 5.3);
  assert.equal(parseLocaleNumber('12.50'), 12.5);
});

test('dot before exactly 3 digits groups thousands', () => {
  assert.equal(parseLocaleNumber('12.345.678'), 12345678);
});

test('comma is always decimal in typed values', () => {
  assert.equal(parseLocaleNumber('5,3'), 5.3);
  assert.equal(parseLocaleNumber('1,500'), 1.5);
});

test('mixed separators: the last one is decimal', () => {
  assert.equal(parseLocaleNumber('1,500.50'), 1500.5);
  assert.equal(parseLocaleNumber('12.345.678,9'), 12345678.9);
});

test('ignores spaces and the € sign', () => {
  assert.equal(parseLocaleNumber(' 1.500,50 € '), 1500.5);
});

test('rejects text and malformed numbers', () => {
  for (const bad of ['', 'abc', '1,2,3', '1.50.0', '1.500,5,0', '12,34.5', '5.', ',5']) {
    assert.equal(parseLocaleNumber(bad), null, bad);
  }
});

test('rawNumber passes typed values to the PDF as plain numbers', () => {
  assert.equal(rawNumber('1.500', '200'), '1500');
  assert.equal(rawNumber('5,30', '5.30'), '5.3');
  assert.equal(rawNumber(undefined, '5.30'), '5.3');
  assert.equal(rawNumber('κατόπιν συνεννόησης', ''), 'κατόπιν συνεννόησης');
});
