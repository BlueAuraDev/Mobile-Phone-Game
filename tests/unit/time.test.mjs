/**
 * time.js — session clock with an injected fake clock.
 * Uses local-time Date constructors so the tests are time-zone independent.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeSessionClock, dayKey } from '../../src/platform/time.js';

const MIN = 60_000;

/** Fake clock: `at(ms)` / `advance(ms)` control what now() returns. */
function fakeClock(start) {
  let t = start;
  const now = () => t;
  now.advance = (ms) => (t += ms);
  now.set = (ms) => (t = ms);
  return now;
}

const DAY1 = new Date(2026, 0, 15, 10, 0, 0).getTime(); // 15 Jan 2026 10:00 local
const KEY1 = '2026-01-15';
const KEY2 = '2026-01-16';

/** Build a clock with no document binding (pure). */
const make = (now) => makeSessionClock(now, { doc: null });

test('dayKey formats the local calendar day', () => {
  assert.equal(dayKey(DAY1), KEY1);
  assert.equal(dayKey(new Date(2026, 11, 3, 23, 59).getTime()), '2026-12-03');
});

test('accumulates played ms into profile.playedMsByDay on tick', () => {
  const now = fakeClock(DAY1);
  const clock = make(now);
  const profile = {};
  clock.start();
  now.advance(90_000);
  assert.equal(clock.tick(profile), 90_000);
  assert.deepEqual(profile.playedMsByDay, { [KEY1]: 90_000 });
  // Further ticks add only new time.
  now.advance(30_000);
  assert.equal(clock.tick(profile), 30_000);
  assert.equal(profile.playedMsByDay[KEY1], 120_000);
  // Tick with no elapsed time is a no-op.
  assert.equal(clock.tick(profile), 0);
});

test('stop() pauses: time while stopped is not counted', () => {
  const now = fakeClock(DAY1);
  const clock = make(now);
  const profile = { playedMsByDay: {} };
  clock.start();
  now.advance(2 * MIN);
  clock.stop();
  now.advance(60 * MIN); // away for an hour
  clock.start();
  now.advance(1 * MIN);
  clock.tick(profile);
  assert.equal(profile.playedMsByDay[KEY1], 3 * MIN);
});

test('start/stop are idempotent', () => {
  const now = fakeClock(DAY1);
  const clock = make(now);
  const profile = {};
  clock.start();
  now.advance(MIN);
  clock.start(); // must not reset the mark
  now.advance(MIN);
  clock.stop();
  clock.stop();
  assert.equal(clock.running, false);
  clock.tick(profile);
  assert.equal(profile.playedMsByDay[KEY1], 2 * MIN);
});

test('tick without start counts nothing', () => {
  const now = fakeClock(DAY1);
  const clock = make(now);
  const profile = {};
  now.advance(10 * MIN);
  assert.equal(clock.tick(profile), 0);
  assert.deepEqual(profile.playedMsByDay, {});
  assert.equal(clock.minutesToday(profile), 0);
});

test('minutesToday rounds down and includes unflushed running time', () => {
  const now = fakeClock(DAY1);
  const clock = make(now);
  const profile = { playedMsByDay: { [KEY1]: 2 * MIN + 59_000 } };
  assert.equal(clock.minutesToday(profile), 2);
  clock.start();
  now.advance(1_000); // 2:59 + 0:01 = 3:00
  assert.equal(clock.minutesToday(profile), 3, 'unflushed time counts');
  assert.equal(profile.playedMsByDay[KEY1], 2 * MIN + 59_000, 'minutesToday does not mutate');
  now.advance(59_999);
  assert.equal(clock.minutesToday(profile), 3, 'still rounds down');
  now.advance(1);
  assert.equal(clock.minutesToday(profile), 4);
});

test('minutesToday only counts today, not previous days', () => {
  const now = fakeClock(DAY1);
  const clock = make(now);
  const profile = { playedMsByDay: { '2026-01-14': 45 * MIN, [KEY1]: 5 * MIN } };
  assert.equal(clock.minutesToday(profile), 5);
});

