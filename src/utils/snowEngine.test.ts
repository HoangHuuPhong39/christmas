import test from 'node:test';
import assert from 'node:assert/strict';
import { createSnowflakes, getSnowflakeCount, stepSnowflakes } from './snowEngine';

test('computes scaled flake counts by intensity and viewport width', () => {
  assert.equal(getSnowflakeCount('off', 1440), 0);
  const gentleDesktop = getSnowflakeCount('gentle', 1440);
  const heavyDesktop = getSnowflakeCount('heavy', 1440);
  const gentleMobile = getSnowflakeCount('gentle', 390);
  assert.ok(heavyDesktop > gentleDesktop);
  assert.ok(gentleDesktop > gentleMobile);
  assert.ok(gentleMobile > 25);
});

test('steps snowflakes downward and wraps smoothly at viewport edges', () => {
  const flakes = createSnowflakes(10, 800, 600, 42);
  const initialY = flakes[0].y;
  stepSnowflakes(flakes, 0.04, 1.0, 800, 600, 12);
  assert.ok(flakes[0].y > initialY || flakes[0].y < 5);

  // Force wrap check at bottom boundary
  flakes[0].y = 605;
  flakes[0].x = 815;
  stepSnowflakes(flakes, 0.03, 2.0, 800, 600, 0);
  assert.ok(flakes[0].y <= 0, 'Flake past bottom should wrap above top edge');
  assert.ok(flakes[0].x >= -12 && flakes[0].x <= 812);
});
