export type TreeParticleRole =
  | 'foliage'
  | 'trunk'
  | 'garland'
  | 'ribbon'
  | 'ornament'
  | 'star'
  | 'gift'
  | 'ember';

export interface TreeParticle {
  /** Scattered 3D starting position */
  startX: number;
  startY: number;
  startZ: number;
  /** Target 3D position in tree space (X/Z around 0, top Y=-0.52, trunk base Y=+0.48) */
  targetX: number;
  targetY: number;
  targetZ: number;
  delay: number;
  size: number;
  color: string;
  twinkleSpeed: number;
  twinklePhase: number;
  role: TreeParticleRole;
  swirlAngle: number;
  /** Optional upward float speed for glowing stardust embers */
  orbitSpeed?: number;
}

export type ButterflySpecies =
  | 'morpho'
  | 'monarch'
  | 'swallowtail'
  | 'luna'
  | 'sakura';

export interface Butterfly3D {
  species: ButterflySpecies;
  orbitRadius: number;
  baseY: number;
  angleOffset: number;
  orbitSpeed: number;
  bobAmplitude: number;
  bobSpeed: number;
  wingSpeed: number;
  scale: number;
  tint: string;
  secondaryTint: string;
  accentTint: string;
  edgeTint: string;
}

export interface ProjectedPoint {
  x: number;
  y: number;
  z: number;
  scale: number;
}

export interface SantaFlightPose {
  /** Normalized offset relative to canvas width (-0.6..+0.6) */
  nx: number;
  /** Normalized offset relative to canvas height (-0.42..+0.32) */
  ny: number;
  /** Apparent perspective scale (0.18 far away -> 1.12 close foreground pass) */
  scale: number;
  /** Heading angle in radians for sleigh banking */
  tilt: number;
  /** Direction reindeer face: 1 = flying right, -1 = flying left */
  facing: 1 | -1;
  /** True when sleigh passes in front of the tree, false when looping behind */
  inFront: boolean;
  /** Opacity fade in/out at start and end */
  alpha: number;
}

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const FOLIAGE_DEEP_PALETTE = [
  '#022c22',
  '#064e3b',
  '#065f46',
  '#14532d',
];

const FOLIAGE_MID_PALETTE = [
  '#15803d',
  '#16a34a',
  '#10b981',
  '#22c55e',
  '#34d399',
];

const FOLIAGE_FROST_PALETTE = [
  '#6ee7b7',
  '#a7f3d0',
  '#d1fae5',
  '#e0f2fe',
  '#ffffff',
];

const TRUNK_PALETTE = [
  '#451a03',
  '#5c3317',
  '#78350f',
  '#92400e',
  '#a16207',
];

const ORNAMENT_PALETTE = [
  '#ef4444',
  '#f43f5e',
  '#fbbf24',
  '#fde047',
  '#60a5fa',
  '#f472b6',
  '#ffffff',
  '#fb923c',
];

export interface GiftBox3DDef {
  fill: string;
  sideFill: string;
  topFill: string;
  ribbon: string;
  ribbonHighlight: string;
  angle: number;
  dist: number;
  w: number;
  h: number;
  rotY: number;
}

export const GIFT_BOXES_3D: GiftBox3DDef[] = [
  {
    fill: '#e11d48',
    sideFill: '#9f1239',
    topFill: '#fb7185',
    ribbon: '#facc15',
    ribbonHighlight: '#fef9c3',
    angle: -2.45,
    dist: 0.24,
    w: 0.112,
    h: 0.088,
    rotY: 0.35,
  },
  {
    fill: '#2563eb',
    sideFill: '#1e3a8a',
    topFill: '#60a5fa',
    ribbon: '#f8fafc',
    ribbonHighlight: '#ffffff',
    angle: -1.15,
    dist: 0.275,
    w: 0.122,
    h: 0.098,
    rotY: -0.28,
  },
  {
    fill: '#f59e0b',
    sideFill: '#b45309',
    topFill: '#fcd34d',
    ribbon: '#dc2626',
    ribbonHighlight: '#fca5a5',
    angle: 0.32,
    dist: 0.255,
    w: 0.114,
    h: 0.09,
    rotY: 0.42,
  },
  {
    fill: '#9333ea',
    sideFill: '#581c87',
    topFill: '#c084fc',
    ribbon: '#fde047',
    ribbonHighlight: '#fef9c3',
    angle: 1.56,
    dist: 0.275,
    w: 0.108,
    h: 0.084,
    rotY: -0.45,
  },
  {
    fill: '#059669',
    sideFill: '#065f46',
    topFill: '#34d399',
    ribbon: '#fb7185',
    ribbonHighlight: '#ffe4e6',
    angle: 2.58,
    dist: 0.238,
    w: 0.106,
    h: 0.082,
    rotY: 0.22,
  },
];

