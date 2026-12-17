import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createButterflies,
  evaluateParticlePosition3D,
  evaluateSantaFlight,
  evaluateTierEnvelope,
  generateTreeParticles,
  projectTreePoint,
} from './treeParticles';

test('generates detailed 3D tree roles including foliage, trunk, garland, ribbon, ornaments, star, gifts, and embers', () => {
  const particles = generateTreeParticles(42);
  assert.ok(particles.length >= 4500, `Expected ultra-dense tree >= 4500 particles, got ${particles.length}`);

  const roles = new Set(particles.map((p) => p.role));
  assert.equal(roles.has('foliage'), true);
  assert.equal(roles.has('trunk'), true);
  assert.equal(roles.has('garland'), true);
  assert.equal(roles.has('ribbon'), true);
  assert.equal(roles.has('ornament'), true);
  assert.equal(roles.has('star'), true);
  assert.equal(roles.has('gift'), true);
  assert.equal(roles.has('ember'), true);

  // Verify stepped overhanging pine tiers (end of tier 2 flares wider than recessed start of tier 3)
  const tier2Rim = evaluateTierEnvelope((2 + 0.96) / 6, 0);
  const tier3Neck = evaluateTierEnvelope((3 + 0.04) / 6, 0);
  assert.ok(
    tier2Rim.outerRadius > tier3Neck.outerRadius * 1.4,
    'Tier overhang should clearly extend wider than the tucked neck of the tier below',
  );

  const trunkParticles = particles.filter((p) => p.role === 'trunk');
  assert.ok(trunkParticles.length >= 120);
  assert.ok(
    trunkParticles.every((p) => p.targetY >= 0.3 && p.targetY <= 0.5),
    'Wooden trunk should sit cleanly at the base of the tree',
  );
});

test('converges 3D particles smoothly to target coordinates and rotates accurately around Y axis', () => {
  const particles = generateTreeParticles(42);
  const sample = particles[15];

  const atEnd = evaluateParticlePosition3D(sample, 1, 0);
  assert.ok(
    Math.hypot(
      atEnd.x - sample.targetX,
      atEnd.y - sample.targetY,
      atEnd.z - sample.targetZ,
    ) < 1e-6,
  );

  // Rotating point (1, 0, 0) by 90 degrees around Y moves it to Z axis
  const front = projectTreePoint(0, 0, 0.5, 0, 0);
  const back = projectTreePoint(0, 0, -0.5, 0, 0);
  assert.ok(front.scale > back.scale, 'Closer Z points should project larger');

  const rot90 = projectTreePoint(0.4, 0, 0, Math.PI / 2, 0);
  assert.ok(Math.abs(rot90.x) < 1e-5);
});

test('Santa flight loops from distant background pass to larger foreground pass', () => {
  const startPose = evaluateSantaFlight(0.05);
  const backPass = evaluateSantaFlight(0.25);
  const frontPass = evaluateSantaFlight(0.74);

  assert.equal(backPass.inFront, false, 'Early loop should fly behind the tree');
  assert.equal(frontPass.inFront, true, 'Return loop should soar in front of the tree');
  assert.ok(
    frontPass.scale > backPass.scale * 1.8,
    'Foreground sleigh pass should be substantially larger than distant pass',
  );
  assert.ok(startPose.alpha > 0 && startPose.alpha <= 1);
});

test('creates diverse colorful 3D butterflies across 5 distinct species orbiting the tree', () => {
  const butterflies = createButterflies();
  assert.equal(butterflies.length, 8);
  const speciesSet = new Set(butterflies.map((b) => b.species));
  assert.equal(speciesSet.size, 5, 'Should include all 5 distinct butterfly species');
  assert.ok(butterflies.every((b) => b.orbitRadius > 0.45));
});
