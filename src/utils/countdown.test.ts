import test from 'node:test';
import assert from 'node:assert/strict';
import { getChristmasCountdown, padCountdownUnit } from './countdown';

test('calculates remaining days, hours, minutes, seconds before Christmas', () => {
  const now = new Date(2026, 11, 17, 12, 30, 15);
  const snap = getChristmasCountdown(now);
  assert.equal(snap.targetYear, 2026);
  assert.equal(snap.isChristmasDay, false);
  assert.equal(snap.isChristmasEve, false);
  assert.equal(snap.days, 7);
  assert.equal(snap.hours, 11);
  assert.equal(snap.minutes, 29);
  assert.equal(snap.seconds, 45);
  assert.ok(snap.seasonProgressPercent >= 68 && snap.seasonProgressPercent <= 70);
});

test('detects Christmas Eve accurately', () => {
  const eve = new Date(2026, 11, 24, 20, 0, 0);
  const snap = getChristmasCountdown(eve);
  assert.equal(snap.isChristmasEve, true);
  assert.equal(snap.isChristmasDay, false);
  assert.equal(snap.days, 0);
  assert.equal(snap.hours, 4);
});

test('detects Christmas Day and zeroes out countdown', () => {
  const xmas = new Date(2026, 11, 25, 10, 15, 0);
  const snap = getChristmasCountdown(xmas);
  assert.equal(snap.isChristmasDay, true);
  assert.equal(snap.days, 0);
  assert.equal(snap.hours, 0);
  assert.equal(snap.minutes, 0);
  assert.equal(snap.seconds, 0);
  assert.equal(snap.seasonProgressPercent, 100);
});

test('rolls over to next year after December 25', () => {
  const boxingDay = new Date(2026, 11, 26, 0, 0, 0);
  const snap = getChristmasCountdown(boxingDay);
  assert.equal(snap.targetYear, 2027);
  assert.equal(snap.isChristmasDay, false);
  assert.equal(snap.days, 364);
  assert.equal(snap.seasonProgressPercent, 0);
});

test('pads single-digit units with leading zero', () => {
  assert.equal(padCountdownUnit(4), '04');
  assert.equal(padCountdownUnit(23), '23');
  assert.equal(padCountdownUnit(120), '120');
});