/**
 * Computes the sculpted 3D radius and droop of a point at normalized height `u` (0=top..1=bottom)
 * and azimuth `theta` across 6 unmistakably stepped, scalloped evergreen bough tiers.
 */
export function evaluateTierEnvelope(u: number, theta: number): {
  outerRadius: number;
  tierIndex: number;
  tierPhase: number;
  droop: number;
} {
  const tierCount = 6;
  const scaled = Math.min(tierCount - 0.0001, Math.max(0, u * tierCount));
  const tierIndex = Math.floor(scaled);
  const tierPhase = scaled - tierIndex; // 0 = recessed top under tier above, 1 = wide overhanging bough tip

  // Progressive conical envelope with strong stepped overhangs between tiers
  const tierBaseRadius = 0.095 + (tierIndex / (tierCount - 1)) * 0.365;
  const tierTopPinch = tierIndex === 0 ? 0.05 : 0.34;
  const tierFlare = tierTopPinch + (1.14 - tierTopPinch) * Math.pow(tierPhase, 0.84);

  // Expressive scalloped pine bough clusters around each tier's circumference
  const lobeCount = 7 + tierIndex * 2;
  const lobeOffset = tierIndex * 0.61;
  const scallop =
    1 + 0.135 * Math.sin(theta * lobeCount + lobeOffset) * Math.pow(tierPhase, 0.52);

  const outerRadius = tierBaseRadius * tierFlare * scallop;
  // Snow-laden spruce bough tips sweep gracefully downward at the edge of each tier
  const droop = Math.pow(tierPhase, 1.45) * (0.022 + tierIndex * 0.0038);

  return { outerRadius, tierIndex, tierPhase, droop };
}

/**
 * Generates an ultra-dense (~5,040 particles), finely sculpted 3D Christmas tree with
 * 6 unmistakably separated scalloped pine tiers, bright frosted snow rims, deep shadow recesses
 * under each overhang, a textured wooden trunk, dual cascading fairy-light garlands, luminous
 * ornaments, radiant apex star, rising embers, and 5 crisp surface-packed 3D gift boxes.
 */
