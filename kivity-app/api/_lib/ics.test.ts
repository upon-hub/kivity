/**
 * Framework-free unit test for the iCalendar builder.
 *
 * Run (from kivity-app/):
 *   npx tsc api/_lib/ics.ts api/_lib/ics.test.ts --outDir /tmp/ics-test \
 *     --module commonjs --target es2020 --skipLibCheck --esModuleInterop
 *   node /tmp/ics-test/api/_lib/ics.test.js
 *
 * Exits non-zero on any failed assertion.
 */

import assert from 'assert';
import { buildICS, buildRRule, escapeText, foldLine, IcsEvent } from './ics';

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  ok - ${name}`);
}

// --- escapeText -----------------------------------------------------------
check('escapeText escapes commas, semicolons, backslashes, newlines', () => {
  assert.strictEqual(escapeText('a, b; c\\d\ne'), 'a\\, b\\; c\\\\d\\ne');
});

// --- buildRRule -----------------------------------------------------------
check('buildRRule weekly with days and interval', () => {
  assert.strictEqual(
    buildRRule({ pattern: 'weekly', days: ['MO', 'we', 'FR'], interval: 2 }),
    'FREQ=WEEKLY;BYDAY=MO,WE,FR;INTERVAL=2'
  );
});

check('buildRRule daily with UNTIL from endDate', () => {
  assert.strictEqual(
    buildRRule({ pattern: 'daily', endDate: '2026-12-31' }),
    'FREQ=DAILY;UNTIL=20261231T235959Z'
  );
});

check('buildRRule returns null for missing/invalid recurrence', () => {
  assert.strictEqual(buildRRule(null), null);
  assert.strictEqual(buildRRule(undefined), null);
});

// --- buildICS: timed event with alarm ------------------------------------
const timed: IcsEvent = {
  uid: 'act-1',
  title: 'Swimming',
  dateISO: '2026-06-01',
  startTime: '16:00',
  endTime: '17:00',
  location: 'Aqua Centre',
  childName: 'Emma',
  alarmMinutesBefore: 30,
};

check('buildICS wraps a valid VCALENDAR', () => {
  const ics = buildICS([timed]);
  assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'), 'starts with VCALENDAR');
  assert.ok(ics.trimEnd().endsWith('END:VCALENDAR'), 'ends with VCALENDAR');
  assert.ok(ics.includes('VERSION:2.0'));
  assert.ok(ics.includes('\r\n'), 'uses CRLF line endings');
});

check('buildICS timed event has DTSTART/DTEND, summary, location, alarm', () => {
  const ics = buildICS([timed]);
  assert.ok(ics.includes('UID:act-1@kivity.app'));
  assert.ok(ics.includes('DTSTART:20260601T160000'));
  assert.ok(ics.includes('DTEND:20260601T170000'));
  assert.ok(ics.includes('SUMMARY:Swimming · Emma'));
  assert.ok(ics.includes('LOCATION:Aqua Centre'));
  assert.ok(ics.includes('BEGIN:VALARM'));
  assert.ok(ics.includes('TRIGGER:-PT30M'));
});

// --- buildICS: all-day event ---------------------------------------------
check('buildICS all-day event uses VALUE=DATE and exclusive DTEND', () => {
  const allDay: IcsEvent = { uid: 'act-2', title: 'School trip', dateISO: '2026-06-01' };
  const ics = buildICS([allDay]);
  assert.ok(ics.includes('DTSTART;VALUE=DATE:20260601'));
  assert.ok(ics.includes('DTEND;VALUE=DATE:20260602'));
  assert.ok(!ics.includes('BEGIN:VALARM'), 'all-day event without start time has no alarm');
});

// --- buildICS: recurrence + cancelled ------------------------------------
check('buildICS emits RRULE and STATUS:CANCELLED', () => {
  const rec: IcsEvent = {
    uid: 'act-3',
    title: 'Piano',
    dateISO: '2026-06-02',
    startTime: '15:00',
    cancelled: true,
    recurrence: { pattern: 'weekly', days: ['TU'] },
    alarmMinutesBefore: 30,
  };
  const ics = buildICS([rec]);
  assert.ok(ics.includes('RRULE:FREQ=WEEKLY;BYDAY=TU'));
  assert.ok(ics.includes('STATUS:CANCELLED'));
  assert.ok(!ics.includes('BEGIN:VALARM'), 'cancelled event suppresses alarm');
  // endTime omitted -> default +1h
  assert.ok(ics.includes('DTEND:20260602T160000'));
});

// --- foldLine -------------------------------------------------------------
check('foldLine folds lines longer than 75 octets', () => {
  const long = 'X'.repeat(200);
  const folded = foldLine(long);
  assert.ok(folded.includes('\r\n '), 'continuation lines start with a space');
  for (const seg of folded.split('\r\n')) assert.ok(seg.length <= 75);
});

console.log(`\n${passed} checks passed.`);