test('a span crossing local midnight is split between the two days', () => {
  const beforeMidnight = new Date(2026, 0, 15, 23, 58, 0).getTime();
  const now = fakeClock(beforeMidnight);
  const clock = make(now);
  const profile = {};
  clock.start();
  now.advance(5 * MIN); // 23:58 → 00:03 next day
  clock.tick(profile);
  assert.equal(profile.playedMsByDay[KEY1], 2 * MIN);
  assert.equal(profile.playedMsByDay[KEY2], 3 * MIN);
  assert.equal(clock.minutesToday(profile), 3);
});

test('stop() then tick() later still credits the stopped span to the right day', () => {
  const now = fakeClock(DAY1);
  const clock = make(now);
  const profile = {};
  clock.start();
  now.advance(4 * MIN);
  clock.stop();
  now.advance(24 * 60 * MIN); // tick happens tomorrow
  clock.tick(profile);
  assert.equal(profile.playedMsByDay[KEY1], 4 * MIN);
  assert.equal(profile.playedMsByDay[KEY2], undefined);
});

test('tick creates playedMsByDay when the profile lacks it and preserves other fields', () => {
  const now = fakeClock(DAY1);
  const clock = make(now);
  const profile = { lifetimeSeeds: 12, playedMsByDay: null };
  clock.start();
  now.advance(MIN);
  clock.tick(profile);
  assert.equal(profile.lifetimeSeeds, 12);
  assert.deepEqual(profile.playedMsByDay, { [KEY1]: MIN });
});

test('tick/minutesToday tolerate a missing profile', () => {
  const clock = make(fakeClock(DAY1));
  clock.start();
  assert.equal(clock.tick(null), 0);
  assert.equal(clock.minutesToday(undefined), 0);
});

test('a backwards clock never credits negative time', () => {
  const now = fakeClock(DAY1);
  const clock = make(now);
  const profile = {};
  clock.start();
  now.advance(-5 * MIN);
  assert.equal(clock.tick(profile), 0);
  now.advance(6 * MIN); // net +1 min from the original mark
  assert.ok(clock.tick(profile) >= 0);
});

test('visibility: hidden pauses a running clock, visible resumes it', () => {
  const now = fakeClock(DAY1);
  const clock = make(now);
  const profile = {};
  clock.start();
  now.advance(MIN);
  clock.onVisibilityChange(true); // hidden
  assert.equal(clock.running, false);
  now.advance(10 * MIN);
  clock.onVisibilityChange(false); // visible again → resumes
  assert.equal(clock.running, true);
  now.advance(MIN);
  clock.tick(profile);
  assert.equal(profile.playedMsByDay[KEY1], 2 * MIN);
});

test('visibility: becoming visible does not start a clock that was stopped explicitly', () => {
  const now = fakeClock(DAY1);
  const clock = make(now);
  clock.onVisibilityChange(true);
  clock.onVisibilityChange(false);
  assert.equal(clock.running, false);
});

test('binds to a document-like object when one is provided', () => {
  const listeners = {};
  const doc = {
    visibilityState: 'visible',
    addEventListener: (type, fn) => (listeners[type] = fn),
  };
  const now = fakeClock(DAY1);
  const clock = makeSessionClock(now, { doc });
  const profile = {};
  clock.start();
  now.advance(MIN);
  doc.visibilityState = 'hidden';
  listeners.visibilitychange();
  assert.equal(clock.running, false);
  now.advance(MIN);
  doc.visibilityState = 'visible';
  listeners.visibilitychange();
  assert.equal(clock.running, true);
  clock.tick(profile);
  assert.equal(profile.playedMsByDay[KEY1], MIN);
});

test('todayKey follows the injected clock', () => {
  const now = fakeClock(DAY1);
  const clock = make(now);
  assert.equal(clock.todayKey(), KEY1);
  now.advance(24 * 60 * MIN);
  assert.equal(clock.todayKey(), KEY2);
});