export function generateTreeParticles(seed = 20261224): TreeParticle[] {
  const rand = createRng(seed);
  const particles: TreeParticle[] = [];
  const tierCount = 6;

  const scatter = () => {
    const theta = rand() * Math.PI * 2;
    const phi = (rand() - 0.5) * Math.PI;
    const dist = 0.75 + rand() * 1.1;
    return {
      startX: Math.cos(theta) * Math.cos(phi) * dist,
      startY: Math.sin(phi) * dist * 0.85,
      startZ: Math.sin(theta) * Math.cos(phi) * dist,
      swirlAngle: (rand() - 0.5) * Math.PI * 2.4,
    };
  };

  // 1a. Ultra-dense sculpted 3D tiered evergreen pine foliage (2,900 particles)
  const foliageCount = 2900;
  for (let i = 0; i < foliageCount; i += 1) {
    // Distribute densely across all 6 tiers proportional to each tier's surface area
    const u = Math.pow(rand(), 0.7);
    const theta = rand() * Math.PI * 2;
    const { outerRadius, tierPhase, droop } = evaluateTierEnvelope(u, theta);

    // Pack ~78% of pine needles onto the outer 3D shell so every tier looks lush and solid
    const radialShell =
      rand() < 0.78
        ? 0.7 + 0.3 * Math.pow(rand(), 0.45)
        : 0.25 + 0.48 * rand();
    const r = outerRadius * radialShell;
    const branchDroop = droop * radialShell;

    // Strong vertical color stratification across each tier makes all 6 layers pop clearly:
    // - Top recess tucked under the tier above (tierPhase < 0.34) -> deep pine shadows
    // - Outer flaring lower skirt (tierPhase > 0.78) -> frosted snow & bright mint tips
    // - Mid boughs -> rich luminous emerald pine needles
    let color: string;
    let size: number;
    if (tierPhase > 0.78 && radialShell > 0.76 && rand() < 0.72) {
      color = FOLIAGE_FROST_PALETTE[Math.floor(rand() * FOLIAGE_FROST_PALETTE.length)];
      size = 1.6 + rand() * 1.55;
    } else if (tierPhase < 0.34 || radialShell < 0.55) {
      color = FOLIAGE_DEEP_PALETTE[Math.floor(rand() * FOLIAGE_DEEP_PALETTE.length)];
      size = 1.65 + rand() * 1.6;
    } else {
      color = FOLIAGE_MID_PALETTE[Math.floor(rand() * FOLIAGE_MID_PALETTE.length)];
      size = 1.5 + rand() * 1.65;
    }

    const s = scatter();
    particles.push({
      ...s,
      targetX: Math.cos(theta) * r,
      targetY: -0.46 + u * 0.775 + branchDroop,
      targetZ: Math.sin(theta) * r,
      delay: rand() * 0.28,
      size,
      color,
      twinkleSpeed: 1.3 + rand() * 2.6,
      twinklePhase: rand() * Math.PI * 2,
      role: 'foliage',
    });
  }

  // 1b. Lush frosted snow-dusted & bright emerald rim bands tracing the scalloped edge of all 6 tiers (660 particles)
  for (let tierIdx = 0; tierIdx < tierCount; tierIdx += 1) {
    const rimDots = 65 + tierIdx * 18; // progressively denser skirts on wider lower tiers
    const baseU = (tierIdx + 0.91) / tierCount;
    for (let j = 0; j < rimDots; j += 1) {
      const theta = (j / rimDots) * Math.PI * 2 + (rand() - 0.5) * 0.05;
      const u = Math.min(0.996, baseU + (rand() - 0.5) * 0.032);
      const { outerRadius, droop } = evaluateTierEnvelope(u, theta);
      const r = outerRadius * (0.9 + rand() * 0.12);
      const roll = rand();
      const color =
        roll < 0.48
          ? '#ffffff'
          : roll < 0.78
            ? '#a7f3d0'
            : '#34d399';
      const s = scatter();

      particles.push({
        ...s,
        targetX: Math.cos(theta) * r,
        targetY: -0.46 + u * 0.775 + droop,
        targetZ: Math.sin(theta) * r,
        delay: 0.04 + (tierIdx / tierCount) * 0.22,
        size: roll < 0.48 ? 1.65 + rand() * 1.45 : 1.55 + rand() * 1.35,
        color,
        twinkleSpeed: 2.0 + rand() * 2.8,
        twinklePhase: rand() * Math.PI * 2,
        role: 'foliage',
      });
    }
  }

  // 1c. Sturdy, finely textured 3D Wooden Tree Trunk ("gốc cây thông") nested under the bottom boughs (180 particles)
  const trunkCount = 180;
  for (let i = 0; i < trunkCount; i += 1) {
    const v = rand(); // 0 top under boughs -> 1 flared root base in snow
    const radius = 0.048 + v * 0.025 + (v > 0.76 ? (v - 0.76) * 0.09 : 0);
    const radialFill = 0.65 + 0.35 * rand();
    const theta = rand() * Math.PI * 2;
    const isSnowRoot = v > 0.85 && rand() < 0.38;
    const s = scatter();

    particles.push({
      ...s,
      targetX: Math.cos(theta) * radius * radialFill,
      targetY: 0.32 + v * 0.155,
      targetZ: Math.sin(theta) * radius * radialFill,
      delay: 0.08 + rand() * 0.2,
      size: isSnowRoot ? 1.7 + rand() * 1.1 : 1.8 + rand() * 1.35,
      color: isSnowRoot
        ? '#e2e8f0'
        : TRUNK_PALETTE[Math.floor(rand() * TRUNK_PALETTE.length)],
      twinkleSpeed: 0.8 + rand() * 1.4,
      twinklePhase: rand() * Math.PI * 2,
      role: 'trunk',
    });
  }

  // 2. Dense cascading golden fairy-light garland draping gracefully over every tier (360 particles)
  const garlandCount = 360;
  for (let i = 0; i < garlandCount; i += 1) {
    const t = i / garlandCount;
    const turns = 6.0; // hugs all 6 tiers cleanly!
    const theta = t * Math.PI * 2 * turns;
    const { outerRadius, droop } = evaluateTierEnvelope(t, theta);
    const drapeSag = Math.sin(theta * 2) * 0.011;
    const r = outerRadius * 1.03;
    const s = scatter();

    particles.push({
      ...s,
      targetX: Math.cos(theta) * r,
      targetY: -0.45 + t * 0.77 + droop + drapeSag,
      targetZ: Math.sin(theta) * r,
      delay: 0.05 + t * 0.24,
      size: 1.75 + rand() * 1.35,
      color: rand() < 0.68 ? '#fef08a' : '#fffbeb',
      twinkleSpeed: 2.6 + rand() * 3.8,
      twinklePhase: rand() * Math.PI * 2,
      role: 'garland',
    });
  }

  // 3. Secondary counter-spiraling frosty-cyan & rose crystal ribbon hugging the sculpted tiers (190 particles)
  const ribbonCount = 190;
  for (let i = 0; i < ribbonCount; i += 1) {
    const t = i / ribbonCount;
    const turns = -4.5;
    const theta = t * Math.PI * 2 * turns + Math.PI;
    const { outerRadius, droop } = evaluateTierEnvelope(t, theta);
    const r = outerRadius * 1.04;
    const s = scatter();

    particles.push({
      ...s,
      targetX: Math.cos(theta) * r,
      targetY: -0.445 + t * 0.765 + droop,
      targetZ: Math.sin(theta) * r,
      delay: 0.08 + t * 0.24,
      size: 1.55 + rand() * 1.25,
      color: i % 2 === 0 ? '#bae6fd' : '#fbcfe8',
      twinkleSpeed: 2.4 + rand() * 3.4,
      twinklePhase: rand() * Math.PI * 2,
      role: 'ribbon',
    });
  }

  // 4. Luminous 3D ornaments hung along the outer scalloped bough tips of each tier (210 particles)
  const ornamentCount = 210;
  for (let i = 0; i < ornamentCount; i += 1) {
    const tierIdx = Math.floor(Math.pow(rand(), 0.7) * tierCount);
    const tierPhase = 0.54 + rand() * 0.44;
    const u = Math.min(0.992, (tierIdx + tierPhase) / tierCount);
    const theta = rand() * Math.PI * 2;
    const { outerRadius, droop } = evaluateTierEnvelope(u, theta);
    const r = outerRadius * (0.94 + rand() * 0.1);
    const s = scatter();

    particles.push({
      ...s,
      targetX: Math.cos(theta) * r,
      targetY: -0.45 + u * 0.775 + droop,
      targetZ: Math.sin(theta) * r,
      delay: 0.1 + rand() * 0.24,
      size: 2.3 + rand() * 1.75,
      color: ORNAMENT_PALETTE[Math.floor(rand() * ORNAMENT_PALETTE.length)],
      twinkleSpeed: 2.0 + rand() * 3.6,
      twinklePhase: rand() * Math.PI * 2,
      role: 'ornament',
    });
  }

  // 5. Radiant, high-detail 3D Golden Star at the apex (150 particles)
  const starCount = 150;
  const starCenterY = -0.525;
  for (let i = 0; i < starCount; i += 1) {
    const arm = Math.floor(rand() * 5);
    const armAngle = -Math.PI / 2 + (arm * Math.PI * 2) / 5;
    const nextAngle = armAngle + Math.PI / 5;
    const r = Math.pow(rand(), 0.58);
    const isOuter = rand() < 0.72;
    const angle = isOuter
      ? armAngle + (rand() - 0.5) * 0.16
      : nextAngle + (rand() - 0.5) * 0.24;
    const dist = isOuter ? r * 0.086 : r * 0.038;
    const depthThickness = (1 - r) * 0.026 * (rand() * 2 - 1);
    const s = scatter();

    particles.push({
      ...s,
      targetX: Math.cos(angle) * dist,
      targetY: starCenterY + Math.sin(angle) * dist,
      targetZ: depthThickness,
      delay: 0.15 + rand() * 0.18,
      size: 1.85 + rand() * 1.75,
      color: rand() < 0.6 ? '#fef9c3' : '#fde047',
      twinkleSpeed: 3.4 + rand() * 3.6,
      twinklePhase: rand() * Math.PI * 2,
      role: 'star',
    });
  }

  // 6. Delicate sparkling glitter accents aligned to the edges & bows of the 5 crisp 3D Gift Boxes (140 particles)
  for (const box of GIFT_BOXES_3D) {
    const bx = Math.cos(box.angle) * box.dist;
    const bz = Math.sin(box.angle) * box.dist;
    const halfW = box.w * 0.5;
    const halfH = box.h * 0.5;
    const cosB = Math.cos(box.rotY);
    const sinB = Math.sin(box.rotY);
    const boxParticles = 28;
    for (let i = 0; i < boxParticles; i += 1) {
      let lx = 0;
      let ly = 0;
      let lz = 0;
      let isBow = false;

      if (i >= boxParticles - 8) {
        isBow = true;
        const bowAngle = ((i - (boxParticles - 8)) / 8) * Math.PI * 2;
        lx = Math.cos(bowAngle) * box.w * 0.18;
        ly = -halfH - 0.01 - Math.abs(Math.sin(bowAngle)) * 0.01;
        lz = Math.sin(bowAngle) * box.w * 0.14;
      } else {
        // Place sparkles crisply along the 12 edges of the gift box
        const edge = i % 12;
        const t = (rand() - 0.5) * 2;
        if (edge < 4) {
          lx = (edge % 2 === 0 ? -1 : 1) * halfW;
          lz = (edge < 2 ? -1 : 1) * halfW;
          ly = t * halfH;
        } else if (edge < 8) {
          const e = edge - 4;
          ly = (e < 2 ? -1 : 1) * halfH;
          lz = (e % 2 === 0 ? -1 : 1) * halfW;
          lx = t * halfW;
        } else {
          const e = edge - 8;
          ly = (e < 2 ? -1 : 1) * halfH;
          lx = (e % 2 === 0 ? -1 : 1) * halfW;
          lz = t * halfW;
        }
      }

      const rx = lx * cosB - lz * sinB;
      const rz = lx * sinB + lz * cosB;
      const s = scatter();

      particles.push({
        ...s,
        targetX: bx + rx,
        targetY: 0.435 + ly,
        targetZ: bz + rz,
        delay: 0.14 + rand() * 0.22,
        size: isBow ? 1.45 + rand() * 0.95 : 1.15 + rand() * 0.8,
        color: isBow || rand() < 0.55 ? box.ribbonHighlight : box.topFill,
        twinkleSpeed: 2.2 + rand() * 2.8,
        twinklePhase: rand() * Math.PI * 2,
        role: 'gift',
      });
    }
  }

  // 7. Rising golden fairy stardust embers orbiting the tree silhouette (70 particles)
  for (let i = 0; i < 70; i += 1) {
    const u = rand();
    const r = 0.24 + u * 0.39;
    const theta = rand() * Math.PI * 2;
    const s = scatter();

    particles.push({
      ...s,
      targetX: Math.cos(theta) * r,
      targetY: -0.38 + u * 0.78,
      targetZ: Math.sin(theta) * r,
      delay: 0.2 + rand() * 0.2,
      size: 1.45 + rand() * 1.4,
      color: rand() < 0.6 ? '#fde68a' : '#e0f2fe',
      twinkleSpeed: 3.0 + rand() * 3.0,
      twinklePhase: rand() * Math.PI * 2,
      role: 'ember',
      orbitSpeed: 0.25 + rand() * 0.45,
    });
  }

  return particles;
}

