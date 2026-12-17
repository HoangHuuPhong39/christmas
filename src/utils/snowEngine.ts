import type { SnowIntensity } from '../types/christmas';

export interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftAmplitude: number;
  driftFrequency: number;
  phase: number;
  opacity: number;
  depth: number; // 0.35 (far) to 1.0 (near)
}

export function getSnowflakeCount(
  intensity: SnowIntensity,
  viewportWidth: number,
): number {
  if (intensity === 'off') return 0;
  const widthFactor = Math.max(0.55, Math.min(1.25, viewportWidth / 1280));
  const base = intensity === 'heavy' ? 145 : 70;
  return Math.round(base * widthFactor);
}

/** Deterministic pseudo-random helper for reproducible tests & smooth visual distribution */
function createSeededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createSnowflakes(
  count: number,
  width: number,
  height: number,
  seed = 20261225,
): Snowflake[] {
  const rand = createSeededRandom(seed);
  const flakes: Snowflake[] = [];
  for (let i = 0; i < count; i += 1) {
    const depth = 0.35 + rand() * 0.65;
    flakes.push({
      x: rand() * width,
      y: rand() * height,
      radius: 0.9 + depth * 2.4,
      speedY: 16 + depth * 42,
      driftAmplitude: 8 + depth * 18,
      driftFrequency: 0.35 + rand() * 0.55,
      phase: rand() * Math.PI * 2,
      opacity: 0.22 + depth * 0.58,
      depth,
    });
  }
  return flakes;
}

export function stepSnowflakes(
  flakes: Snowflake[],
  dtSeconds: number,
  elapsedSeconds: number,
  width: number,
  height: number,
  windOffsetPxPerSec = 0,
): void {
  const clampedDt = Math.min(dtSeconds, 0.05);
  for (let i = 0; i < flakes.length; i += 1) {
    const f = flakes[i];
    const sway =
      Math.sin(elapsedSeconds * f.driftFrequency + f.phase) * f.driftAmplitude;
    f.y += f.speedY * clampedDt;
    f.x += (sway + windOffsetPxPerSec * f.depth) * clampedDt;

    if (f.y > height + f.radius * 2) {
      f.y = -f.radius * 2;
      f.x = ((f.x % width) + width) % width;
    }
    if (f.x > width + 12) {
      f.x = -10;
    } else if (f.x < -12) {
      f.x = width + 10;
    }
  }
}
