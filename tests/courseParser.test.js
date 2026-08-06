import test from 'node:test';
import assert from 'node:assert/strict';
import { getSessionOverlap, hasTimeConflict } from '../src/utils/courseParser.js';

const session = ({ days, startTime, endTime, startDate, endDate }) => ({
  days: {
    mon: days.includes('mon') ? 'Y' : '',
    tue: days.includes('tue') ? 'Y' : '',
    wed: days.includes('wed') ? 'Y' : '',
    thu: days.includes('thu') ? 'Y' : '',
    fri: days.includes('fri') ? 'Y' : '',
    sat: days.includes('sat') ? 'Y' : '',
    sun: days.includes('sun') ? 'Y' : ''
  },
  startTime,
  endTime,
  startDate,
  endDate
});

test('single meetings on the same weekday but different dates do not clash', () => {
  const grsc6102 = session({
    days: ['wed'], startTime: '13:00', endTime: '15:50',
    startDate: '2026-09-23', endDate: '2026-09-23'
  });
  const grsc6105 = session({
    days: ['wed'], startTime: '15:00', endTime: '17:50',
    startDate: '2026-10-14', endDate: '2026-10-14'
  });

  assert.equal(getSessionOverlap(grsc6102, grsc6105), null);
  assert.equal(hasTimeConflict(grsc6102, grsc6105), false);
});

test('single meetings on the same date clash on their overlapping minutes', () => {
  const a = session({
    days: ['fri'], startTime: '14:00', endTime: '16:50',
    startDate: '2026-12-04', endDate: '2026-12-04'
  });
  const b = session({
    days: ['fri'], startTime: '15:00', endTime: '17:50',
    startDate: '2026-12-04', endDate: '2026-12-04'
  });

  assert.deepEqual(getSessionOverlap(a, b), { day: 'fri', start: 900, end: 1010 });
});

test('weekly courses with overlapping date ranges still clash', () => {
  const a = session({
    days: ['wed'], startTime: '10:00', endTime: '12:50',
    startDate: '2026-09-02', endDate: '2026-11-25'
  });
  const b = session({
    days: ['wed'], startTime: '09:00', endTime: '10:50',
    startDate: '2026-09-02', endDate: '2026-11-27'
  });

  assert.deepEqual(getSessionOverlap(a, b), { day: 'wed', start: 600, end: 650 });
});

test('weekly courses in non-overlapping halves of a term do not clash', () => {
  const firstHalf = session({
    days: ['wed'], startTime: '10:00', endTime: '12:00',
    startDate: '2026-09-02', endDate: '2026-10-14'
  });
  const secondHalf = session({
    days: ['wed'], startTime: '10:00', endTime: '12:00',
    startDate: '2026-10-21', endDate: '2026-11-25'
  });

  assert.equal(getSessionOverlap(firstHalf, secondHalf), null);
});

test('reports the weekday that recurs inside the shared date window', () => {
  // Both meet Monday and Wednesday, but the ranges only share Wed 2 Sep 2026.
  const a = session({
    days: ['mon', 'wed'], startTime: '09:00', endTime: '11:00',
    startDate: '2026-09-02', endDate: '2026-09-02'
  });
  const b = session({
    days: ['mon', 'wed'], startTime: '10:00', endTime: '12:00',
    startDate: '2026-08-31', endDate: '2026-09-02'
  });

  assert.deepEqual(getSessionOverlap(a, b), { day: 'wed', start: 600, end: 660 });
});

test('date windows that exclude the shared weekday do not clash', () => {
  // Thu 3 Sep to Sat 5 Sep 2026 never contains a Wednesday.
  const a = session({
    days: ['wed'], startTime: '10:00', endTime: '12:00',
    startDate: '2026-09-03', endDate: '2026-09-05'
  });
  const b = session({
    days: ['wed'], startTime: '10:00', endTime: '12:00',
    startDate: '2026-09-03', endDate: '2026-09-05'
  });

  assert.equal(getSessionOverlap(a, b), null);
});

test('falls back to weekday and time when dates are missing', () => {
  const a = session({ days: ['mon'], startTime: '09:00', endTime: '10:00' });
  const b = session({ days: ['mon'], startTime: '09:30', endTime: '10:30' });

  assert.deepEqual(getSessionOverlap(a, b), { day: 'mon', start: 570, end: 600 });
});

test('accepts Date objects and DD/MM/YYYY strings for the same calendar day', () => {
  const asDate = session({
    days: ['wed'], startTime: '13:00', endTime: '15:50',
    startDate: new Date(Date.UTC(2026, 8, 23)), endDate: new Date(Date.UTC(2026, 8, 23))
  });
  const asString = session({
    days: ['wed'], startTime: '15:00', endTime: '17:50',
    startDate: '23/09/2026', endDate: '23/09/2026'
  });

  assert.deepEqual(getSessionOverlap(asDate, asString), { day: 'wed', start: 900, end: 950 });
});

test('back-to-back sessions on the same date do not clash', () => {
  const morning = session({
    days: ['wed'], startTime: '10:00', endTime: '12:50',
    startDate: '2026-11-04', endDate: '2026-11-04'
  });
  const afternoon = session({
    days: ['wed'], startTime: '15:00', endTime: '17:50',
    startDate: '2026-11-04', endDate: '2026-11-04'
  });

  assert.equal(getSessionOverlap(morning, afternoon), null);
});