export function createButterflies(): Butterfly3D[] {
  return [
    {
      // 1. Electric Blue Morpho
      species: 'morpho',
      orbitRadius: 0.62,
      baseY: -0.14,
      angleOffset: 0.25,
      orbitSpeed: 0.42,
      bobAmplitude: 0.055,
      bobSpeed: 1.35,
      wingSpeed: 9.2,
      scale: 1.12,
      tint: '#38bdf8',
      secondaryTint: '#2563eb',
      accentTint: '#e0f2fe',
      edgeTint: '#0f172a',
    },
    {
      // 2. Sunset Golden Monarch
      species: 'monarch',
      orbitRadius: 0.56,
      baseY: -0.32,
      angleOffset: 1.15,
      orbitSpeed: -0.38,
      bobAmplitude: 0.05,
      bobSpeed: 1.45,
      wingSpeed: 8.6,
      scale: 1.06,
      tint: '#fb923c',
      secondaryTint: '#facc15',
      accentTint: '#ffffff',
      edgeTint: '#18181b',
    },
    {
      // 3. Royal Gold & Teal Swallowtail (with long curved wing tails)
      species: 'swallowtail',
      orbitRadius: 0.68,
      baseY: -0.02,
      angleOffset: 2.05,
      orbitSpeed: 0.36,
      bobAmplitude: 0.06,
      bobSpeed: 1.2,
      wingSpeed: 8.2,
      scale: 1.16,
      tint: '#fde047',
      secondaryTint: '#14b8a6',
      accentTint: '#f43f5e',
      edgeTint: '#1e1b4b',
    },
    {
      // 4. Emerald Moon Luna Moth (glowing aqua-mint wings & lunar crescent tails)
      species: 'luna',
      orbitRadius: 0.54,
      baseY: 0.12,
      angleOffset: 2.95,
      orbitSpeed: -0.44,
      bobAmplitude: 0.055,
      bobSpeed: 1.25,
      wingSpeed: 7.8,
      scale: 1.1,
      tint: '#34d399',
      secondaryTint: '#67e8f9',
      accentTint: '#fef08a',
      edgeTint: '#064e3b',
    },
    {
      // 5. Sakura Rose Fairy Butterfly
      species: 'sakura',
      orbitRadius: 0.64,
      baseY: -0.26,
      angleOffset: 3.75,
      orbitSpeed: 0.48,
      bobAmplitude: 0.05,
      bobSpeed: 1.55,
      wingSpeed: 10.0,
      scale: 0.98,
      tint: '#fb7185',
      secondaryTint: '#fbcfe8',
      accentTint: '#fef08a',
      edgeTint: '#881337',
    },
    {
      // 6. Amethyst Orchid Morpho
      species: 'morpho',
      orbitRadius: 0.58,
      baseY: 0.04,
      angleOffset: 4.55,
      orbitSpeed: 0.4,
      bobAmplitude: 0.052,
      bobSpeed: 1.3,
      wingSpeed: 9.5,
      scale: 1.04,
      tint: '#c084fc',
      secondaryTint: '#ec4899',
      accentTint: '#fae8ff',
      edgeTint: '#2e1065',
    },
    {
      // 7. Crimson & Amber Swallowtail
      species: 'swallowtail',
      orbitRadius: 0.66,
      baseY: -0.38,
      angleOffset: 5.35,
      orbitSpeed: -0.34,
      bobAmplitude: 0.058,
      bobSpeed: 1.18,
      wingSpeed: 8.4,
      scale: 1.08,
      tint: '#f43f5e',
      secondaryTint: '#fb923c',
      accentTint: '#fde047',
      edgeTint: '#4c0519',
    },
    {
      // 8. Starlight Glacier Luna Moth
      species: 'luna',
      orbitRadius: 0.52,
      baseY: -0.18,
      angleOffset: 6.05,
      orbitSpeed: 0.52,
      bobAmplitude: 0.048,
      bobSpeed: 1.6,
      wingSpeed: 9.0,
      scale: 0.94,
      tint: '#bae6fd',
      secondaryTint: '#a78bfa',
      accentTint: '#ffffff',
      edgeTint: '#1e3a8a',
    },
  ];
}

