import test from 'node:test';
import assert from 'node:assert/strict';
import { excelSerialToDate, excelSerialToTime } from '../src/utils/excelUtils.js';

test('converts HKU timetable Excel serial dates to calendar dates', () => {
  const date = excelSerialToDate(46268);

  assert.ok(date instanceof Date);
  assert.equal(date.toISOString().slice(0, 10), '2026-09-03');
});

test('rejects invalid Excel serial dates', () => {
  assert.equal(excelSerialToDate('46268'), null);
  assert.equal(excelSerialToDate(Number.NaN), null);
});

test('converts HKU timetable Excel time fractions to HH:MM', () => {
  assert.equal(excelSerialToTime(0.625), '15:00');
  assert.equal(excelSerialToTime(0.7430555556), '17:50');
});
