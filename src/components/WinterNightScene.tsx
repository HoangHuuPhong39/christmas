import { useEffect, useRef } from 'react';
import type {
  ExperienceStage,
  SnowIntensity,
  TreePhotoItem,
} from '../types/christmas';
import {
  createSnowflakes,
  getSnowflakeCount,
  stepSnowflakes,
  type Snowflake,
} from '../utils/snowEngine';
import {
  GIFT_BOXES_3D,
  createButterflies,
  evaluateParticlePosition3D,
  evaluateSantaFlight,
  generateTreeParticles,
  projectTreePoint,
  type Butterfly3D,
  type GiftBox3DDef,
} from '../utils/treeParticles';

interface WinterNightSceneProps {
  stage: ExperienceStage;
  snowIntensity: SnowIntensity;
  autoSpinSpeed?: number;
  assemblyKey: number;
  santaFlightKey: number;
  photos?: TreePhotoItem[];
  onTreeTap: () => void;
  onPhotoTap?: (photo: TreePhotoItem) => void;
  onSantaFlightComplete: () => void;
}

interface CrystalFlake {
  x: number;
  y: number;
  vy: number;
  size: number;
  rotation: number;
  rotSpeed: number;
  swayPhase: number;
  swayAmp: number;
  alpha: number;
  tint: string;
}

interface PhotoHitRect {
  photo: TreePhotoItem;
  cx: number;
  cy: number;
  halfW: number;
  halfH: number;
  z: number;
}

interface BackgroundStar {
  nx: number;
  ny: number;
  r: number;
  phase: number;
  speed: number;
  cross: boolean;
  tint: string;
}

interface ShootingStar {
  startX: number;
  startY: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  tailSec: number;
  thickness: number;
  tint: string;
}

interface SleighSparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  color: string;
}

const STAR_TINTS = ['#ffffff', '#e0f2fe', '#fef9c3', '#dbeafe', '#f5d0fe'];

function createRichStarField(): BackgroundStar[] {
  let s = 918273645;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const stars: BackgroundStar[] = [];
  // 260 multi-depth twinkling stars including bright 4-point sparkle stars
  for (let i = 0; i < 260; i += 1) {
    const isBright = i < 34;
    stars.push({
      nx: rand(),
      ny: rand() * 0.87,
      r: isBright ? 1.5 + rand() * 1.6 : 0.55 + rand() * 1.15,
      phase: rand() * Math.PI * 2,
      speed: 1.0 + rand() * 2.8,
      cross: isBright && rand() < 0.65,
      tint: STAR_TINTS[Math.floor(rand() * STAR_TINTS.length)],
    });
  }
  return stars;
}