/**
 * Evaluates a particle's 3D local position during assembly (`progress` in [0, 1]).
 */
export function evaluateParticlePosition3D(
  p: TreeParticle,
  progress: number,
  elapsedSeconds = 0,
): { x: number; y: number; z: number } {
  const localT = Math.max(
    0,
    Math.min(1, (progress - p.delay) / Math.max(0.15, 1 - p.delay)),
  );
  const eased = 1 - Math.pow(1 - localT, 3);

  const swirlStrength = (1 - eased) * (1 - eased) * 0.26;
  const swirlX = Math.cos(p.swirlAngle + eased * 4.5) * swirlStrength;
  const swirlZ = Math.sin(p.swirlAngle + eased * 4.5) * swirlStrength;

  let tx = p.targetX;
  let ty = p.targetY;
  let tz = p.targetZ;

  // Gently drift rising stardust embers around the tree once assembled
  if (p.role === 'ember' && eased > 0.95 && p.orbitSpeed) {
    const angle = elapsedSeconds * p.orbitSpeed;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const rx = tx * cosA - tz * sinA;
    const rz = tx * sinA + tz * cosA;
    tx = rx;
    tz = rz;
    ty = p.targetY - ((elapsedSeconds * 0.08 + p.twinklePhase) % 0.22) + 0.1;
  }

  return {
    x: p.startX + (tx - p.startX) * eased + swirlX,
    y: p.startY + (ty - p.startY) * eased,
    z: p.startZ + (tz - p.startZ) * eased + swirlZ,
  };
}

