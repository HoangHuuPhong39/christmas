import type { CardDraft } from '../types/christmas';
import { generateTreeParticles, projectTreePoint } from './treeParticles';

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i += 1) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

/**
 * Exports a 1200x1600 starry midnight Christmas greeting card featuring the 3D
 * sparkling particle tree and dark-emerald gold-framed greeting card as PNG.
 */
export async function exportCardAsPng(draft: CardDraft): Promise<void> {
  const width = 1200;
  const height = 1600;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Trình duyệt không hỗ trợ xuất ảnh.');
  }

  // Deep starry sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#030814');
  sky.addColorStop(0.55, '#07142b');
  sky.addColorStop(1, '#12294a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Starry sky + snowfall speckles
  for (let i = 0; i < 190; i += 1) {
    const x = ((i * 197 + 31) % width) + 4;
    const y = ((i * 313 + 17) % (height - 200)) + 12;
    const r = 1.0 + (i % 4) * 0.8;
    ctx.fillStyle = `rgba(248,250,255,${0.25 + (i % 5) * 0.14})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3D Projected Sparkling Particle Tree
  const particles = generateTreeParticles(20261224);
  const treeCenterX = width / 2;
  const treeCenterY = 465;
  const treeW = 540;
  const treeH = 600;

  const aura = ctx.createRadialGradient(
    treeCenterX,
    treeCenterY,
    20,
    treeCenterX,
    treeCenterY,
    360,
  );
  aura.addColorStop(0, 'rgba(74, 222, 128, 0.25)');
  aura.addColorStop(1, 'rgba(3, 8, 20, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, width, 860);

  for (const p of particles) {
    const proj = projectTreePoint(p.targetX, p.targetY, p.targetZ, 0.35, 0.08);
    const px = treeCenterX + proj.x * treeW;
    const py = treeCenterY + proj.y * treeH;
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0.4, Math.min(1, 0.72 + proj.z * 0.5));
    ctx.beginPath();
    ctx.arc(px, py, p.size * 1.15 * proj.scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Curved snow hill at bottom
  ctx.fillStyle = '#eef6ff';
  ctx.beginPath();
  ctx.moveTo(0, height - 120);
  ctx.bezierCurveTo(320, height - 180, 620, height - 70, 920, height - 135);
  ctx.bezierCurveTo(1080, height - 165, 1150, height - 120, width, height - 130);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  // Dark evergreen gold-bordered greeting box
  const boxX = 110;
  const boxY = 820;
  const boxW = width - 220;
  const boxH = 610;
  const radius = 32;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, radius);
  ctx.fillStyle = 'rgba(11, 35, 24, 0.94)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(216, 204, 143, 0.65)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Headline
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f6ee9e';
  ctx.font = '700 54px "Quicksand", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(draft.headline.trim() || 'Chào Công Chúa', width / 2, boxY + 110);

  // Message
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f3f7f4';
  ctx.font = '500 32px "Quicksand", "Plus Jakarta Sans", sans-serif';
  const lines = wrapTextLines(ctx, draft.message.trim(), boxW - 140);
  let y = boxY + 200;
  for (const line of lines.slice(0, 7)) {
    ctx.fillText(line, boxX + 70, y);
    y += 50;
  }

  // Sender sign-off
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f6ee9e';
  ctx.font = '600 30px "Quicksand", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`— ${draft.sender.trim() || 'Người gửi'}`, boxX + boxW - 70, boxY + boxH - 60);

  const slug = (draft.recipient.trim() || 'giang-sinh')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '');
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `thiep-noel-${slug || 'giang-sinh'}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