export function WinterNightScene({
  stage,
  snowIntensity,
  autoSpinSpeed = 1,
  assemblyKey,
  santaFlightKey,
  photos = [],
  onTreeTap,
  onPhotoTap,
  onSantaFlightComplete,
}: WinterNightSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<ExperienceStage>(stage);
  const snowIntensityRef = useRef<SnowIntensity>(snowIntensity);
  const autoSpinSpeedRef = useRef<number>(autoSpinSpeed);
  const photosRef = useRef<TreePhotoItem[]>(photos);
  const photoImageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const photoHitRectsRef = useRef<PhotoHitRect[]>([]);
  const onTreeTapRef = useRef(onTreeTap);
  const onPhotoTapRef = useRef(onPhotoTap);
  const onSantaCompleteRef = useRef(onSantaFlightComplete);

  const assemblyStartRef = useRef<number | null>(null);
  const lastAssemblyKeyRef = useRef<number>(assemblyKey);

  const santaStartRef = useRef<number | null>(null);
  const santaDoneEmittedRef = useRef<boolean>(false);
  const lastSantaKeyRef = useRef<number>(santaFlightKey);

  // Interactive 3D tree rotation state (drag horizontally/vertically + inertia)
  const yawRef = useRef<number>(0);
  const pitchRef = useRef<number>(0.08);
  const yawVelocityRef = useRef<number>(0.24); // gentle idle spin
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    movedDistance: number;
  }>({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    movedDistance: 0,
  });

  stageRef.current = stage;
  snowIntensityRef.current = snowIntensity;
  autoSpinSpeedRef.current = autoSpinSpeed;
  photosRef.current = photos;
  onTreeTapRef.current = onTreeTap;
  onPhotoTapRef.current = onPhotoTap;
  onSantaCompleteRef.current = onSantaFlightComplete;

  useEffect(() => {
    const cache = photoImageCacheRef.current;
    const activeIds = new Set(photos.map((p) => p.id));
    for (const key of cache.keys()) {
      if (!activeIds.has(key)) {
        cache.delete(key);
      }
    }
    for (const p of photos) {
      if (!cache.has(p.id)) {
        const img = new Image();
        img.src = p.url;
        cache.set(p.id, img);
      }
    }
  }, [photos]);

  if (assemblyKey !== lastAssemblyKeyRef.current) {
    lastAssemblyKeyRef.current = assemblyKey;
    assemblyStartRef.current = null;
  }

  if (santaFlightKey !== lastSantaKeyRef.current) {
    lastSantaKeyRef.current = santaFlightKey;
    santaStartRef.current = null;
    santaDoneEmittedRef.current = false;
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const treeParticles = generateTreeParticles(20261224);
    const ROLE_LAYER_ORDER: Record<string, number> = {
      trunk: 0,
      foliage: 1,
      gift: 2,
      ribbon: 3,
      garland: 4,
      ornament: 5,
      ember: 6,
      star: 7,
    };
    const DEEP_FOLIAGE = new Set(['#022c22', '#064e3b', '#065f46', '#14532d']);
    const FROST_FOLIAGE = new Set(['#6ee7b7', '#a7f3d0', '#d1fae5', '#e0f2fe', '#ffffff']);
    const particlesByLayerColor = new Map<
      string,
      { color: string; priority: number; list: typeof treeParticles }
    >();
    for (const p of treeParticles) {
      let priority = (ROLE_LAYER_ORDER[p.role] ?? 1) * 10;
      if (p.role === 'foliage') {
        if (DEEP_FOLIAGE.has(p.color)) priority -= 4;
        else if (FROST_FOLIAGE.has(p.color)) priority += 4;
      }
      const key = `${priority}|${p.color}`;
      let entry = particlesByLayerColor.get(key);
      if (!entry) {
        entry = { color: p.color, priority, list: [] };
        particlesByLayerColor.set(key, entry);
      }
      entry.list.push(p);
    }
    const colorBuckets = Array.from(particlesByLayerColor.values())
      .sort((a, b) => a.priority - b.priority)
      .map((entry) => [entry.color, entry.list] as const);

    const butterflies = createButterflies();
    const bgStars = createRichStarField();
    let shootingStars: ShootingStar[] = [];
    let sleighSparkles: SleighSparkle[] = [];
    let butterflyDust: SleighSparkle[] = [];
    let nextShootingStarAt = 0.65;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let flakes: Snowflake[] = [];
    let crystalFlakes: CrystalFlake[] = [];
    let rafId = 0;
    let timerId = 0;
    let isDisposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let windTarget = 0;
    let windCurrent = 0;
    let cachedSky: CanvasGradient | null = null;
    let cachedAurora: CanvasGradient | null = null;
    let cachedTreeAura: CanvasGradient | null = null;
    let cachedTreeMetrics = {
      treeHeight: 560,
      treeWidth: 440,
      treeCenterX: 720,
      treeCenterY: 420,
      snowLineY: 790,
      particleScale: 1,
      isMobile: false,
    };

    const rebuildFlakes = () => {
      const count = prefersReducedMotion
        ? snowIntensityRef.current === 'off'
          ? 0
          : 36
        : getSnowflakeCount(snowIntensityRef.current, width);
      flakes = createSnowflakes(count, width, height, 20261225);

      const crystalCount =
        snowIntensityRef.current === 'off'
          ? 0
          : prefersReducedMotion
            ? 10
            : snowIntensityRef.current === 'heavy'
              ? 56
              : 26;
      const tints = ['#ffffff', '#e0f2fe', '#dbeafe', '#fef9c3'];
      crystalFlakes = Array.from({ length: crystalCount }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vy: 18 + Math.random() * 28,
        size: 5 + Math.random() * 9.5,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.7),
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 12 + Math.random() * 20,
        alpha: 0.42 + Math.random() * 0.46,
        tint: tints[i % tints.length],
      }));
    };

    const drawCrystalSnowflake = (cf: CrystalFlake) => {
      ctx.save();
      ctx.translate(cf.x, cf.y);
      ctx.rotate(cf.rotation);
      ctx.globalAlpha = cf.alpha;
      ctx.strokeStyle = cf.tint;
      ctx.lineWidth = Math.max(0.9, cf.size * 0.11);
      ctx.lineCap = 'round';
      const arm = cf.size;
      for (let k = 0; k < 6; k += 1) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -arm);
        // Side crystalline branches
        ctx.moveTo(0, -arm * 0.48);
        ctx.lineTo(-arm * 0.26, -arm * 0.7);
        ctx.moveTo(0, -arm * 0.48);
        ctx.lineTo(arm * 0.26, -arm * 0.7);
        ctx.moveTo(0, -arm * 0.74);
        ctx.lineTo(-arm * 0.18, -arm * 0.9);
        ctx.moveTo(0, -arm * 0.74);
        ctx.lineTo(arm * 0.18, -arm * 0.9);
        ctx.stroke();
        ctx.rotate(Math.PI / 3);
      }
      // Bright crystal center
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1, arm * 0.14), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawPolaroidPhoto3D = (
      photo: TreePhotoItem,
      sx: number,
      sy: number,
      scale: number,
      tilt: number,
      alpha: number,
      isFront: boolean,
    ) => {
      const img = photoImageCacheRef.current.get(photo.id);
      const baseW = (cachedTreeMetrics.isMobile ? 48 : 64) * scale;
      const baseH = baseW * 1.18;
      const pad = Math.max(3, baseW * 0.085);
      const bottomPad = baseW * 0.2;
      const imgW = baseW - pad * 2;
      const imgH = baseH - pad - bottomPad;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(tilt);
      ctx.globalAlpha = alpha;

      // Tiny golden hanging string + glowing pin light
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.8)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -baseH * 0.5 - 8 * scale);
      ctx.lineTo(0, -baseH * 0.5);
      ctx.stroke();

      // Soft ambient golden glow behind front photos
      if (isFront) {
        ctx.shadowColor = 'rgba(253, 224, 71, 0.45)';
        ctx.shadowBlur = 14 * scale;
      }

      // Polaroid ivory frame
      ctx.fillStyle = isFront ? '#fffdf7' : '#cbd5e1';
      ctx.beginPath();
      ctx.roundRect(-baseW * 0.5, -baseH * 0.5, baseW, baseH, Math.max(3, 5 * scale));
      ctx.fill();
      ctx.shadowBlur = 0;

      // Subtle warm gold frame border
      ctx.strokeStyle = isFront
        ? 'rgba(246, 226, 139, 0.78)'
        : 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Image window (center-cropped cover fit)
      const ix = -baseW * 0.5 + pad;
      const iy = -baseH * 0.5 + pad;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(ix, iy, imgW, imgH, Math.max(2, 3 * scale));
      ctx.clip();

      if (img && img.complete && img.naturalWidth > 0) {
        const iw = img.naturalWidth;
        const ih = img.naturalHeight;
        const imgAspect = iw / ih;
        const boxAspect = imgW / imgH;
        let srcX = 0;
        let srcY = 0;
        let srcW = iw;
        let srcH = ih;
        if (imgAspect > boxAspect) {
          srcW = ih * boxAspect;
          srcX = (iw - srcW) * 0.5;
        } else {
          srcH = iw / boxAspect;
          srcY = (ih - srcH) * 0.5;
        }
        ctx.drawImage(img, srcX, srcY, srcW, srcH, ix, iy, imgW, imgH);
      } else {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(ix, iy, imgW, imgH);
      }
      ctx.restore();

      // Glowing golden pin dot at top center
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -baseH * 0.5 + pad * 0.45, Math.max(1.8, 2.5 * scale), 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      return { halfW: baseW * 0.54, halfH: baseH * 0.54 };
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width || window.innerWidth));
      height = Math.max(1, Math.round(rect.height || window.innerHeight));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cachedSky = ctx.createLinearGradient(0, 0, 0, height);
      cachedSky.addColorStop(0, '#030814');
      cachedSky.addColorStop(0.45, '#07142b');
      cachedSky.addColorStop(0.8, '#0c203e');
      cachedSky.addColorStop(1, '#12294a');

      cachedAurora = ctx.createRadialGradient(
        width * 0.52,
        height * 0.22,
        20,
        width * 0.52,
        height * 0.22,
        Math.max(width, height) * 0.6,
      );
      cachedAurora.addColorStop(0, 'rgba(56, 189, 248, 0.11)');
      cachedAurora.addColorStop(0.45, 'rgba(99, 102, 241, 0.06)');
      cachedAurora.addColorStop(1, 'rgba(3, 8, 20, 0)');

      // Automatically fit the 3D tree + 5 gifts cleanly on phones (portrait/landscape), tablets, and desktops
      const isMobile = width < 640;
      const isPortrait = height > width;
      const snowLineY = height - Math.max(58, Math.min(108, height * 0.1));
      const maxByHeight = Math.min(height * (isPortrait ? 0.7 : 0.84), 760);
      const maxByWidth = (width * (isMobile ? 0.98 : 0.92)) / (isPortrait ? 0.88 : 0.92);
      const treeHeight = Math.max(250, Math.min(maxByHeight, maxByWidth));
      const treeWidth = treeHeight * (isPortrait ? 0.85 : 0.88);
      const treeCenterX = width * 0.5;
      const treeCenterY = snowLineY - treeHeight * 0.445;
      const particleScale = Math.max(0.68, Math.min(1, treeHeight / 600));
      cachedTreeMetrics = {
        treeHeight,
        treeWidth,
        treeCenterX,
        treeCenterY,
        snowLineY,
        particleScale,
        isMobile,
      };

      cachedTreeAura = ctx.createRadialGradient(
        treeCenterX,
        treeCenterY + treeHeight * 0.02,
        14,
        treeCenterX,
        treeCenterY + treeHeight * 0.02,
        treeHeight * 0.56,
      );
      cachedTreeAura.addColorStop(0, 'rgba(74, 222, 128, 0.25)');
      cachedTreeAura.addColorStop(0.48, 'rgba(56, 189, 248, 0.10)');
      cachedTreeAura.addColorStop(1, 'rgba(3, 8, 20, 0)');

      rebuildFlakes();
    };

    const handlePointerMove = (e: MouseEvent) => {
      windTarget = (e.clientX / Math.max(1, width) - 0.5) * 28;
    };

    /**
     * Renders 5 distinct, richly colored sculpted butterfly species (Morpho, Monarch,
     * Swallowtail, Luna Moth, Sakura Fairy) with iridescent wing gradients, organic
     * scalloped curves, species-specific hindwing tails, delicate wing veins, pearl
     * rim spots, eye-spots, curling antennae, and a soft bioluminescent aura.
     */
    const drawButterfly = (
      cx: number,
      cy: number,
      scale: number,
      flap: number,
      butterfly: Butterfly3D,
      bankAngle: number,
      alpha: number,
    ) => {
      if (alpha <= 0.02) return;
      const { species, tint, secondaryTint, accentTint, edgeTint } = butterfly;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(bankAngle);
      ctx.scale(scale, scale);

      // Soft bioluminescent fairy halo (seamless radial gradient fading to 0)
      const auraR = 26;
      const auraGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, auraR);
      auraGrad.addColorStop(0, `${tint}55`);
      auraGrad.addColorStop(0.5, `${secondaryTint}22`);
      auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalAlpha = alpha;
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      // Natural flapping foreshortening + slight wing flutter tilt
      const flapCycle = Math.sin(flap);
      const wingSpread = 0.24 + 0.76 * Math.abs(flapCycle);
      const wingLift = flapCycle * 0.12;

      const drawWingSide = (dir: 1 | -1) => {
        ctx.save();
        ctx.scale(dir * wingSpread, 1);
        ctx.rotate(wingLift);

        // Iridescent wing gradient unique to each butterfly's palette
        const wingGrad = ctx.createLinearGradient(2, -16, 24, 16);
        wingGrad.addColorStop(0, accentTint);
        wingGrad.addColorStop(0.32, tint);
        wingGrad.addColorStop(0.82, secondaryTint);
        wingGrad.addColorStop(1, edgeTint);

        // --- FORE-WING & HIND-WING SILHOUETTES TAILORED PER SPECIES ---
        if (species === 'swallowtail') {
          // Sweeping pointed forewing
          ctx.beginPath();
          ctx.moveTo(1.5, -2);
          ctx.bezierCurveTo(8, -16, 22, -21, 26, -11);
          ctx.bezierCurveTo(25, -4, 17, 1, 2, 1.5);
          ctx.closePath();
          ctx.fillStyle = wingGrad;
          ctx.globalAlpha = alpha * 0.94;
          ctx.fill();
          ctx.strokeStyle = edgeTint;
          ctx.lineWidth = 1.4;
          ctx.stroke();

          // Scalloped hindwing with dramatic elongated swallowtail streamer!
          ctx.beginPath();
          ctx.moveTo(2, 1);
          ctx.bezierCurveTo(16, 1, 21, 8, 15, 14);
          ctx.quadraticCurveTo(13, 21, 15.5, 25);
          ctx.quadraticCurveTo(11, 22, 10, 15);
          ctx.bezierCurveTo(6, 16, 2.5, 12, 1.5, 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Luminous ruby/gold eye-spot (ocellus) on hindwing
          ctx.fillStyle = accentTint;
          ctx.beginPath();
          ctx.arc(10.5, 9.5, 2.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(10, 9, 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else if (species === 'luna') {
          // Ethereal sweeping crescent forewing
          ctx.beginPath();
          ctx.moveTo(1.5, -2);
          ctx.bezierCurveTo(9, -15, 23, -17, 25, -9);
          ctx.bezierCurveTo(22, -2, 14, 1.5, 2, 1.5);
          ctx.closePath();
          ctx.fillStyle = wingGrad;
          ctx.globalAlpha = alpha * 0.9;
          ctx.fill();
          ctx.strokeStyle = accentTint;
          ctx.lineWidth = 0.9;
          ctx.stroke();

          // Flowing luna-moth hindwing with long curved ribbon tail!
          ctx.beginPath();
          ctx.moveTo(2, 1);
          ctx.bezierCurveTo(15, 1.5, 18, 9, 13, 14);
          ctx.bezierCurveTo(11, 19, 14, 24, 10.5, 27);
          ctx.bezierCurveTo(8, 22, 7.5, 16, 5, 13);
          ctx.bezierCurveTo(2.5, 11, 1.5, 7, 1.5, 3);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Glowing moon eye-spots on both wings
          ctx.strokeStyle = accentTint;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(13, -7, 2.4, 0, Math.PI * 2);
          ctx.arc(9, 7.5, 2.0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (species === 'monarch') {
          // Broad angled monarch forewing with bold dark ebony margin
          ctx.beginPath();
          ctx.moveTo(1.5, -2);
          ctx.bezierCurveTo(7, -17, 22, -20, 25, -10);
          ctx.bezierCurveTo(24, -3, 16, 2, 2, 1.5);
          ctx.closePath();
          ctx.fillStyle = wingGrad;
          ctx.globalAlpha = alpha * 0.96;
          ctx.fill();
          ctx.strokeStyle = edgeTint;
          ctx.lineWidth = 2.0;
          ctx.stroke();

          // Rounded monarch hindwing
          ctx.beginPath();
          ctx.moveTo(2, 1.5);
          ctx.bezierCurveTo(15, 2, 19, 10, 14, 15.5);
          ctx.bezierCurveTo(9, 18, 3, 13, 1.5, 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Bold black monarch wing veins
          ctx.strokeStyle = edgeTint;
          ctx.lineWidth = 0.95;
          ctx.beginPath();
          ctx.moveTo(3, -3);
          ctx.lineTo(20, -12);
          ctx.moveTo(3, -1);
          ctx.lineTo(21, -6);
          ctx.moveTo(3, 3);
          ctx.lineTo(13, 12);
          ctx.stroke();

          // Crisp white pearl dots along black outer rim
          ctx.fillStyle = '#ffffff';
          const pearls: Array<[number, number]> = [
            [22, -13],
            [23.5, -9],
            [21, -4.5],
            [15.5, 11],
            [12, 14.5],
          ];
          for (const [px, py] of pearls) {
            ctx.beginPath();
            ctx.arc(px, py, 1.05, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (species === 'sakura') {
          // Soft petal-like rounded cherry-blossom wings
          ctx.beginPath();
          ctx.moveTo(1.5, -1.5);
          ctx.bezierCurveTo(6, -15, 19, -18, 22, -9);
          ctx.bezierCurveTo(23, -2, 15, 3, 2, 2);
          ctx.closePath();
          ctx.fillStyle = wingGrad;
          ctx.globalAlpha = alpha * 0.92;
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 0.8;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(2, 1.5);
          ctx.bezierCurveTo(14, 2, 17, 11, 12, 15);
          ctx.bezierCurveTo(7, 17, 2.5, 12, 1.5, 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Gold-dusted sparkling wing tips
          ctx.fillStyle = accentTint;
          ctx.beginPath();
          ctx.arc(17, -9, 1.8, 0, Math.PI * 2);
          ctx.arc(12, -5, 1.2, 0, Math.PI * 2);
          ctx.arc(10, 9.5, 1.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Electric Morpho: grand scalloped iridescent wings with velvety border & luminous dots
          ctx.beginPath();
          ctx.moveTo(1.5, -2);
          ctx.bezierCurveTo(7, -17, 21, -20, 25, -10.5);
          ctx.bezierCurveTo(25, -2.5, 17, 2, 2, 1.5);
          ctx.closePath();
          ctx.fillStyle = wingGrad;
          ctx.globalAlpha = alpha * 0.95;
          ctx.fill();
          ctx.strokeStyle = edgeTint;
          ctx.lineWidth = 1.9;
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(2, 1.5);
          ctx.bezierCurveTo(16, 2, 20, 10, 14.5, 16);
          ctx.bezierCurveTo(9, 18.5, 3, 13.5, 1.5, 5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Iridescent inner gleam + shimmering pearl rim dots
          ctx.strokeStyle = accentTint;
          ctx.lineWidth = 0.85;
          ctx.globalAlpha = alpha * 0.72;
          ctx.beginPath();
          ctx.moveTo(4, -3);
          ctx.quadraticCurveTo(12, -10, 19, -11);
          ctx.moveTo(4, 3);
          ctx.quadraticCurveTo(10, 8, 13, 12);
          ctx.stroke();

          ctx.globalAlpha = alpha * 0.95;
          ctx.fillStyle = accentTint;
          const morphoDots: Array<[number, number]> = [
            [22.5, -12],
            [23.5, -7.5],
            [16.5, 10],
            [13.5, 14],
          ];
          for (const [px, py] of morphoDots) {
            ctx.beginPath();
            ctx.arc(px, py, 1.0, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();
      };

      drawWingSide(1);
      drawWingSide(-1);

      // Slender glowing thorax & abdomen
      ctx.globalAlpha = alpha * 0.96;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(0, 1.5, 1.7, 7.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accentTint;
      ctx.beginPath();
      ctx.ellipse(0, -1, 1.0, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();

      // Delicate curling antennae (râu bướm)
      ctx.strokeStyle = accentTint;
      ctx.lineWidth = 0.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-0.7, -5.5);
      ctx.quadraticCurveTo(-3.5, -11, -5.5, -12.5);
      ctx.moveTo(0.7, -5.5);
      ctx.quadraticCurveTo(3.5, -11, 5.5, -12.5);
      ctx.stroke();

      ctx.restore();
    };

    /**
     * Draws a richly illustrated, storybook-grade Santa Claus in his baroque
     * velvet-crimson & gold sleigh pulled by a staggered team of 6 graceful
     * galloping reindeer (with radiant red-nosed Rudolph leading at the front!).
     */
    const drawSantaAndReindeer = (
      x: number,
      y: number,
      scale: number,
      tilt: number,
      facing: 1 | -1,
      alpha: number,
      tSec: number,
    ) => {
      if (alpha <= 0.01) return;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(facing * scale, scale);
      ctx.rotate(tilt);
      ctx.globalAlpha = alpha;

      // Seamless soft golden starlight aura around Santa & his reindeer (zero hard edge)
      const teamHalo = ctx.createRadialGradient(20, -10, 8, 20, -10, 185);
      teamHalo.addColorStop(0, 'rgba(254, 240, 138, 0.22)');
      teamHalo.addColorStop(0.45, 'rgba(251, 191, 36, 0.08)');
      teamHalo.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = teamHalo;
      ctx.beginPath();
      ctx.arc(20, -10, 185, 0, Math.PI * 2);
      ctx.fill();

      // Helper: renders a finely sculpted, graceful galloping reindeer
      const drawDetailedReindeer = (
        rx: number,
        ry: number,
        phase: number,
        deerScale: number,
        isFarPair: boolean,
        isRudolph: boolean,
      ) => {
        const gallop = Math.sin(tSec * 11.5 + phase);
        const legCounter = Math.sin(tSec * 11.5 + phase + 0.7);
        const bounce = Math.cos(tSec * 11.5 + phase) * 3.0;
        const bodyPitch = Math.sin(tSec * 11.5 + phase) * 0.09;

        ctx.save();
        ctx.translate(rx, ry + bounce);
        ctx.scale(deerScale, deerScale);
        ctx.rotate(bodyPitch);

        const coatMain = isFarPair ? '#78350f' : '#b45309';
        const coatLight = isFarPair ? '#92400e' : '#d97706';
        const coatDark = isFarPair ? '#451a03' : '#78350f';
        const bellyColor = isFarPair ? '#d6b384' : '#fef3c7';

        // --- Back-side (far) articulated legs first for depth ---
        const drawLeg = (
          hipX: number,
          hipY: number,
          kneeX: number,
          kneeY: number,
          hoofX: number,
          hoofY: number,
          color: string,
        ) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(hipX, hipY);
          ctx.lineTo(kneeX, kneeY);
          ctx.lineTo(hoofX, hoofY);
          ctx.stroke();

          // Little dark hoof tip
          ctx.fillStyle = '#1e1b18';
          ctx.beginPath();
          ctx.ellipse(hoofX + 0.8, hoofY + 0.6, 2.2, 1.3, 0.2, 0, Math.PI * 2);
          ctx.fill();
        };

        // Far hind leg & far foreleg
        drawLeg(
          -10,
          3,
          -15 - legCounter * 4,
          10 - legCounter * 2,
          -22 - legCounter * 7,
          15 + Math.max(0, legCounter) * 3,
          coatDark,
        );
        drawLeg(
          9,
          2,
          14 + legCounter * 5,
          9 - legCounter * 3,
          20 + legCounter * 9,
          13 - legCounter * 5,
          coatDark,
        );

        // Fluffy white-tipped tail
        ctx.fillStyle = bellyColor;
        ctx.beginPath();
        ctx.moveTo(-15, -3);
        ctx.quadraticCurveTo(-22, -7, -19, -1);
        ctx.quadraticCurveTo(-16, 1, -14, 0);
        ctx.closePath();
        ctx.fill();

        // Sculpted athletic deer torso with warm coat gradient
        const bodyGrad = ctx.createLinearGradient(0, -10, 0, 8);
        bodyGrad.addColorStop(0, coatLight);
        bodyGrad.addColorStop(0.6, coatMain);
        bodyGrad.addColorStop(1, coatDark);
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(-15, -2);
        ctx.bezierCurveTo(-15, -10, -4, -9, 6, -7);
        ctx.bezierCurveTo(13, -6, 16, -2, 14, 4);
        ctx.bezierCurveTo(10, 8, -4, 7, -12, 6);
        ctx.bezierCurveTo(-16, 5, -17, 1, -15, -2);
        ctx.closePath();
        ctx.fill();

        // Soft cream belly & chest fur highlight
        ctx.fillStyle = bellyColor;
        ctx.beginPath();
        ctx.moveTo(-9, 5.5);
        ctx.quadraticCurveTo(2, 7.5, 11, 3.5);
        ctx.quadraticCurveTo(3, 4.2, -9, 3.8);
        ctx.closePath();
        ctx.fill();

        // Festive crimson saddle blanket with gold trim & tiny star
        ctx.fillStyle = isFarPair ? '#991b1b' : '#dc2626';
        ctx.beginPath();
        ctx.moveTo(-8, -8.2);
        ctx.quadraticCurveTo(0, -9.2, 6, -7.2);
        ctx.lineTo(5, 1.5);
        ctx.quadraticCurveTo(-1, 3, -7, 1.2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Graceful arched neck
        ctx.fillStyle = coatLight;
        ctx.beginPath();
        ctx.moveTo(7, -5);
        ctx.quadraticCurveTo(12, -13, 16, -18);
        ctx.lineTo(22, -15);
        ctx.quadraticCurveTo(17, -6, 13, 2);
        ctx.closePath();
        ctx.fill();

        // Creamy fluffy chest mane
        ctx.fillStyle = bellyColor;
        ctx.beginPath();
        ctx.moveTo(13, -3);
        ctx.quadraticCurveTo(18, -6, 17, 1);
        ctx.quadraticCurveTo(14, 3, 11, 2);
        ctx.closePath();
        ctx.fill();

        // Crimson leather collar + gleaming golden jingle bells
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(10, -7);
        ctx.quadraticCurveTo(14, -4, 16, 0);
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(13, -4.5, 1.7, 0, Math.PI * 2);
        ctx.arc(16.2, -1, 1.9, 0, Math.PI * 2);
        ctx.fill();

        // Sculpted deer head & tapered muzzle
        ctx.fillStyle = coatLight;
        ctx.beginPath();
        ctx.moveTo(16, -19);
        ctx.quadraticCurveTo(22, -21, 29, -16.5);
        ctx.quadraticCurveTo(30, -13.5, 25, -12.8);
        ctx.quadraticCurveTo(19, -13, 16, -15.5);
        ctx.closePath();
        ctx.fill();

        // Alert swept-back ear with soft inner pink-cream
        ctx.fillStyle = coatMain;
        ctx.beginPath();
        ctx.ellipse(15.5, -20.5, 4.2, 1.9, -0.55, 0, Math.PI * 2);
        ctx.fill();

        // Bright expressive eye
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(22.5, -17.2, 1.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(22.6, -17.8, 0.7, 0.7);

        // Graceful branching golden-ivory antlers (multi-tine!)
        ctx.strokeStyle = isFarPair ? '#d6c194' : '#fef3c7';
        ctx.lineWidth = 1.45;
        ctx.lineCap = 'round';
        ctx.beginPath();
        // Main sweeping beam 1
        ctx.moveTo(18.5, -19.5);
        ctx.quadraticCurveTo(15, -27, 19, -33);
        ctx.moveTo(16.8, -24.5);
        ctx.lineTo(12.5, -28);
        ctx.moveTo(17.5, -28.5);
        ctx.lineTo(22.5, -31.5);
        // Main sweeping beam 2
        ctx.moveTo(20.5, -19.5);
        ctx.quadraticCurveTo(20, -26, 24.5, -31);
        ctx.moveTo(21.5, -25.5);
        ctx.lineTo(26.5, -27.5);
        ctx.stroke();

        // Near-side articulated galloping legs (drawn over body)
        drawLeg(
          -10,
          4,
          -16 - gallop * 5,
          11 - gallop * 2,
          -24 - gallop * 8,
          16 + Math.max(0, gallop) * 3,
          coatMain,
        );
        drawLeg(
          10,
          3,
          15 + gallop * 6,
          10 - gallop * 3,
          23 + gallop * 10,
          14 - gallop * 6,
          coatLight,
        );

        // Rudolph's radiant multi-ring glowing red nose!
        if (isRudolph) {
          const nosePulse = 0.85 + 0.15 * Math.sin(tSec * 9);
          const noseGlow = ctx.createRadialGradient(29.5, -15.2, 1, 29.5, -15.2, 17 * nosePulse);
          noseGlow.addColorStop(0, 'rgba(255, 64, 96, 0.95)');
          noseGlow.addColorStop(0.42, 'rgba(255, 45, 85, 0.42)');
          noseGlow.addColorStop(1, 'rgba(255, 45, 85, 0)');
          ctx.fillStyle = noseGlow;
          ctx.beginPath();
          ctx.arc(29.5, -15.2, 17 * nosePulse, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ff2d55';
          ctx.beginPath();
          ctx.arc(29.5, -15.2, 2.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(28.8, -16, 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Cute dark deer nose
          ctx.fillStyle = '#1e1b18';
          ctx.beginPath();
          ctx.arc(29.2, -15.2, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      };

      // --- 1. FAR ROW OF 3 REINDEER (Background depth pair) ---
      drawDetailedReindeer(26, -6, 0.55, 0.88, true, false);
      drawDetailedReindeer(76, -13, 1.65, 0.88, true, false);
      drawDetailedReindeer(126, -20, 2.75, 0.88, true, false);

      // Far golden rein line
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-48, -22);
      ctx.quadraticCurveTo(32, -8, 140, -24);
      ctx.stroke();

      // --- 2. ORNATE BAROQUE VELVET-CRIMSON & GOLD SLEIGH + JOLLY SANTA CLAUS ---
      ctx.save();
      ctx.translate(-80, 2);

      // Sweeping curled metallic-gold sleigh runners
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-54, 18);
      ctx.lineTo(36, 18);
      ctx.bezierCurveTo(54, 18, 60, 4, 52, -4);
      ctx.bezierCurveTo(47, -8, 41, -3, 45, 2);
      ctx.stroke();

      // Curved gold scroll struts connecting sleigh body to runners
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(-34, 18);
      ctx.quadraticCurveTo(-30, 10, -26, 7);
      ctx.moveTo(0, 18);
      ctx.quadraticCurveTo(2, 11, 2, 7);
      ctx.moveTo(24, 18);
      ctx.quadraticCurveTo(28, 11, 28, 5);
      ctx.stroke();

      // Overflowing plush crimson-brown gift sack tucked in the back of the sleigh
      const sackGrad = ctx.createRadialGradient(-28, -20, 3, -24, -15, 24);
      sackGrad.addColorStop(0, '#b45309');
      sackGrad.addColorStop(0.65, '#78350f');
      sackGrad.addColorStop(1, '#451a03');
      ctx.fillStyle = sackGrad;
      ctx.beginPath();
      ctx.ellipse(-24, -15, 19, 17, -0.22, 0, Math.PI * 2);
      ctx.fill();

      // Wrapped festive gifts & striped candy cane peeking out of Santa's sack
      ctx.save();
      ctx.translate(-35, -31);
      ctx.rotate(-0.24);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, 0, 12, 12);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(5, 0, 2.2, 12);
      ctx.fillRect(0, 5, 12, 2.2);
      ctx.restore();

      ctx.save();
      ctx.translate(-22, -35);
      ctx.rotate(0.16);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(0, 0, 11, 13);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(4.5, 0, 2.2, 13);
      ctx.restore();

      // Candy cane hook peeking from the sack
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-10, -26);
      ctx.lineTo(-10, -37);
      ctx.arc(-6.5, -37, 3.5, Math.PI, 0, false);
      ctx.stroke();
      ctx.strokeStyle = '#ef4444';
      ctx.setLineDash([2.5, 2.5]);
      ctx.stroke();
      ctx.setLineDash([]);

      // --- JOLLY DETAILED SANTA CLAUS ---
      // Plush crimson velvet torso
      const coatGrad = ctx.createLinearGradient(-8, -28, 18, -4);
      coatGrad.addColorStop(0, '#f87171');
      coatGrad.addColorStop(0.45, '#dc2626');
      coatGrad.addColorStop(1, '#991b1b');
      ctx.fillStyle = coatGrad;
      ctx.beginPath();
      ctx.ellipse(4, -14, 13.5, 15, 0.08, 0, Math.PI * 2);
      ctx.fill();

      // Black leather belt & shining gold buckle
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-9, -11, 25, 4.2);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(4, -11.4, 6.2, 5);

      // Fluffy white vertical coat trim
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(5.5, -24, 4, 13, 2);
      ctx.fill();

      // Joyfully waving back arm with fur cuff & mitten
      const wave = Math.sin(tSec * 6.5) * 4.5;
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 5.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.quadraticCurveTo(-8, -29, -5 + wave * 0.4, -36 + wave * 0.3);
      ctx.stroke();
      // White fur cuff
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-5 + wave * 0.4, -34 + wave * 0.3, 3.6, 0, Math.PI * 2);
      ctx.fill();
      // Warm crimson mitten
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.arc(-5 + wave * 0.45, -38 + wave * 0.3, 3.4, 0, Math.PI * 2);
      ctx.fill();

      // Santa's warm face + rosy cheek + spectacles
      ctx.fillStyle = '#fed7aa';
      ctx.beginPath();
      ctx.arc(6.5, -31.5, 7.6, 0, Math.PI * 2);
      ctx.fill();
      // Rosy glowing cheek
      ctx.fillStyle = 'rgba(251, 113, 133, 0.55)';
      ctx.beginPath();
      ctx.arc(10.5, -30, 2.3, 0, Math.PI * 2);
      ctx.fill();
      // Cute round nose
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(13.6, -31.2, 1.9, 0, Math.PI * 2);
      ctx.fill();
      // Twinkling eye + tiny gold glasses rim
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(10.2, -33, 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.arc(10.2, -33, 2.3, 0, Math.PI * 2);
      ctx.stroke();

      // Lush, cloud-like layered white beard & curly mustache
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(5, -26, 5.2, 0, Math.PI * 2);
      ctx.arc(9.5, -25.2, 5.6, 0, Math.PI * 2);
      ctx.arc(13, -27.2, 4.2, 0, Math.PI * 2);
      ctx.arc(8.5, -21.5, 4.8, 0, Math.PI * 2);
      ctx.fill();

      // Drooping velvet Santa hat with fluffy white trim & bouncing pom-pom
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(-1, -35.5);
      ctx.bezierCurveTo(2, -49, -11, -47, -14, -39 + Math.sin(tSec * 7) * 1.6);
      ctx.quadraticCurveTo(-5, -39, 13, -35.5);
      ctx.closePath();
      ctx.fill();
      // Fluffy hat rim
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(-2, -37.8, 16, 4.4, 2.2);
      ctx.fill();
      // Bouncing hat pom-pom
      ctx.beginPath();
      ctx.arc(-14.5, -38.5 + Math.sin(tSec * 7) * 1.6, 3.4, 0, Math.PI * 2);
      ctx.fill();

      // Forward arm holding the shimmering golden reins
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(10, -20);
      ctx.quadraticCurveTo(18, -19, 26, -22 + Math.sin(tSec * 7) * 1.8);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(24, -21.5 + Math.sin(tSec * 7) * 1.8, 2.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#991b1b';
      ctx.beginPath();
      ctx.arc(27.5, -22 + Math.sin(tSec * 7) * 1.8, 2.7, 0, Math.PI * 2);
      ctx.fill();

      // --- BAROQUE SLEIGH HULL (Drawn cleanly in front of Santa's lower body) ---
      const sleighGrad = ctx.createLinearGradient(0, -18, 0, 11);
      sleighGrad.addColorStop(0, '#ef4444');
      sleighGrad.addColorStop(0.55, '#b91c1c');
      sleighGrad.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = sleighGrad;
      ctx.beginPath();
      ctx.moveTo(-48, -17);
      ctx.bezierCurveTo(-48, 4, -32, 10, -10, 10);
      ctx.lineTo(26, 10);
      ctx.bezierCurveTo(40, 10, 48, -1, 44, -17);
      ctx.bezierCurveTo(37, -18, 31, -8, 22, -4);
      ctx.lineTo(-14, -4);
      ctx.bezierCurveTo(-24, -8, -32, -22, -48, -17);
      ctx.closePath();
      ctx.fill();

      // Ornate gold border & baroque filigree swirl on the sleigh side
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-28, 3);
      ctx.bezierCurveTo(-18, -2, -4, 6, 10, 2);
      ctx.bezierCurveTo(20, -1, 28, 4, 34, -3);
      ctx.stroke();

      // Warm glowing sleigh front lantern!
      const lanternGlow = ctx.createRadialGradient(45, -13, 1, 45, -13, 14);
      lanternGlow.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
      lanternGlow.addColorStop(0.5, 'rgba(251, 191, 36, 0.32)');
      lanternGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = lanternGlow;
      ctx.beginPath();
      ctx.arc(45, -13, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(45, -13, 3.0, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // --- 3. SHIMMERING GOLDEN REINS CONNECTING SANTA TO NEAR REINDEER ---
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.9)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-53, -20);
      ctx.quadraticCurveTo(38, 0, 174, -19);
      ctx.stroke();

      // --- 4. NEAR ROW OF 3 HERO REINDEER (With radiant Rudolph leading in front!) ---
      drawDetailedReindeer(16, 4, 0, 1.0, false, false);
      drawDetailedReindeer(68, -3, 1.15, 1.0, false, false);
      drawDetailedReindeer(122, -10, 2.3, 1.02, false, false);
      drawDetailedReindeer(176, -18, 3.4, 1.06, false, true);

      ctx.restore();
    };

    /**
     * Draws cozy, glowing distant snowy cottages ("xa xa có chút ngôi nhà")
     * nestled along the far horizon snow hills on the left and right edges,
     * complete with snow-covered roofs, warm golden windows, gentle chimney smoke,
     * and tiny distant evergreen pine silhouettes.
     */
    const drawDistantVillage = (tSec: number) => {
      const horizonY = height - Math.max(82, height * 0.115);

      // Far misty blue-slate snowy ridge behind the foreground snow hills
      ctx.save();
      ctx.fillStyle = '#102442';
      ctx.beginPath();
      ctx.moveTo(0, height);
      ctx.lineTo(0, horizonY - 14);
      ctx.quadraticCurveTo(width * 0.18, horizonY - 54, width * 0.36, horizonY - 18);
      ctx.quadraticCurveTo(width * 0.52, horizonY - 2, width * 0.68, horizonY - 22);
      ctx.quadraticCurveTo(width * 0.85, horizonY - 56, width, horizonY - 16);
      ctx.lineTo(width, height);
      ctx.closePath();
      ctx.fill();

      // Subtle moonlit frost highlight along the far ridge crest
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.2)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, horizonY - 14);
      ctx.quadraticCurveTo(width * 0.18, horizonY - 54, width * 0.36, horizonY - 18);
      ctx.quadraticCurveTo(width * 0.52, horizonY - 2, width * 0.68, horizonY - 22);
      ctx.quadraticCurveTo(width * 0.85, horizonY - 56, width, horizonY - 16);
      ctx.stroke();

      const drawTinyPine = (px: number, py: number, s: number) => {
        ctx.fillStyle = '#0b1e36';
        ctx.beginPath();
        ctx.moveTo(px, py - 24 * s);
        ctx.lineTo(px - 8 * s, py - 11 * s);
        ctx.lineTo(px - 4 * s, py - 11 * s);
        ctx.lineTo(px - 10 * s, py);
        ctx.lineTo(px + 10 * s, py);
        ctx.lineTo(px + 4 * s, py - 11 * s);
        ctx.lineTo(px + 8 * s, py - 11 * s);
        ctx.closePath();
        ctx.fill();

        // Hint of snow cap on distant pine
        ctx.fillStyle = 'rgba(224, 242, 254, 0.42)';
        ctx.beginPath();
        ctx.moveTo(px, py - 24 * s);
        ctx.lineTo(px - 4.5 * s, py - 16 * s);
        ctx.lineTo(px + 4.5 * s, py - 16 * s);
        ctx.closePath();
        ctx.fill();
      };

      const drawCottage = (
        cx: number,
        cy: number,
        s: number,
        hasTwoWindows: boolean,
        smokePhase: number,
      ) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(s, s);

        // Soft seamless golden ambient glow around the distant cottage
        const cottageGlow = ctx.createRadialGradient(0, -10, 2, 0, -10, 34);
        cottageGlow.addColorStop(0, 'rgba(253, 224, 71, 0.28)');
        cottageGlow.addColorStop(0.55, 'rgba(251, 191, 36, 0.09)');
        cottageGlow.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = cottageGlow;
        ctx.beginPath();
        ctx.arc(0, -10, 34, 0, Math.PI * 2);
        ctx.fill();

        // Rising cozy chimney smoke puffs
        for (let k = 0; k < 3; k += 1) {
          const p = (tSec * 0.26 + smokePhase + k * 0.33) % 1;
          const sx = 12 + Math.sin(p * 4.5 + smokePhase) * 4 + p * 8;
          const sy = -36 - p * 26;
          const sr = 2.6 + p * 4.2;
          ctx.fillStyle = `rgba(203, 213, 225, ${(0.22 * (1 - p)).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
        }

        // Little brick chimney
        ctx.fillStyle = '#334155';
        ctx.fillRect(9, -35, 6, 14);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(8, -36, 8, 2.5);

        // Timber cabin walls
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-19, -20, 38, 22);
        // Subtle darker side shading
        ctx.fillStyle = '#162033';
        ctx.fillRect(5, -20, 14, 22);

        // Steep pitched roof silhouette
        ctx.fillStyle = '#293952';
        ctx.beginPath();
        ctx.moveTo(-24, -19);
        ctx.lineTo(0, -37);
        ctx.lineTo(24, -19);
        ctx.closePath();
        ctx.fill();

        // Thick frosted snow blanket resting on the roof eaves
        ctx.strokeStyle = '#e2f1ff';
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-23.5, -19);
        ctx.lineTo(0, -37);
        ctx.lineTo(23.5, -19);
        ctx.stroke();

        // Warm lit cabin door
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-3.5, -9, 7, 11);

        // Warm glowing golden windows with soft flicker
        const flicker = 0.88 + 0.12 * Math.sin(tSec * 3.1 + smokePhase * 7);
        ctx.fillStyle = `rgba(254, 240, 138, ${flicker.toFixed(2)})`;
        if (hasTwoWindows) {
          ctx.fillRect(-14, -14, 7.5, 7);
          ctx.fillRect(7.5, -14, 7.5, 7);
          // Tiny attic gable window
          ctx.beginPath();
          ctx.arc(0, -25, 2.4, 0, Math.PI * 2);
          ctx.fill();
          // Window mullions (crossbars)
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(-10.25, -14);
          ctx.lineTo(-10.25, -7);
          ctx.moveTo(-14, -10.5);
          ctx.lineTo(-6.5, -10.5);
          ctx.moveTo(11.25, -14);
          ctx.lineTo(11.25, -7);
          ctx.moveTo(7.5, -10.5);
          ctx.lineTo(15, -10.5);
          ctx.stroke();
        } else {
          ctx.fillRect(-12, -13.5, 6.5, 6.5);
          ctx.fillRect(7, -13.5, 6.5, 6.5);
        }

        // Soft warm spill of window light on the snow right below
        ctx.fillStyle = 'rgba(253, 224, 71, 0.14)';
        ctx.beginPath();
        ctx.ellipse(0, 2, 22, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      };

      const isCompact = width < 640;
      const villageScale = isCompact ? 0.64 : 0.88;

      // Left distant snowy hamlet
      drawTinyPine(width * 0.06, horizonY - 22, 0.85 * villageScale);
      drawCottage(width * 0.12, horizonY - 30, 0.92 * villageScale, true, 0.1);
      drawTinyPine(width * 0.175, horizonY - 32, 0.72 * villageScale);
      if (!isCompact) {
        drawCottage(width * 0.22, horizonY - 26, 0.68 * villageScale, false, 0.55);
        drawTinyPine(width * 0.265, horizonY - 22, 0.62 * villageScale);
      }

      // Right distant snowy hamlet
      if (!isCompact) {
        drawTinyPine(width * 0.74, horizonY - 23, 0.66 * villageScale);
        drawCottage(width * 0.79, horizonY - 28, 0.74 * villageScale, false, 0.35);
      }
      drawTinyPine(width * 0.84, horizonY - 34, 0.82 * villageScale);
      drawCottage(width * 0.89, horizonY - 30, 0.96 * villageScale, true, 0.8);
      drawTinyPine(width * 0.945, horizonY - 20, 0.75 * villageScale);

      ctx.restore();
    };

    /**
     * Renders a crisp, richly shaded 3D wrapped Christmas gift box in perspective,
     * complete with 3D box walls, slightly overhanging lid, satin cross-ribbons,
     * sculpted double-loop ribbon bow, and soft snow-ground shadow.
     */
    const drawGiftBox3D = (
      box: GiftBox3DDef,
      yaw: number,
      pitch: number,
      treeCenterX: number,
      treeCenterY: number,
      treeWidth: number,
      treeHeight: number,
      alpha: number,
    ) => {
      if (alpha <= 0.02) return;
      const bx = Math.cos(box.angle) * box.dist;
      const bz = Math.sin(box.angle) * box.dist;
      const by = 0.435;
      const hw = box.w * 0.5;
      const hh = box.h * 0.5;
      const cosB = Math.cos(box.rotY);
      const sinB = Math.sin(box.rotY);

      const toScreen = (lx: number, ly: number, lz: number) => {
        const wx = bx + (lx * cosB - lz * sinB);
        const wz = bz + (lx * sinB + lz * cosB);
        const wy = by + ly;
        const p = projectTreePoint(wx, wy, wz, yaw, pitch);
        return {
          x: treeCenterX + p.x * treeWidth,
          y: treeCenterY + p.y * treeHeight,
          z: p.z,
          scale: p.scale,
        };
      };

      const drawQuad = (
        pts: Array<{ x: number; y: number }>,
        fill: string,
        stroke?: string,
        lineWidth = 0.85,
      ) => {
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i += 1) {
          ctx.lineTo(pts[i].x, pts[i].y);
        }
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = lineWidth;
          ctx.stroke();
        }
      };

      // Local 3D corners of main box body (y=-hh is top, y=+hh is bottom)
      const c000 = toScreen(-hw, -hh, -hw);
      const c100 = toScreen(hw, -hh, -hw);
      const c101 = toScreen(hw, -hh, hw);
      const c001 = toScreen(-hw, -hh, hw);
      const c010 = toScreen(-hw, hh, -hw);
      const c110 = toScreen(hw, hh, -hw);
      const c111 = toScreen(hw, hh, hw);
      const c011 = toScreen(-hw, hh, hw);

      const baseCenter = toScreen(0, hh, 0);

      ctx.save();
      ctx.globalAlpha = alpha;

      // Soft snow contact shadow right underneath each gift box
      ctx.fillStyle = 'rgba(2, 12, 28, 0.42)';
      ctx.beginPath();
      ctx.ellipse(
        baseCenter.x,
        baseCenter.y + 3,
        box.w * treeWidth * 0.56 * baseCenter.scale,
        Math.max(3.5, box.w * treeWidth * 0.16 * baseCenter.scale),
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();

      // 4 vertical side faces with depth sorting (draw farthest -> nearest visible faces)
      const rw = hw * 0.22; // satin ribbon half-width
      const lidDrop = -hh + box.h * 0.24; // subtle overhanging lid seam
      const sideFaces = [
        {
          // +Z front face
          corners: [c001, c101, c111, c011],
          ribbon: [
            toScreen(-rw, -hh, hw * 1.005),
            toScreen(rw, -hh, hw * 1.005),
            toScreen(rw, hh, hw * 1.005),
            toScreen(-rw, hh, hw * 1.005),
          ],
          lidLine: [toScreen(-hw, lidDrop, hw * 1.006), toScreen(hw, lidDrop, hw * 1.006)],
          normalLocal: [0, 0, 1] as const,
          color: box.fill,
        },
        {
          // -Z back face
          corners: [c100, c000, c010, c110],
          ribbon: [
            toScreen(rw, -hh, -hw * 1.005),
            toScreen(-rw, -hh, -hw * 1.005),
            toScreen(-rw, hh, -hw * 1.005),
            toScreen(rw, hh, -hw * 1.005),
          ],
          lidLine: [toScreen(hw, lidDrop, -hw * 1.006), toScreen(-hw, lidDrop, -hw * 1.006)],
          normalLocal: [0, 0, -1] as const,
          color: box.fill,
        },
        {
          // +X right side face
          corners: [c101, c100, c110, c111],
          ribbon: [
            toScreen(hw * 1.005, -hh, rw),
            toScreen(hw * 1.005, -hh, -rw),
            toScreen(hw * 1.005, hh, -rw),
            toScreen(hw * 1.005, hh, rw),
          ],
          lidLine: [toScreen(hw * 1.006, lidDrop, hw), toScreen(hw * 1.006, lidDrop, -hw)],
          normalLocal: [1, 0, 0] as const,
          color: box.sideFill,
        },
        {
          // -X left side face
          corners: [c000, c001, c011, c010],
          ribbon: [
            toScreen(-hw * 1.005, -hh, -rw),
            toScreen(-hw * 1.005, -hh, rw),
            toScreen(-hw * 1.005, hh, rw),
            toScreen(-hw * 1.005, hh, -rw),
          ],
          lidLine: [toScreen(-hw * 1.006, lidDrop, -hw), toScreen(-hw * 1.006, lidDrop, hw)],
          normalLocal: [-1, 0, 0] as const,
          color: box.sideFill,
        },
      ];

      // Determine camera-facing side faces via rotated normal Z > 0
      const totalYaw = box.rotY + yaw;
      const cosTY = Math.cos(totalYaw);
      const sinTY = Math.sin(totalYaw);
      const visibleSides = sideFaces
        .map((face) => {
          const [nx, , nz] = face.normalLocal;
          const rotZ = nx * sinTY + nz * cosTY;
          const rotX = nx * cosTY - nz * sinTY;
          const avgZ =
            (face.corners[0].z +
              face.corners[1].z +
              face.corners[2].z +
              face.corners[3].z) *
            0.25;
          return { face, rotZ, rotX, avgZ };
        })
        .filter((f) => f.rotZ > -0.05)
        .sort((a, b) => a.avgZ - b.avgZ);

      for (const { face, rotX } of visibleSides) {
        // Subtle directional shading: left-lit side slightly brighter than right-shaded side
        const faceColor = rotX < 0 ? box.fill : box.sideFill;
        drawQuad(face.corners, faceColor, 'rgba(255, 255, 255, 0.22)', 0.75);

        // Subtle shadow line under the overhanging gift lid
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.24)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(face.lidLine[0].x, face.lidLine[0].y);
        ctx.lineTo(face.lidLine[1].x, face.lidLine[1].y);
        ctx.stroke();

        // Crisp vertical satin ribbon strip down the middle of the face
        drawQuad(face.ribbon, box.ribbon, box.ribbonHighlight, 0.55);
      }

      // Slightly overhanging crisp top lid face (visible from gentle downward camera pitch)
      const lw = hw * 1.045;
      const lt0 = toScreen(-lw, -hh - 0.002, -lw);
      const lt1 = toScreen(lw, -hh - 0.002, -lw);
      const lt2 = toScreen(lw, -hh - 0.002, lw);
      const lt3 = toScreen(-lw, -hh - 0.002, lw);
      drawQuad([lt0, lt1, lt2, lt3], box.topFill, 'rgba(255, 255, 255, 0.35)', 0.9);

      // Crossed satin ribbons across the top lid
      drawQuad(
        [
          toScreen(-rw, -hh - 0.003, -lw),
          toScreen(rw, -hh - 0.003, -lw),
          toScreen(rw, -hh - 0.003, lw),
          toScreen(-rw, -hh - 0.003, lw),
        ],
        box.ribbon,
      );
      drawQuad(
        [
          toScreen(-lw, -hh - 0.003, -rw),
          toScreen(lw, -hh - 0.003, -rw),
          toScreen(lw, -hh - 0.003, rw),
          toScreen(-lw, -hh - 0.003, rw),
        ],
        box.ribbon,
      );

      // Sculpted twin-loop festive satin bow perched on top center of the gift lid
      const bowTop = toScreen(0, -hh - 0.005, 0);
      const bowS = Math.max(0.65, box.w * treeWidth * 0.28 * bowTop.scale);
      ctx.save();
      ctx.translate(bowTop.x, bowTop.y);

      // Left & right sculpted bow loops
      ctx.fillStyle = box.ribbon;
      ctx.strokeStyle = box.ribbonHighlight;
      ctx.lineWidth = 1.1;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-bowS * 0.95, -bowS * 1.05, -bowS * 1.55, -bowS * 0.15, -bowS * 0.2, 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(bowS * 0.95, -bowS * 1.05, bowS * 1.55, -bowS * 0.15, bowS * 0.2, 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tiny glossy center ribbon knot
      ctx.fillStyle = box.ribbonHighlight;
      ctx.beginPath();
      ctx.arc(0, -1, Math.max(2.1, bowS * 0.24), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore();
    };

    const scheduleNextFrame = () => {
      if (isDisposed || prefersReducedMotion) return;
      // Short yield after drawing lets software compositors stay responsive
      timerId = window.setTimeout(() => {
        if (!isDisposed) {
          rafId = window.requestAnimationFrame(draw);
        }
      }, 24);
    };

    const draw = (now: number) => {
      if (isDisposed) return;

      const dt = Math.max(0.001, Math.min(0.06, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      // Update 3D tree yaw smoothly (user inertia + gentle auto-rotation)
      if (!dragStateRef.current.active) {
        yawRef.current += yawVelocityRef.current * dt;
        // Ease velocity gently back toward serene idle rotation
        const targetSpin = 0.24 * autoSpinSpeedRef.current;
        yawVelocityRef.current += (targetSpin - yawVelocityRef.current) * 0.03;
      }

      // 1. Deep starry night sky + winter aurora wash
      ctx.fillStyle = cachedSky ?? '#07142b';
      ctx.fillRect(0, 0, width, height);
      if (cachedAurora) {
        ctx.fillStyle = cachedAurora;
        ctx.fillRect(0, 0, width, height);
      }

      // 1b. Silky Northern Lights (Aurora Borealis) curtains
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const auroraRibbons = [
        'rgba(52, 211, 153, 0.16)',
        'rgba(56, 189, 248, 0.13)',
        'rgba(167, 139, 250, 0.11)',
      ];
      for (let r = 0; r < auroraRibbons.length; r += 1) {
        const baseY = height * (0.09 + r * 0.055);
        const amp = 18 + r * 9;
        ctx.beginPath();
        ctx.moveTo(0, baseY);
        const segs = 12;
        for (let s = 0; s <= segs; s += 1) {
          const ax = (width * s) / segs;
          const wave =
            Math.sin(s * 0.62 + elapsed * (0.38 + r * 0.14) + r * 2.1) * amp;
          ctx.lineTo(ax, baseY + wave);
        }
        ctx.lineTo(width, baseY + 115);
        ctx.lineTo(0, baseY + 115);
        ctx.closePath();
        const ag = ctx.createLinearGradient(0, baseY - amp, 0, baseY + 115);
        ag.addColorStop(0, 'rgba(0,0,0,0)');
        ag.addColorStop(0.4, auroraRibbons[r]);
        ag.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ag;
        ctx.fill();
      }
      ctx.restore();

      // 2. Rich Multi-Depth Starry Night Sky (260 stars + 4-point cross sparkles)
      for (let i = 0; i < bgStars.length; i += 1) {
        const star = bgStars[i];
        const sx = star.nx * width;
        const sy = star.ny * height;
        const twinkle =
          0.32 + 0.68 * (0.5 + 0.5 * Math.sin(elapsed * star.speed + star.phase));
        ctx.globalAlpha = twinkle;

        if (star.cross) {
          const arm = star.r * (2.6 + twinkle * 1.4);
          ctx.strokeStyle = star.tint;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(sx - arm, sy);
          ctx.lineTo(sx + arm, sy);
          ctx.moveTo(sx, sy - arm);
          ctx.lineTo(sx, sy + arm);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          const c = star.r * 1.3;
          ctx.fillRect(sx - c * 0.5, sy - c * 0.5, c, c);
        } else {
          ctx.fillStyle = star.tint;
          const d = star.r * 1.9;
          ctx.fillRect(sx - star.r, sy - star.r, d, d);
        }
      }
      ctx.globalAlpha = 1;

      // 2b. Periodic Luminous Shooting Stars (Vệt sáng sao băng rơi lấp lánh trên bầu trời đêm)
      const spawnShootingStar = (staggerOffsetSec = 0) => {
        const fromLeft = Math.random() < 0.56;
        const speed = 340 + Math.random() * 210;
        const angle = (fromLeft ? 0.25 : Math.PI - 0.25) + (Math.random() - 0.5) * 0.2;
        const tints = ['#e0f2fe', '#fef08a', '#bae6fd', '#f5d0fe', '#ffffff'];
        shootingStars.push({
          startX: fromLeft
            ? width * (0.04 + Math.random() * 0.45)
            : width * (0.51 + Math.random() * 0.45),
          startY: height * (0.04 + Math.random() * 0.28),
          vx: Math.cos(angle) * speed,
          vy: Math.abs(Math.sin(angle)) * speed + 65,
          life: -staggerOffsetSec,
          maxLife: 1.25 + Math.random() * 0.55,
          tailSec: 0.32 + Math.random() * 0.14,
          thickness: 2.0 + Math.random() * 1.2,
          tint: tints[Math.floor(Math.random() * tints.length)],
        });
      };

      if (!prefersReducedMotion && elapsed >= nextShootingStarAt) {
        nextShootingStarAt = elapsed + 1.5 + Math.random() * 1.9;
        spawnShootingStar(0);
        // Occasionally unleash a poetic pair or mini-cascade of 2-3 shooting stars!
        if (Math.random() < 0.48) {
          spawnShootingStar(0.22 + Math.random() * 0.28);
          if (Math.random() < 0.3) {
            spawnShootingStar(0.5 + Math.random() * 0.3);
          }
        }
      }

      if (shootingStars.length > 0) {
        const nextShooting: ShootingStar[] = [];
        for (const st of shootingStars) {
          st.life += dt;
          if (st.life < 0) {
            nextShooting.push(st);
            continue;
          }
          if (st.life < st.maxLife) {
            const p = st.life / st.maxLife;
            const headX = st.startX + st.vx * st.life;
            const headY = st.startY + st.vy * st.life;
            const tailLife = Math.max(0, st.life - st.tailSec);
            const tailX = st.startX + st.vx * tailLife;
            const tailY = st.startY + st.vy * tailLife;
            const fade = Math.sin(p * Math.PI);

            ctx.save();
            // Outer soft glowing meteor streak
            const outerGrad = ctx.createLinearGradient(tailX, tailY, headX, headY);
            outerGrad.addColorStop(0, 'rgba(186, 230, 253, 0)');
            outerGrad.addColorStop(0.55, `rgba(186, 230, 253, ${(fade * 0.34).toFixed(3)})`);
            outerGrad.addColorStop(1, `rgba(255, 255, 255, ${(fade * 0.85).toFixed(3)})`);
            ctx.strokeStyle = outerGrad;
            ctx.lineWidth = st.thickness * 2.8;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(tailX, tailY);
            ctx.lineTo(headX, headY);
            ctx.stroke();

            // Crisp radiant pure-white inner streak core
            const coreGrad = ctx.createLinearGradient(tailX, tailY, headX, headY);
            coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
            coreGrad.addColorStop(0.45, `rgba(224, 242, 254, ${(fade * 0.65).toFixed(3)})`);
            coreGrad.addColorStop(1, `rgba(255, 255, 255, ${(fade * 0.98).toFixed(3)})`);
            ctx.strokeStyle = coreGrad;
            ctx.lineWidth = st.thickness;
            ctx.beginPath();
            ctx.moveTo(tailX, tailY);
            ctx.lineTo(headX, headY);
            ctx.stroke();

            // Luminous starlight meteor head + delicate 4-point star flare
            const headHaloR = 8 + st.thickness * 3.5;
            const headGrad = ctx.createRadialGradient(headX, headY, 0.5, headX, headY, headHaloR);
            headGrad.addColorStop(0, `rgba(255, 255, 255, ${(fade * 0.95).toFixed(3)})`);
            headGrad.addColorStop(0.35, `rgba(186, 230, 253, ${(fade * 0.45).toFixed(3)})`);
            headGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
            ctx.fillStyle = headGrad;
            ctx.beginPath();
            ctx.arc(headX, headY, headHaloR, 0, Math.PI * 2);
            ctx.fill();

            const flareArm = (4.5 + st.thickness * 1.8) * fade;
            ctx.strokeStyle = `rgba(255, 255, 255, ${(fade * 0.9).toFixed(3)})`;
            ctx.lineWidth = 1.0;
            ctx.beginPath();
            ctx.moveTo(headX - flareArm, headY);
            ctx.lineTo(headX + flareArm, headY);
            ctx.moveTo(headX, headY - flareArm);
            ctx.lineTo(headX, headY + flareArm);
            ctx.stroke();

            // Tiny shimmering stardust glints along the fading meteor tail
            ctx.fillStyle = st.tint;
            for (let k = 1; k <= 4; k += 1) {
              const frac = k * 0.19;
              const dx = headX + (tailX - headX) * frac + Math.sin(st.life * 28 + k * 2.1) * 2.2;
              const dy = headY + (tailY - headY) * frac + Math.cos(st.life * 24 + k * 1.7) * 2.2;
              ctx.globalAlpha = fade * (1 - frac) * 0.72;
              ctx.beginPath();
              ctx.arc(dx, dy, 0.9 + (1 - frac) * 0.9, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
            nextShooting.push(st);
          }
        }
        shootingStars = nextShooting;
      }

      // 2c. Cozy Distant Snowy Christmas Cottages along the far horizon
      drawDistantVillage(elapsed);

      // 3. Determine Santa Flight Pose if in 'santa' stage
      const currentStage = stageRef.current;
      let santaPose: ReturnType<typeof evaluateSantaFlight> | null = null;

      if (currentStage === 'santa') {
        if (santaStartRef.current === null) {
          santaStartRef.current = now;
        }
        const santaDuration = prefersReducedMotion ? 0.6 : 5.0;
        const santaProgress = Math.min(
          1,
          (now - santaStartRef.current) / (santaDuration * 1000),
        );
        santaPose = evaluateSantaFlight(santaProgress);

        // Emit golden stardust trail sparkles behind Santa's sleigh
        const sx = width * 0.5 + santaPose.nx * width;
        const sy = height * 0.5 + santaPose.ny * height;
        if (santaProgress < 0.92 && sleighSparkles.length < 110) {
          for (let k = 0; k < 3; k += 1) {
            sleighSparkles.push({
              x: sx - santaPose.facing * 52 * santaPose.scale + (Math.random() - 0.5) * 18,
              y: sy + (Math.random() - 0.5) * 14,
              vx: -santaPose.facing * (18 + Math.random() * 28),
              vy: 8 + Math.random() * 24,
              size: (1.8 + Math.random() * 2.2) * Math.max(0.45, santaPose.scale),
              life: 1.0,
              color: Math.random() < 0.7 ? '#fef08a' : '#bae6fd',
            });
          }
        }

        if (santaProgress >= 1 && !santaDoneEmittedRef.current) {
          santaDoneEmittedRef.current = true;
          onSantaCompleteRef.current();
        }
      } else {
        santaStartRef.current = null;
        santaDoneEmittedRef.current = false;
      }

      // Draw Santa BEHIND the tree during the distant back-loop half
      if (santaPose && !santaPose.inFront) {
        const sx = width * 0.5 + santaPose.nx * width;
        const sy = height * 0.5 + santaPose.ny * height;
        drawSantaAndReindeer(
          sx,
          sy,
          santaPose.scale * (width < 640 ? 0.65 : 0.95),
          santaPose.tilt,
          santaPose.facing,
          santaPose.alpha,
          elapsed,
        );
      }

      // 4. Tall 3D Rotatable Particle Christmas Tree + Wooden Trunk + 3D Orbiting Butterflies
      if (
        currentStage === 'tree' ||
        currentStage === 'santa' ||
        currentStage === 'card'
      ) {
        if (assemblyStartRef.current === null) {
          assemblyStartRef.current = now;
        }
        const assemblyElapsedSec = (now - assemblyStartRef.current) / 1000;
        const assemblyDuration = prefersReducedMotion ? 0.01 : 2.15;
        const progress = Math.min(1, assemblyElapsedSec / assemblyDuration);

        const {
          treeHeight,
          treeWidth,
          treeCenterX,
          treeCenterY,
          isMobile,
        } = cachedTreeMetrics;
        const yaw = yawRef.current;
        const pitch = pitchRef.current;

        // Cached soft luminous emerald-and-gold tree aura (fast bounded rect)
        if (cachedTreeAura && progress > 0.05) {
          ctx.globalAlpha = progress;
          ctx.fillStyle = cachedTreeAura;
          const auraR = treeHeight * 0.58;
          ctx.fillRect(
            treeCenterX - auraR,
            treeCenterY - auraR,
            auraR * 2,
            auraR * 2,
          );
          ctx.globalAlpha = 1;
        }

        // Sort 5 crisp 3D Gift Boxes by projected camera Z so back gifts sit behind the trunk and front gifts sit in front!
        const giftAlpha = progress > 0.5 ? Math.min(1, (progress - 0.5) / 0.38) : 0;
        const sortedGifts =
          giftAlpha > 0
            ? GIFT_BOXES_3D.map((box) => {
                const bx = Math.cos(box.angle) * box.dist;
                const bz = Math.sin(box.angle) * box.dist;
                const centerProj = projectTreePoint(bx, 0.435, bz, yaw, pitch);
                return { box, z: centerProj.z };
              }).sort((a, b) => a.z - b.z)
            : [];

        // Back-row 3D gift boxes (behind wooden trunk)
        for (const item of sortedGifts) {
          if (item.z < 0) {
            drawGiftBox3D(
              item.box,
              yaw,
              pitch,
              treeCenterX,
              treeCenterY,
              treeWidth,
              treeHeight,
              giftAlpha * 0.92,
            );
          }
        }

        // Compute 3D projected positions for attached Polaroid photos on the Christmas tree
        const activePhotos = photosRef.current;
        const photoAlpha = progress > 0.65 ? Math.min(1, (progress - 0.65) / 0.35) : 0;
        const projectedPhotos =
          photoAlpha > 0 && activePhotos.length > 0
            ? activePhotos
                .map((photo, idx) => {
                  const n = activePhotos.length;
                  const t = n === 1 ? 0.5 : idx / (n - 1);
                  const py = -0.22 + t * 0.44;
                  const coneR = (py + 0.52) * 0.42 + 0.06;
                  const angle = (idx * Math.PI * 2) / n + 0.35;
                  const px = Math.cos(angle) * coneR;
                  const pz = Math.sin(angle) * coneR;
                  const proj = projectTreePoint(px, py, pz, yaw, pitch);
                  const sx = treeCenterX + proj.x * treeWidth;
                  const sy = treeCenterY + proj.y * treeHeight;
                  const tilt =
                    (idx % 2 === 0 ? -0.075 : 0.075) +
                    Math.sin(elapsed * 1.4 + idx * 1.3) * 0.035;
                  return { photo, sx, sy, proj, tilt };
                })
                .sort((a, b) => a.proj.z - b.proj.z)
            : [];

        // Back-side Polaroid photos (orbiting behind the tree foliage)
        for (const item of projectedPhotos) {
          if (item.proj.z < -0.02) {
            drawPolaroidPhoto3D(
              item.photo,
              item.sx,
              item.sy,
              item.proj.scale * 0.86,
              item.tilt,
              photoAlpha * 0.52,
              false,
            );
          }
        }

        // Grounded 3D Wooden Tree Trunk Core ("gốc cây thông") nested naturally under the lowest pine tier
        if (progress > 0.45) {
          const trunkAlpha = Math.min(1, (progress - 0.45) / 0.4);
          const trunkTop = projectTreePoint(0, 0.315, 0, yaw, pitch);
          const trunkBot = projectTreePoint(0, 0.475, 0, yaw, pitch);
          const txTop = treeCenterX + trunkTop.x * treeWidth;
          const tyTop = treeCenterY + trunkTop.y * treeHeight;
          const txBot = treeCenterX + trunkBot.x * treeWidth;
          const tyBot = treeCenterY + trunkBot.y * treeHeight;
          const topHalfW = treeWidth * 0.036;
          const botHalfW = treeWidth * 0.068;

          ctx.save();
          ctx.globalAlpha = trunkAlpha * 0.92;

          // Subtle snow shadow anchoring the trunk & gifts
          ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
          ctx.beginPath();
          ctx.ellipse(txBot, tyBot + 3, treeWidth * 0.25, 10, 0, 0, Math.PI * 2);
          ctx.fill();

          // Warm shaded 3D wooden trunk silhouette tapering smoothly up into pine boughs
          const trunkGrad = ctx.createLinearGradient(
            txBot - botHalfW,
            tyTop,
            txBot + botHalfW,
            tyTop,
          );
          trunkGrad.addColorStop(0, '#3b1504');
          trunkGrad.addColorStop(0.32, '#854d0e');
          trunkGrad.addColorStop(0.68, '#713f12');
          trunkGrad.addColorStop(1, '#2f1103');
          ctx.fillStyle = trunkGrad;
          ctx.beginPath();
          ctx.moveTo(txTop - topHalfW, tyTop);
          ctx.lineTo(txTop + topHalfW, tyTop);
          ctx.quadraticCurveTo(txBot + topHalfW * 1.15, (tyTop + tyBot) * 0.6, txBot + botHalfW, tyBot);
          ctx.quadraticCurveTo(txBot, tyBot + 6, txBot - botHalfW, tyBot);
          ctx.quadraticCurveTo(txBot - topHalfW * 1.15, (tyTop + tyBot) * 0.6, txTop - topHalfW, tyTop);
          ctx.closePath();
          ctx.fill();

          // Soft dark pine canopy shadow over top of trunk so it nests organically under branches
          const canopyShadow = ctx.createLinearGradient(0, tyTop, 0, tyTop + (tyBot - tyTop) * 0.42);
          canopyShadow.addColorStop(0, 'rgba(4, 18, 28, 0.9)');
          canopyShadow.addColorStop(1, 'rgba(4, 18, 28, 0)');
          ctx.fillStyle = canopyShadow;
          ctx.fill();
          ctx.restore();
        }

        // Subtle 6-tier sculpted dark-spruce inner volume behind the 5,000+ bokeh particles
        // Eliminates hollow sky gaps and makes all 6 horizontal pine bough tiers unmistakably clear!
        if (progress > 0.35) {
          const coreAlpha = Math.min(1, (progress - 0.35) / 0.5);
          ctx.save();
          // Draw from bottom tier (5) up to top tier (0) so upper tiers naturally overlap lower recesses
          for (let tierIdx = 5; tierIdx >= 0; tierIdx -= 1) {
            const uTop = tierIdx / 6;
            const uBot = (tierIdx + 1) / 6;
            const yTopLocal = -0.46 + uTop * 0.775;
            const yBotLocal = -0.46 + uBot * 0.775 + (0.022 + tierIdx * 0.0038);
            const tierBaseRadius = 0.095 + (tierIdx / 5) * 0.365;
            const rTop = tierBaseRadius * (tierIdx === 0 ? 0.05 : 0.36);
            const rBot = tierBaseRadius * 1.07;

            // Symmetric cone silhouette stays camera-aligned at every 360° yaw rotation
            const pTopL = projectTreePoint(-rTop, yTopLocal, 0, 0, pitch);
            const pTopR = projectTreePoint(rTop, yTopLocal, 0, 0, pitch);
            const pBotL = projectTreePoint(-rBot, yBotLocal, 0, 0, pitch);
            const pBotR = projectTreePoint(rBot, yBotLocal, 0, 0, pitch);
            const pBotMid = projectTreePoint(0, yBotLocal + 0.014, rBot * 0.45, 0, pitch);

            const xTL = treeCenterX + pTopL.x * treeWidth;
            const yTL = treeCenterY + pTopL.y * treeHeight;
            const xTR = treeCenterX + pTopR.x * treeWidth;
            const yTR = treeCenterY + pTopR.y * treeHeight;
            const xBL = treeCenterX + pBotL.x * treeWidth;
            const yBL = treeCenterY + pBotL.y * treeHeight;
            const xBR = treeCenterX + pBotR.x * treeWidth;
            const yBR = treeCenterY + pBotR.y * treeHeight;
            const xBM = treeCenterX + pBotMid.x * treeWidth;
            const yBM = treeCenterY + pBotMid.y * treeHeight;

            // Dark shadow band tucked at top of tier -> rich evergreen body -> subtle luminous rim
            const tierGrad = ctx.createLinearGradient(0, yTL, 0, yBM);
            tierGrad.addColorStop(0, `rgba(2, 24, 24, ${(coreAlpha * 0.76).toFixed(3)})`);
            tierGrad.addColorStop(0.55, `rgba(6, 58, 46, ${(coreAlpha * 0.56).toFixed(3)})`);
            tierGrad.addColorStop(1, `rgba(16, 102, 74, ${(coreAlpha * 0.44).toFixed(3)})`);

            ctx.fillStyle = tierGrad;
            ctx.beginPath();
            ctx.moveTo(xTL, yTL);
            ctx.lineTo(xTR, yTR);
            ctx.quadraticCurveTo(xTR + (xBR - xTR) * 0.55, (yTR + yBR) * 0.54, xBR, yBR);
            // Gentle scalloped lower skirt curve across front of tier
            ctx.quadraticCurveTo(xBM + (xBR - xBM) * 0.5, yBM + 4, xBM, yBM);
            ctx.quadraticCurveTo(xBM + (xBL - xBM) * 0.5, yBM + 4, xBL, yBL);
            ctx.quadraticCurveTo(xTL + (xBL - xTL) * 0.55, (yTL + yBL) * 0.54, xTL, yTL);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        // Seamless soft golden radial halo + rotating light rays on top star
        if (progress > 0.55) {
          const starGlowAlpha = ((progress - 0.55) / 0.45) * 0.78;
          const projectedApex = projectTreePoint(0, -0.52, 0, yaw, pitch);
          const starX = treeCenterX + projectedApex.x * treeWidth;
          const starY = treeCenterY + projectedApex.y * treeHeight;

          const starHaloR = treeHeight * 0.145;
          const starGrad = ctx.createRadialGradient(starX, starY, 2, starX, starY, starHaloR);
          starGrad.addColorStop(0, `rgba(254, 249, 195, ${(starGlowAlpha * 0.65).toFixed(3)})`);
          starGrad.addColorStop(0.35, `rgba(253, 224, 71, ${(starGlowAlpha * 0.28).toFixed(3)})`);
          starGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = starGrad;
          ctx.beginPath();
          ctx.arc(starX, starY, starHaloR, 0, Math.PI * 2);
          ctx.fill();

          // Subtle rotating golden star cross rays
          ctx.save();
          ctx.translate(starX, starY);
          ctx.rotate(elapsed * 0.35);
          ctx.strokeStyle = `rgba(254, 249, 195, ${(starGlowAlpha * 0.68).toFixed(2)})`;
          ctx.lineWidth = 1.6;
          const rayLen = treeHeight * 0.075;
          ctx.beginPath();
          ctx.moveTo(-rayLen, 0);
          ctx.lineTo(rayLen, 0);
          ctx.moveTo(0, -rayLen);
          ctx.lineTo(0, rayLen);
          ctx.stroke();
          ctx.restore();
        }

        // Project all 3D butterflies to separate behind-tree vs in-front-of-tree passes
        const butterflyAlpha =
          progress > 0.72 ? Math.min(1, (progress - 0.72) / 0.28) : 0;
        const projectedButterflies =
          butterflyAlpha > 0
            ? butterflies.map((b) => {
                const angle = b.angleOffset + elapsed * b.orbitSpeed;
                const bx = Math.cos(angle) * b.orbitRadius;
                const bz = Math.sin(angle) * b.orbitRadius;
                const by =
                  b.baseY + Math.sin(elapsed * b.bobSpeed + b.angleOffset) * b.bobAmplitude;
                const proj = projectTreePoint(bx, by, bz, yaw, pitch);
                const sx = treeCenterX + proj.x * treeWidth;
                const sy = treeCenterY + proj.y * treeHeight;
                // Natural banking tilt along horizontal flight tangent
                const vxSign = -Math.sin(angle + yaw) * Math.sign(b.orbitSpeed);
                const bankAngle =
                  vxSign * 0.26 + Math.cos(elapsed * b.bobSpeed + b.angleOffset) * 0.12;

                // Emit delicate colorful fairy stardust behind fluttering butterflies
                if (!prefersReducedMotion && butterflyDust.length < 95 && Math.random() < 0.22) {
                  butterflyDust.push({
                    x: sx + (Math.random() - 0.5) * 10,
                    y: sy + (Math.random() - 0.5) * 8,
                    vx: (Math.random() - 0.5) * 16,
                    vy: 6 + Math.random() * 14,
                    size: (1.2 + Math.random() * 1.4) * (isMobile ? 0.75 : 1),
                    life: 1.0,
                    color: Math.random() < 0.55 ? b.tint : b.accentTint,
                  });
                }

                return { b, proj, sx, sy, bankAngle };
              })
            : [];

        // Butterflies currently behind the tree
        for (const item of projectedButterflies) {
          if (item.proj.z < 0) {
            drawButterfly(
              item.sx,
              item.sy,
              item.b.scale * item.proj.scale * (isMobile ? 0.72 : 1.0),
              elapsed * item.b.wingSpeed + item.b.angleOffset,
              item.b,
              item.bankAngle,
              butterflyAlpha * 0.82,
            );
          }
        }

        // Ultra-dense (~5,040) color-batched round sparkling bokeh 3D tree with front/back 3D lighting
        const specularGlints: Array<[number, number, number]> = [];
        for (let c = 0; c < colorBuckets.length; c += 1) {
          const [color, bucket] = colorBuckets[c];
          ctx.fillStyle = color;

          // Project this bucket once and split into back-side (dimmer) vs front-side (bright)
          const backDots: Array<[number, number, number]> = [];
          const frontDots: Array<[number, number, number]> = [];
          const haloDots: Array<[number, number, number]> = [];

          for (let i = 0; i < bucket.length; i += 1) {
            const p = bucket[i];
            const pos3d = evaluateParticlePosition3D(p, progress, elapsed);
            const proj = projectTreePoint(pos3d.x, pos3d.y, pos3d.z, yaw, pitch);
            const px = treeCenterX + proj.x * treeWidth;
            const py = treeCenterY + proj.y * treeHeight;
            const twinkle =
              0.72 + 0.28 * Math.sin(elapsed * p.twinkleSpeed + p.twinklePhase);
            const r =
              p.size *
              0.96 *
              cachedTreeMetrics.particleScale *
              proj.scale *
              (0.78 + 0.22 * twinkle);

            if (proj.z < -0.02) {
              backDots.push([px, py, r * 0.88]);
            } else {
              frontDots.push([px, py, r]);
              const isHighlight =
                p.role === 'star' ||
                p.role === 'garland' ||
                p.role === 'ornament' ||
                p.role === 'ribbon';
              if (isHighlight) {
                haloDots.push([px, py, r * (p.role === 'star' ? 2.4 : 2.05)]);
              }
              if (p.role === 'ornament' || p.role === 'star') {
                specularGlints.push([px, py, Math.max(0.85, r * 0.42)]);
              }
            }
          }

          // Pass 1: Dimmer back-side hemisphere particles for unmistakable 3D volume
          if (backDots.length > 0) {
            ctx.globalAlpha = 0.4;
            ctx.beginPath();
            for (let i = 0; i < backDots.length; i += 1) {
              const [px, py, r] = backDots[i];
              ctx.moveTo(px + r, py);
              ctx.arc(px, py, r, 0, Math.PI * 2);
            }
            ctx.fill();
          }

          // Pass 2: Soft outer glow halo for front-side stars, garlands, ornaments, and ribbons
          if (haloDots.length > 0) {
            ctx.globalAlpha = 0.22;
            ctx.beginPath();
            for (let i = 0; i < haloDots.length; i += 1) {
              const [px, py, hr] = haloDots[i];
              ctx.moveTo(px + hr, py);
              ctx.arc(px, py, hr, 0, Math.PI * 2);
            }
            ctx.fill();
          }

          // Pass 3: Bright crisp round bokeh cores on the front hemisphere
          if (frontDots.length > 0) {
            ctx.globalAlpha = 0.94;
            ctx.beginPath();
            for (let i = 0; i < frontDots.length; i += 1) {
              const [px, py, r] = frontDots[i];
              ctx.moveTo(px + r, py);
              ctx.arc(px, py, r, 0, Math.PI * 2);
            }
            ctx.fill();
          }
        }

        // Crisp round white specular glints on front-facing ornaments & apex star
        if (specularGlints.length > 0) {
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = 0.9;
          ctx.beginPath();
          for (let i = 0; i < specularGlints.length; i += 1) {
            const [gx, gy, gr] = specularGlints[i];
            ctx.moveTo(gx + gr, gy);
            ctx.arc(gx, gy, gr, 0, Math.PI * 2);
          }
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Front-row crisp 3D wrapped gift boxes resting right in front of the wooden trunk base
        for (const item of sortedGifts) {
          if (item.z >= 0) {
            drawGiftBox3D(
              item.box,
              yaw,
              pitch,
              treeCenterX,
              treeCenterY,
              treeWidth,
              treeHeight,
              giftAlpha,
            );
          }
        }

        // Delicate colorful fairy wing stardust trail drifting behind orbiting butterflies
        if (butterflyDust.length > 0) {
          const aliveDust: SleighSparkle[] = [];
          for (const d of butterflyDust) {
            d.life -= dt * 1.1;
            if (d.life > 0) {
              d.x += d.vx * dt;
              d.y += d.vy * dt;
              const dr = d.size * d.life;
              ctx.globalAlpha = d.life * 0.75;
              ctx.fillStyle = d.color;
              ctx.beginPath();
              ctx.arc(d.x, d.y, dr, 0, Math.PI * 2);
              ctx.fill();
              aliveDust.push(d);
            }
          }
          ctx.globalAlpha = 1;
          butterflyDust = aliveDust;
        }

        // Front-side Polaroid photos hanging on the tree branches (clickable!)
        const nextHitRects: PhotoHitRect[] = [];
        for (const item of projectedPhotos) {
          if (item.proj.z >= -0.02) {
            const bounds = drawPolaroidPhoto3D(
              item.photo,
              item.sx,
              item.sy,
              item.proj.scale * 1.04,
              item.tilt,
              photoAlpha * 0.98,
              true,
            );
            nextHitRects.push({
              photo: item.photo,
              cx: item.sx,
              cy: item.sy,
              halfW: bounds.halfW,
              halfH: bounds.halfH,
              z: item.proj.z,
            });
          }
        }
        photoHitRectsRef.current = nextHitRects.sort((a, b) => b.z - a.z);

        // Butterflies currently soaring in front of the tree
        for (const item of projectedButterflies) {
          if (item.proj.z >= 0) {
            drawButterfly(
              item.sx,
              item.sy,
              item.b.scale * item.proj.scale * (isMobile ? 0.78 : 1.08),
              elapsed * item.b.wingSpeed + item.b.angleOffset,
              item.b,
              item.bankAngle,
              butterflyAlpha,
            );
          }
        }
      } else {
        assemblyStartRef.current = null;
      }

      // 5. Render golden sleigh stardust trail sparkles
      if (sleighSparkles.length > 0) {
        const alive: SleighSparkle[] = [];
        for (const sp of sleighSparkles) {
          sp.life -= dt * 1.15;
          if (sp.life > 0) {
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            const r = sp.size * sp.life;
            ctx.globalAlpha = sp.life * 0.35;
            ctx.fillStyle = sp.color;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, r * 2.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = sp.life * 0.95;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(sp.x - r * 0.5, sp.y - r * 0.5, r, r);
            alive.push(sp);
          }
        }
        ctx.globalAlpha = 1;
        sleighSparkles = alive;
      }

      // Draw Santa IN FRONT of the tree during the grand foreground swoop!
      if (santaPose && santaPose.inFront) {
        const sx = width * 0.5 + santaPose.nx * width;
        const sy = height * 0.5 + santaPose.ny * height;
        const santaScaleBase = Math.max(0.5, Math.min(1.12, width / 960));
        drawSantaAndReindeer(
          sx,
          sy,
          santaPose.scale * santaScaleBase,
          santaPose.tilt,
          santaPose.facing,
          santaPose.alpha,
          elapsed,
        );
      }

      // 6. Falling Snowflakes across the night sky (fast single-path batched rendering)
      if (snowIntensityRef.current !== 'off' && flakes.length > 0) {
        if (!prefersReducedMotion) {
          windCurrent += (windTarget - windCurrent) * 0.04;
          stepSnowflakes(flakes, dt, elapsed, width, height, windCurrent);
        }
        ctx.fillStyle = '#f8faff';
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        for (let i = 0; i < flakes.length; i += 1) {
          const f = flakes[i];
          ctx.moveTo(f.x + f.radius, f.y);
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.globalAlpha = 1;

        // 6b. Detailed Rotating 6-Point Crystalline Snowflakes
        for (let i = 0; i < crystalFlakes.length; i += 1) {
          const cf = crystalFlakes[i];
          if (!prefersReducedMotion) {
            cf.y += cf.vy * dt;
            cf.x +=
              (windCurrent * 0.65 +
                Math.sin(elapsed * 1.15 + cf.swayPhase) * cf.swayAmp) *
              dt;
            cf.rotation += cf.rotSpeed * dt;
            if (cf.y > height + 20) {
              cf.y = -20;
              cf.x = Math.random() * width;
            }
            if (cf.x < -25) cf.x = width + 25;
            if (cf.x > width + 25) cf.x = -25;
          }
          drawCrystalSnowflake(cf);
        }
      }

      scheduleNextFrame();
    };

    let delayedResizeTimer1 = 0;
    let delayedResizeTimer2 = 0;
    const handleViewportResize = () => {
      resize();
      window.clearTimeout(delayedResizeTimer1);
      window.clearTimeout(delayedResizeTimer2);
      delayedResizeTimer1 = window.setTimeout(resize, 160);
      delayedResizeTimer2 = window.setTimeout(resize, 420);
    };

    resize();
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => resize())
        : null;
    resizeObserver?.observe(canvas);
    window.addEventListener('resize', handleViewportResize);
    window.addEventListener('orientationchange', handleViewportResize);
    window.visualViewport?.addEventListener('resize', handleViewportResize);
    window.addEventListener('mousemove', handlePointerMove, { passive: true });
    rafId = window.requestAnimationFrame(draw);

    return () => {
      isDisposed = true;
      resizeObserver?.disconnect();
      window.clearTimeout(delayedResizeTimer1);
      window.clearTimeout(delayedResizeTimer2);
      window.clearTimeout(timerId);
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleViewportResize);
      window.removeEventListener('orientationchange', handleViewportResize);
      window.visualViewport?.removeEventListener('resize', handleViewportResize);
      window.removeEventListener('mousemove', handlePointerMove);
    };
  }, [snowIntensity]);

  // Interactive 3D drag-to-rotate + tap-to-summon-Santa gesture handlers
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stage !== 'tree') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      movedDistance: 0,
    };
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.lastX;
    const dy = e.clientY - drag.lastY;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.movedDistance += Math.hypot(dx, dy);

    // Smoothly rotate the 3D tree around Y and subtly tilt X
    yawRef.current += dx * 0.011;
    yawVelocityRef.current = dx * 0.28;
    pitchRef.current = Math.max(-0.22, Math.min(0.32, pitchRef.current + dy * 0.004));
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    drag.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    // Short tap without dragging: first check if user tapped a Polaroid photo on the tree!
    if (drag.movedDistance < 10 && stage === 'tree') {
      const rect = e.currentTarget.getBoundingClientRect();
      const tapX = e.clientX - rect.left;
      const tapY = e.clientY - rect.top;
      for (const hit of photoHitRectsRef.current) {
        if (
          Math.abs(tapX - hit.cx) <= hit.halfW &&
          Math.abs(tapY - hit.cy) <= hit.halfH
        ) {
          onPhotoTapRef.current?.(hit.photo);
          return;
        }
      }
      onTreeTapRef.current();
    }
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        data-testid="winter-night-canvas"
        data-stage={stage}
        data-intensity={snowIntensity}
        aria-hidden="true"
        className="fixed inset-0 z-0 block h-full w-full"
      />

      {/* Interactive 3D Drag-to-Rotate + Tap-to-Open Tree Stage Surface */}
      {stage === 'tree' && (
        <div
          data-testid="rotatable-tree-surface"
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerUp}
          className="fixed inset-0 z-10 cursor-grab touch-none active:cursor-grabbing"
          aria-hidden="true"
        />
      )}

      {/* Smooth Curved White Snowy Hills at the Bottom (Extends cleanly through iOS safe-area) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 -bottom-1 z-10 w-full"
        style={{ height: 'calc(84px + env(safe-area-inset-bottom))' }}
      >
        <svg
          viewBox="0 0 1440 160"
          preserveAspectRatio="none"
          className="block h-full w-full"
        >
          <defs>
            <linearGradient id="snowHillBack" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dbeafe" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#bfdbfe" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="snowHillFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="68%" stopColor="#eef6ff" />
              <stop offset="100%" stopColor="#dbeafe" />
            </linearGradient>
          </defs>
          <path
            d="M0,78 C210,32 410,96 680,68 C950,40 1190,100 1440,54 L1440,160 L0,160 Z"
            fill="url(#snowHillBack)"
          />
          <path
            d="M0,88 C260,38 510,118 760,72 C1020,26 1240,94 1440,68 L1440,160 L0,160 Z"
            fill="url(#snowHillFront)"
          />
        </svg>
      </div>
    </>
  );
}