/**
 * Rotates a 3D point by yaw (Y-axis) and subtle pitch (X-axis), then projects with perspective.
 */
export function projectTreePoint(
  x: number,
  y: number,
  z: number,
  yaw: number,
  pitch = 0.08,
): ProjectedPoint {
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const rx = x * cosY - z * sinY;
  const rz1 = x * sinY + z * cosY;

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const ry = y * cosP - rz1 * sinP;
  const rz = y * sinP + rz1 * cosP;

  const cameraDist = 2.65;
  const scale = cameraDist / Math.max(0.65, cameraDist - rz);

  return {
    x: rx * scale,
    y: ry * scale,
    z: rz,
    scale,
  };
}

/**
 * Computes Santa & Reindeer Sleigh cinematic 3D fly-in loop (`progress` in [0, 1]):
 * - 0.00 -> 0.42: Appears far in upper-left sky, swoops gracefully right BEHIND the tree
 * - 0.42 -> 0.56: Banks around the right side of the starry sky
 * - 0.56 -> 1.00: Soars majestically from right to left IN FRONT of the tree (close & bright), then climbs away!
 */
export function evaluateSantaFlight(progress: number): SantaFlightPose {
  const t = Math.max(0, Math.min(1, progress));

  // Smooth orbital angle sweeping from back-left -> back-right -> front-right -> front-left
  // Back pass (t=0..0.46): angle -0.92*PI -> -0.05*PI (sin < 0 => behind tree, far away)
  // Front pass (t=0.46..1.0): angle -0.05*PI -> +1.05*PI (sin > 0 => in front of tree, close & grand!)
  const theta = -0.94 * Math.PI + t * 2.02 * Math.PI;
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  // Perspective depth: sinT = -1 (far away), sinT = +1 (close foreground)
  const depthNorm = (sinT + 1) * 0.5; // 0 (far) -> 1 (near)

  // Horizontal sweep grows wider on the close foreground pass
  const nx = cosT * (0.42 + depthNorm * 0.14);
  // Arcs high in the distant starry sky, dips majestically near mid-tree on foreground pass, then ascends at exit
  const exitLift = t > 0.82 ? Math.pow((t - 0.82) / 0.18, 1.6) * 0.24 : 0;
  const entryLift = t < 0.18 ? Math.pow((0.18 - t) / 0.18, 1.5) * 0.14 : 0;
  const ny = -0.24 + depthNorm * 0.22 - exitLift - entryLift;

  // Perspective scale: tiny from afar (0.26) -> grand hero foreground pass (1.24)
  const scale = 0.26 + Math.pow(depthNorm, 1.2) * 0.98;

  // Velocity derivative for facing direction and banking tilt
  const vx = -Math.sin(theta);
  const facing: 1 | -1 = vx >= 0 ? 1 : -1;
  const tilt =
    facing === 1
      ? Math.max(-0.24, Math.min(0.24, (cosT * 0.18) - exitLift * 0.8))
      : Math.max(-0.24, Math.min(0.24, (-cosT * 0.18) - exitLift * 0.8));

  const fadeIn = Math.min(1, t / 0.08);
  const fadeOut = t > 0.9 ? Math.max(0, (1 - t) / 0.1) : 1;

  return {
    nx,
    ny,
    scale,
    tilt,
    facing,
    inFront: sinT >= 0,
    alpha: Math.min(fadeIn, fadeOut),
  };
}
