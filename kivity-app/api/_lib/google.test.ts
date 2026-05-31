/**
 * Deterministic unit tests for the Google mapping + echo-suppression logic.
 * Compile + run (from kivity-app/):
 *   (cd /tmp && rm -rf gtest && mkdir gtest && cp <repo>/kivity-app/api/_lib/{ics,google,google.test}.ts gtest/)
 *   tsc .../gtest/*.ts --outDir /tmp/gout --module commonjs --target es2020 --skipLibCheck --esModuleInterop
 *   node /tmp/gout/google.test.js
 *
 * Note: only pure functions are exercised (no Supabase/network). Timed-event echo across a
 * real Google round-trip also depends on Google returning the same wall-clock time, which is
 * covered by the first-connect checklist in docs/GOOGLE_SYNC_SETUP.md.
 */

import assert from 'assert';
import {
  activitySignature,
  activityToGoogleEvent,
  googleEventToActivityFields,
  ActivityFields,
  GoogleEvent,
} from './google';

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`  ok - ${name}`);
}

const timed: ActivityFields = {
  title: 'Swimming',
  date: '2026-06-01',
  startTime: '16:00',
  endTime: '17:00',
  location: 'Aqua Centre',
  notes: 'bring goggles',
  recurrence: null,
};

check('signature ignores recurrence', () => {
  const a = { ...timed, recurrence: null };
  const b = { ...timed, recurrence: { pattern: 'weekly' as const, days: ['MO'] } };
  assert.strictEqual(activitySignature(a), activitySignature(b));
});

check('signature changes when a real field changes', () => {
  assert.notStrictEqual(activitySignature(timed), activitySignature({ ...timed, title: 'Diving' }));
});

check('activityToGoogleEvent: timed event body', () => {
  const ev = activityToGoogleEvent('act-1', timed, 'Pacific/Auckland');
  assert.strictEqual(ev.summary, 'Swimming');
  assert.strictEqual(ev.start?.dateTime, '2026-06-01T16:00:00');
  assert.strictEqual(ev.start?.timeZone, 'Pacific/Auckland');
  assert.strictEqual(ev.end?.dateTime, '2026-06-01T17:00:00');
  assert.strictEqual(ev.extendedProperties?.private?.kivityActivityId, 'act-1');
  assert.ok((ev.description || '').includes('Synced from Kivity'));
});

check('activityToGoogleEvent: missing endTime defaults to +1h', () => {
  const ev = activityToGoogleEvent('a', { ...timed, endTime: null }, 'UTC');
  assert.strictEqual(ev.end?.dateTime, '2026-06-01T17:00:00');
});

check('activityToGoogleEvent: all-day uses date + exclusive next-day end', () => {
  const ev = activityToGoogleEvent('a', { ...timed, startTime: null, endTime: null }, 'UTC');
  assert.strictEqual(ev.start?.date, '2026-06-01');
  assert.strictEqual(ev.end?.date, '2026-06-02');
  assert.strictEqual(ev.start?.dateTime, undefined);
});

check('googleEventToActivityFields: all-day parse, notes stripped to null', () => {
  const ev: GoogleEvent = {
    id: 'g1',
    summary: 'School trip',
    start: { date: '2026-06-01' },
    end: { date: '2026-06-02' },
    description: 'Synced from Kivity',
  };
  const f = googleEventToActivityFields(ev, 'UTC');
  assert.strictEqual(f.date, '2026-06-01');
  assert.strictEqual(f.startTime, null);
  assert.strictEqual(f.notes, null);
  assert.strictEqual(f.title, 'School trip');
});

check('googleEventToActivityFields: timed parse in UTC', () => {
  const ev: GoogleEvent = {
    id: 'g2',
    summary: 'Swimming',
    start: { dateTime: '2026-06-01T16:00:00Z', timeZone: 'UTC' },
    end: { dateTime: '2026-06-01T17:00:00Z', timeZone: 'UTC' },
    location: 'Aqua Centre',
    description: 'bring goggles\nSynced from Kivity',
  };
  const f = googleEventToActivityFields(ev, 'UTC');
  assert.strictEqual(f.date, '2026-06-01');
  assert.strictEqual(f.startTime, '16:00');
  assert.strictEqual(f.endTime, '17:00');
  assert.strictEqual(f.location, 'Aqua Centre');
  assert.strictEqual(f.notes, 'bring goggles');
});

check('echo suppression: all-day round-trip signature is stable', () => {
  const fields: ActivityFields = { ...timed, startTime: null, endTime: null };
  const ev = activityToGoogleEvent('a', fields, 'UTC');
  // Simulate Google returning the all-day event back.
  const back = googleEventToActivityFields({ ...ev, id: 'g' }, 'UTC');
  assert.strictEqual(activitySignature(fields), activitySignature(back));
});

check('echo suppression: timed UTC round-trip signature is stable', () => {
  const ev = activityToGoogleEvent('a', timed, 'UTC');
  // Google echoes the instant with an explicit offset; emulate with a Z time at the same wall clock in UTC.
  const echoed: GoogleEvent = {
    id: 'g',
    summary: ev.summary,
    location: ev.location,
    description: ev.description,
    start: { dateTime: '2026-06-01T16:00:00Z', timeZone: 'UTC' },
    end: { dateTime: '2026-06-01T17:00:00Z', timeZone: 'UTC' },
  };
  const back = googleEventToActivityFields(echoed, 'UTC');
  assert.strictEqual(activitySignature(timed), activitySignature(back));
});

console.log(`\n${passed} checks passed.`);
