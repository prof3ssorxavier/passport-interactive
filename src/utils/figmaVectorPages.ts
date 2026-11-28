import { I18N, type Language } from '@/constants/i18n';
import { COLORS } from '@/constants/tokens';

const INK_BURGUNDY = '#6B2133';
const INK_NAVY = '#25384F';
const INK_LABEL = '#587488';
const INK_TEAL = '#2E7C87';
const INK_TANGERINE = '#E06D2B';
const INK_GOLD = '#C8A04C';

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  focusYRatio = 0.25,
): void {
  const srcW = img.naturalWidth;
  const srcH = img.naturalHeight;
  const targetAspect = w / h;
  const cropW = Math.min(srcW, srcH * targetAspect);
  const cropH = Math.min(srcH, cropW / targetAspect);
  const cropX = (srcW - cropW) / 2;
  const cropY = Math.min(Math.max(0, srcH - cropH), srcH * focusYRatio);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, cropX, cropY, cropW, cropH, x, y, w, h);
  ctx.restore();
}

export function drawCottonPaperBase(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  spineOnLeft: boolean,
): void {
  ctx.fillStyle = COLORS.paperCream;
  ctx.fillRect(0, 0, w, h);

  // Subtle archival cotton paper warmth & soft spine-gutter ambient occlusion
  const gutterW = Math.round(w * 0.125);
  const g0 = spineOnLeft ? 0 : w;
  const g1 = spineOnLeft ? gutterW : w - gutterW;
  const grad = ctx.createLinearGradient(g0, 0, g1, 0);
  grad.addColorStop(0, 'rgba(34, 24, 18, 0.22)');
  grad.addColorStop(0.28, 'rgba(34, 24, 18, 0.08)');
  grad.addColorStop(1, 'rgba(34, 24, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(spineOnLeft ? 0 : w - gutterW, 0, gutterW, h);
}

function drawSecurityGuillocheWaves(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  tint = 'rgba(92, 140, 152, 0.22)',
): void {
  ctx.save();
  ctx.strokeStyle = tint;
  ctx.lineWidth = 1.2;
  const padX = Math.round(w * 0.062);
  const startY = Math.round(h * 0.055);
  const endY = Math.round(h * 0.945);
  const spacing = 22;

  for (let y = startY; y <= endY; y += spacing) {
    ctx.beginPath();
    const phase = (y / spacing) * 0.45;
    for (let x = padX; x <= w - padX; x += 16) {
      const t = (x - padX) / (w - padX * 2);
      const wy = y + Math.sin(t * Math.PI * 5 + phase) * 5.2 + Math.cos(t * Math.PI * 11 - phase) * 1.8;
      if (x === padX) {
        ctx.moveTo(x, wy);
      } else {
        ctx.lineTo(x, wy);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawCornerRosette(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = INK_TANGERINE;
  ctx.lineWidth = 2.2;
  ctx.fillStyle = COLORS.paperCream;

  // Outer stepped cross-rosette matching Figma corners
  ctx.beginPath();
  ctx.rect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = INK_BURGUNDY;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.lineTo(r, 0);
  ctx.moveTo(0, -r);
  ctx.lineTo(0, r);
  ctx.stroke();

  ctx.strokeStyle = INK_TANGERINE;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawBraidedBorder(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const m = Math.round(w * 0.048);
  const bw = w - m * 2;
  const bh = h - m * 2;
  const band = 18;

  ctx.save();
  // Outer & inner hairline rails
  ctx.strokeStyle = INK_BURGUNDY;
  ctx.lineWidth = 2.2;
  ctx.strokeRect(m, m, bw, bh);

  ctx.strokeStyle = INK_GOLD;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(m + band, m + band, bw - band * 2, bh - band * 2);

  // Intertwined horizontal braids (top & bottom)
  const drawHorizontalBraid = (yCenter: number) => {
    const cycles = 11;
    const x0 = m + band;
    const span = bw - band * 2;
    [
      { color: INK_BURGUNDY, phase: 0 },
      { color: INK_TANGERINE, phase: Math.PI },
    ].forEach(({ color, phase }) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i <= 160; i += 1) {
        const t = i / 160;
        const x = x0 + t * span;
        const y = yCenter + Math.sin(t * Math.PI * 2 * cycles + phase) * (band * 0.42);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });
  };

  // Intertwined vertical braids (left & right)
  const drawVerticalBraid = (xCenter: number) => {
    const cycles = 16;
    const y0 = m + band;
    const span = bh - band * 2;
    [
      { color: INK_BURGUNDY, phase: 0 },
      { color: INK_TANGERINE, phase: Math.PI },
    ].forEach(({ color, phase }) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i <= 220; i += 1) {
        const t = i / 220;
        const y = y0 + t * span;
        const x = xCenter + Math.sin(t * Math.PI * 2 * cycles + phase) * (band * 0.42);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });
  };

  drawHorizontalBraid(m + band / 2);
  drawHorizontalBraid(h - m - band / 2);
  drawVerticalBraid(m + band / 2);
  drawVerticalBraid(w - m - band / 2);

  // 4 Corner Rosettes
  const r = 22;
  drawCornerRosette(ctx, m + band / 2, m + band / 2, r);
  drawCornerRosette(ctx, w - m - band / 2, m + band / 2, r);
  drawCornerRosette(ctx, m + band / 2, h - m - band / 2, r);
  drawCornerRosette(ctx, w - m - band / 2, h - m - band / 2, r);

  ctx.restore();
}

/**
 * Geometric faceted origami hummingbird matching the user's Figma motif:
 * teal-blue body, navy outer wing, tangerine inner wing facets, slender beak & tail feathers.
 */
function drawOrigamiHummingbird(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  angleRad: number,
  flipX = false,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);
  if (flipX) {
    ctx.scale(-1, 1);
  }
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Slender beak pointing right-up
  ctx.strokeStyle = INK_TEAL;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(46, -18);
  ctx.lineTo(126, -34);
  ctx.stroke();

  // Tail feathers (bottom-left)
  ctx.strokeStyle = INK_TEAL;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(-40, 22);
  ctx.lineTo(-96, 68);
  ctx.moveTo(-34, 28);
  ctx.lineTo(-82, 80);
  ctx.moveTo(-26, 30);
  ctx.lineTo(-64, 84);
  ctx.stroke();

  // Geometric wing — outer navy facet
  ctx.strokeStyle = INK_NAVY;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-12, -14);
  ctx.lineTo(-78, -98);
  ctx.lineTo(-28, -82);
  ctx.lineTo(10, -24);
  ctx.closePath();
  ctx.stroke();

  // Geometric wing — inner tangerine facet
  ctx.strokeStyle = INK_TANGERINE;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-4, -18);
  ctx.lineTo(-32, -84);
  ctx.lineTo(14, -68);
  ctx.lineTo(14, -22);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-22, -62);
  ctx.lineTo(12, -48);
  ctx.stroke();

  // Faceted torso & head
  ctx.strokeStyle = INK_TEAL;
  ctx.fillStyle = 'rgba(247, 243, 232, 0.88)';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(-42, 22);
  ctx.lineTo(-10, -14);
  ctx.lineTo(28, -28);
  ctx.lineTo(48, -18);
  ctx.lineTo(36, 4);
  ctx.lineTo(-12, 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Eye dot
  ctx.fillStyle = INK_NAVY;
  ctx.beginPath();
  ctx.arc(32, -16, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCrestWatermark(
  ctx: CanvasRenderingContext2D,
  coatImg: HTMLImageElement | null,
  cx: number,
  cy: number,
  size: number,
  alpha = 0.22,
): void {
  if (!coatImg) return;
  const aspect = coatImg.naturalHeight / Math.max(1, coatImg.naturalWidth);
  const w = size;
  const h = Math.round(size * aspect);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(coatImg, cx - w / 2, cy - h / 2, w, h);
  ctx.restore();
}

/**
 * PAGE 01: High-DPI Vector Biodata & Dual Signature Page
 * Exact faithful layout of `01_bio_signature_page.png` with razor-sharp native vector typography.
 */
export function renderFigmaPage01Base(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  profileImg: HTMLImageElement | null,
  colorCoatImg: HTMLImageElement | null,
): void {
  drawCottonPaperBase(ctx, w, h, true);
  drawSecurityGuillocheWaves(ctx, w, h);
  drawBraidedBorder(ctx, w, h);

  // Coat of Arms security watermark behind biodata column
  drawCrestWatermark(ctx, colorCoatImg, Math.round(w * 0.7), Math.round(h * 0.39), 520, 0.22);

  // Header
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = INK_BURGUNDY;
  ctx.font = '700 44px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('REPUBLIC OF TANGERINES', w / 2, Math.round(h * 0.068));

  ctx.fillStyle = INK_NAVY;
  ctx.font = '600 22px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('PASSPORT  •  PASAPORTE  •  PASSAPORTE', w / 2, Math.round(h * 0.091));

  // Gold top rule
  ctx.strokeStyle = INK_GOLD;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(Math.round(w * 0.088), Math.round(h * 0.104));
  ctx.lineTo(Math.round(w * 0.912), Math.round(h * 0.104));
  ctx.stroke();
  ctx.restore();

  // Left Couple Photo Frame
  const px = Math.round(w * 0.095);
  const py = Math.round(h * 0.123);
  const pw = Math.round(w * 0.268);
  const ph = Math.round(h * 0.252);

  if (profileImg) {
    drawCoverImage(ctx, profileImg, px + 4, py + 4, pw - 8, ph - 8, 0.24);
  }
  ctx.save();
  ctx.strokeStyle = INK_BURGUNDY;
  ctx.lineWidth = 2.6;
  ctx.strokeRect(px, py, pw, ph);
  ctx.strokeStyle = INK_GOLD;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(px + 6, py + 6, pw - 12, ph - 12);
  ctx.restore();

  // Right Biodata Column — razor-sharp JetBrains Mono
  const colX = Math.round(w * 0.402);
  const drawField = (
    label: string,
    value: string,
    x: number,
    yRatio: number,
    valueColor = INK_NAVY,
    valueSize = 25,
  ) => {
    const y = Math.round(h * yRatio);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.fillStyle = INK_LABEL;
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillText(label, x, y);

    ctx.fillStyle = valueColor;
    ctx.font = `700 ${valueSize}px "JetBrains Mono", monospace`;
    ctx.fillText(value, x, y + 29);
    ctx.restore();
  };

  drawField('TYPE / TIPO', 'P', colX, 0.129);
  drawField('CODE / CÓDIGO', 'TNG', Math.round(w * 0.55), 0.129);
  drawField('PASSPORT NO. / N.º', 'MA060826', Math.round(w * 0.71), 0.129, INK_BURGUNDY);

  drawField('BEARERS / TITULARES', 'MARCOS & ALLISON', colX, 0.173);
  drawField('SURNAMES / APELLIDOS', 'XAVIER  &  ARDON SEGURA', colX, 0.217);
  drawField('NATIONALITY / NACIONALIDAD', 'CITIZENS OF TANGERINES (BRA / HND)', colX, 0.261, INK_NAVY, 23);
  drawField('DATE OF BIRTH / NACIMIENTO', '20 APR 2000  •  15 JAN 2002', colX, 0.305);
  drawField('PLACE OF BIRTH / LUGAR', 'CABO DE STO AGOSTINHO / DANLÍ, HONDURAS', colX, 0.349, INK_NAVY, 21);
  drawField('DATE OF ISSUE / EMISIÓN', '06 AUG 2026', colX, 0.393);
  drawField('DATE OF EXPIRY / CADUCIDAD', 'FOREVER / PARA TODA LA VIDA', colX, 0.437);
  drawField('AUTHORITY / AUTORIDAD', 'MINISTRY OF LOVE & TANGERINES', colX, 0.481);

  // Top-right origami hummingbird
  drawOrigamiHummingbird(ctx, Math.round(w * 0.85), Math.round(h * 0.145), 0.76, -0.55, true);

  // Gold divider above signature zone
  ctx.save();
  ctx.strokeStyle = INK_GOLD;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(Math.round(w * 0.088), Math.round(h * 0.525));
  ctx.lineTo(Math.round(w * 0.912), Math.round(h * 0.525));
  ctx.stroke();

  // Signature Section Label & Box
  ctx.fillStyle = INK_LABEL;
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText("HOLDERS' SIGNATURES / FIRMAS DE LOS TITULARES", Math.round(w * 0.092), Math.round(h * 0.544));

  const sigX = Math.round(w * 0.092);
  const sigY = Math.round(h * 0.552);
  const sigW = Math.round(w * 0.816);
  const sigH = Math.round(h * 0.114);

  ctx.fillStyle = 'rgba(255, 252, 245, 0.48)';
  ctx.fillRect(sigX, sigY, sigW, sigH);
  ctx.strokeStyle = INK_BURGUNDY;
  ctx.lineWidth = 2.4;
  ctx.strokeRect(sigX, sigY, sigW, sigH);

  // Center dashed divider between Marcos (left) & Allison (right)
  ctx.strokeStyle = 'rgba(107, 33, 51, 0.32)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(w / 2, sigY + 12);
  ctx.lineTo(w / 2, sigY + sigH - 12);
  ctx.stroke();
  ctx.setLineDash([]);

  // Subtle signature baselines & slot labels
  ctx.strokeStyle = 'rgba(37, 56, 79, 0.28)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(sigX + 34, sigY + sigH - 36);
  ctx.lineTo(w / 2 - 26, sigY + sigH - 36);
  ctx.moveTo(w / 2 + 26, sigY + sigH - 36);
  ctx.lineTo(sigX + sigW - 34, sigY + sigH - 36);
  ctx.stroke();

  ctx.fillStyle = 'rgba(88, 116, 136, 0.8)';
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText('MARCOS XAVIER', sigX + 36, sigY + sigH - 14);
  ctx.fillText('X  ALLISON ARDON', w / 2 + 28, sigY + sigH - 14);
  ctx.restore();

  // Bottom-left origami hummingbird
  drawOrigamiHummingbird(ctx, Math.round(w * 0.17), Math.round(h * 0.72), 0.78, -0.22, false);

  // MRZ Zone
  ctx.save();
  ctx.strokeStyle = 'rgba(37, 56, 79, 0.42)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(Math.round(w * 0.088), Math.round(h * 0.774));
  ctx.lineTo(Math.round(w * 0.912), Math.round(h * 0.774));
  ctx.stroke();

  ctx.fillStyle = INK_NAVY;
  ctx.textAlign = 'center';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.fillText('P<TNGXAVIER<<MARCOS<&<ARDON<SEGURA<<ALLISON<<', w / 2, Math.round(h * 0.812));
  ctx.fillText('MA060826<8TNG0004209F0201159<<<<<<06082026<02', w / 2, Math.round(h * 0.844));
  ctx.restore();
}

/**
 * PAGE 02: High-DPI Vector Guatemala Visa Page (Antigua Photo + Stamp Slot + Volcán de Agua)
 */
export function renderFigmaPage02Base(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  antiguaImg: HTMLImageElement | null,
): void {
  drawCottonPaperBase(ctx, w, h, false);
  drawSecurityGuillocheWaves(ctx, w, h);
  drawBraidedBorder(ctx, w, h);

  // Header
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = INK_NAVY;
  ctx.font = '700 26px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('VISAS  •  VISTOS  •  REPUBLIC OF TANGERINES', w / 2, Math.round(h * 0.068));

  ctx.textAlign = 'right';
  ctx.fillStyle = INK_BURGUNDY;
  ctx.font = '700 40px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('02', Math.round(w * 0.905), Math.round(h * 0.072));

  ctx.strokeStyle = INK_GOLD;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(Math.round(w * 0.088), Math.round(h * 0.084));
  ctx.lineTo(Math.round(w * 0.912), Math.round(h * 0.084));
  ctx.stroke();
  ctx.restore();

  // Top-left Antigua Guatemala Memory Photo Slot
  const ax = Math.round(w * 0.108);
  const ay = Math.round(h * 0.118);
  const aw = Math.round(w * 0.408);
  const ah = Math.round(h * 0.295);

  if (antiguaImg) {
    drawCoverImage(ctx, antiguaImg, ax + 3, ay + 3, aw - 6, ah - 6, 0.3);
  }
  ctx.save();
  ctx.strokeStyle = 'rgba(37, 56, 79, 0.48)';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(ax, ay, aw, ah);
  ctx.restore();

  // Top-right Immigration Stamp Frame (Guatemala IGM stamps draw over this area)
  const sx = Math.round(w * 0.556);
  const sy = Math.round(h * 0.144);
  const sw = Math.round(w * 0.34);
  const sh = Math.round(h * 0.195);

  ctx.save();
  ctx.strokeStyle = 'rgba(224, 109, 43, 0.55)';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(sx, sy, sw, sh);
  ctx.restore();

  // Geometric Volcán de Agua Illustration (bottom half)
  const peakX = w / 2;
  const peakY = Math.round(h * 0.635);
  const baseY = Math.round(h * 0.865);
  const leftBaseX = Math.round(w * 0.065);
  const rightBaseX = Math.round(w * 0.935);

  ctx.save();
  // Radiating teal ridge lines
  ctx.strokeStyle = 'rgba(46, 124, 135, 0.55)';
  ctx.lineWidth = 2.0;
  for (let i = -7; i <= 7; i += 1) {
    const frac = i / 7;
    const topX = peakX + frac * 38;
    const botX = peakX + frac * (w * 0.36);
    const ctrlX = peakX + frac * (w * 0.16);
    const ctrlY = (peakY + baseY) * 0.52;
    ctx.beginPath();
    ctx.moveTo(topX, peakY + 14);
    ctx.quadraticCurveTo(ctrlX, ctrlY, botX, baseY + 18);
    ctx.stroke();
  }

  // Main volcano crater & outer slopes
  ctx.strokeStyle = INK_NAVY;
  ctx.lineWidth = 4.2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(leftBaseX, baseY);
  ctx.lineTo(peakX - 30, peakY);
  ctx.lineTo(peakX, peakY + 14);
  ctx.lineTo(peakX + 30, peakY);
  ctx.lineTo(rightBaseX, baseY);
  ctx.stroke();

  // Twin golden mist clouds drifting across volcano flank
  ctx.strokeStyle = 'rgba(200, 160, 76, 0.82)';
  ctx.lineWidth = 3.0;
  [0.742, 0.761].forEach((yr, idx) => {
    const cy = Math.round(h * yr);
    ctx.beginPath();
    for (let x = Math.round(w * 0.255); x <= Math.round(w * 0.745); x += 14) {
      const t = (x - w * 0.255) / (w * 0.49);
      const wy = cy + Math.sin(t * Math.PI * 5 + idx * 0.8) * 7;
      if (x === Math.round(w * 0.255)) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  });

  // Two facing origami hummingbirds hovering above Volcán de Agua
  drawOrigamiHummingbird(ctx, Math.round(w * 0.26), Math.round(h * 0.595), 0.82, 0.04, false);
  drawOrigamiHummingbird(ctx, Math.round(w * 0.74), Math.round(h * 0.578), 0.82, -0.04, true);

  // Bottom Caption
  ctx.textAlign = 'center';
  ctx.fillStyle = INK_NAVY;
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText('VOLCÁN DE AGUA  •  ANTIGUA GUATEMALA  •  FIRST ENCOUNTER (OCT 2026)', w / 2, Math.round(h * 0.896));
  ctx.restore();
}

/**
 * PAGE 03: High-DPI Vector Santo Domingo Visa Page (Concentric Gold Rosette + Hummingbirds + Ocean Waves)
 */
export function renderFigmaPage03Base(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  sdqStamp: HTMLImageElement | null,
): void {
  drawCottonPaperBase(ctx, w, h, true);
  drawSecurityGuillocheWaves(ctx, w, h, 'rgba(110, 128, 146, 0.22)');
  drawBraidedBorder(ctx, w, h);

  // Header
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = INK_BURGUNDY;
  ctx.font = '700 40px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('03', Math.round(w * 0.095), Math.round(h * 0.072));

  ctx.textAlign = 'center';
  ctx.fillStyle = INK_NAVY;
  ctx.font = '700 26px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('VISAS  •  VISTOS  •  REPUBLIC OF TANGERINES', w / 2, Math.round(h * 0.068));

  ctx.strokeStyle = INK_GOLD;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(Math.round(w * 0.088), Math.round(h * 0.084));
  ctx.lineTo(Math.round(w * 0.912), Math.round(h * 0.084));
  ctx.stroke();
  ctx.restore();

  // Concentric Golden Wavy Security Rosette
  const rcx = w / 2;
  const rcy = Math.round(h * 0.495);
  ctx.save();
  for (let ring = 0; ring < 9; ring += 1) {
    const baseR = 115 + ring * 38;
    const amp = 7 + ring * 0.7;
    const lobes = 16;
    ctx.strokeStyle = `rgba(200, 160, 76, ${0.42 - ring * 0.025})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let step = 0; step <= 240; step += 1) {
      const a = (step / 240) * Math.PI * 2;
      const rad = baseR + Math.sin(a * lobes + ring * 0.5) * amp;
      const x = rcx + Math.cos(a) * rad;
      const y = rcy + Math.sin(a) * rad;
      if (step === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();

  // Two dancing origami hummingbirds inside the golden rosette
  drawOrigamiHummingbird(ctx, Math.round(w * 0.375), Math.round(h * 0.455), 0.84, 0.02, false);
  drawOrigamiHummingbird(ctx, Math.round(w * 0.625), Math.round(h * 0.515), 0.84, -0.02, false);

  // Santo Domingo Residency Stamp in upper-right area
  if (sdqStamp) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.translate(Math.round(w * 0.7), Math.round(h * 0.23));
    ctx.rotate(0.08);
    ctx.globalAlpha = 0.82;
    ctx.drawImage(sdqStamp, -185, -185, 370, 370);
    ctx.restore();
  }

  // 4 Layered Caribbean Ocean Waves at bottom
  ctx.save();
  const waveColors = [
    'rgba(37, 56, 79, 0.82)',
    'rgba(52, 82, 108, 0.72)',
    'rgba(74, 114, 136, 0.62)',
    'rgba(98, 140, 158, 0.52)',
  ];
  waveColors.forEach((col, idx) => {
    const wy = Math.round(h * (0.792 + idx * 0.022));
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.8 - idx * 0.3;
    ctx.beginPath();
    for (let x = Math.round(w * 0.088); x <= Math.round(w * 0.912); x += 14) {
      const t = (x - w * 0.088) / (w * 0.824);
      const y = wy + Math.sin(t * Math.PI * 5.2 + idx * 0.9) * (14 - idx * 1.4);
      if (x === Math.round(w * 0.088)) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  });

  // Bottom Caption
  ctx.textAlign = 'center';
  ctx.fillStyle = INK_NAVY;
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText('SANTO DOMINGO  •  NUEVO HOGAR  •  VIP PASSENGERS ON BOARD', w / 2, Math.round(h * 0.896));
  ctx.restore();
}

/**
 * PAGE 04: High-DPI Vector Diplomatic Love Letter ("PARA VIDA") with localized PT / ES text
 */
export function renderFigmaPage04(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  colorCoatImg: HTMLImageElement | null,
  language: Language,
): void {
  const t = I18N[language];
  drawCottonPaperBase(ctx, w, h, true);
  drawSecurityGuillocheWaves(ctx, w, h, 'rgba(110, 128, 146, 0.2)');
  drawBraidedBorder(ctx, w, h);

  // Coat of Arms security watermark centered behind the letter
  drawCrestWatermark(ctx, colorCoatImg, w / 2, Math.round(h * 0.465), 560, 0.2);

  // Header
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = INK_NAVY;
  ctx.font = '700 26px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('OFFICIAL OBSERVATIONS  •  NOTA DIPLOMÁTICA', w / 2, Math.round(h * 0.068));

  ctx.textAlign = 'right';
  ctx.fillStyle = INK_BURGUNDY;
  ctx.font = '700 40px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('04', Math.round(w * 0.905), Math.round(h * 0.072));

  ctx.strokeStyle = INK_GOLD;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(Math.round(w * 0.088), Math.round(h * 0.084));
  ctx.lineTo(Math.round(w * 0.912), Math.round(h * 0.084));
  ctx.stroke();

  // Title & Motto flanked by two origami hummingbirds
  ctx.textAlign = 'center';
  ctx.fillStyle = INK_BURGUNDY;
  ctx.font = '700 48px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('PARA VIDA', w / 2, Math.round(h * 0.138));

  ctx.fillStyle = INK_LABEL;
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('DULCEDO IN UNITATE, VIGOR IN LIBERTATE', w / 2, Math.round(h * 0.161));
  ctx.restore();

  drawOrigamiHummingbird(ctx, Math.round(w * 0.175), Math.round(h * 0.14), 0.72, -0.05, false);
  drawOrigamiHummingbird(ctx, Math.round(w * 0.825), Math.round(h * 0.14), 0.72, 0.05, true);

  // 15 Crisp Dotted Writing Lines
  const lineStartX = Math.round(w * 0.118);
  const lineEndX = Math.round(w * 0.882);
  const firstLineY = Math.round(h * 0.214);
  const lineStep = Math.round(h * 0.039);

  ctx.save();
  ctx.strokeStyle = 'rgba(88, 116, 136, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([5, 7]);
  for (let i = 0; i < 15; i += 1) {
    const ly = firstLineY + i * lineStep;
    ctx.beginPath();
    ctx.moveTo(lineStartX, ly);
    ctx.lineTo(lineEndX, ly);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Render Localized PT / ES Love Letter in rich fountain-pen blue Caveat ink
  const letter = t.diplomaticLetter;
  ctx.fillStyle = '#182C4E';
  ctx.textAlign = 'left';
  ctx.font = '600 44px "Caveat", cursive';
  ctx.fillText(letter.greeting, lineStartX + 8, firstLineY - 8);

  ctx.font = '500 38px "Caveat", cursive';
  let cursorLine = 2;
  const maxTextW = lineEndX - lineStartX - 16;

  letter.lines.forEach((paragraph) => {
    const words = paragraph.split(' ');
    let current = '';
    words.forEach((word) => {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width > maxTextW && current) {
        if (cursorLine < 14) {
          ctx.fillText(current, lineStartX + 8, firstLineY + cursorLine * lineStep - 8);
        }
        cursorLine += 1;
        current = word;
      } else {
        current = candidate;
      }
    });
    if (current && cursorLine < 14) {
      ctx.fillText(current, lineStartX + 8, firstLineY + cursorLine * lineStep - 8);
      cursorLine += 1;
    }
    cursorLine += 1; // gentle breathing line between paragraphs
  });

  // Bottom-left Signature Line & Localized Closing
  const sigY = Math.round(h * 0.882);
  ctx.fillStyle = '#182C4E';
  ctx.font = '600 46px "Caveat", cursive';
  ctx.fillText('Marcos Xavier', lineStartX + 18, sigY - 14);

  ctx.strokeStyle = INK_NAVY;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(lineStartX, sigY);
  ctx.lineTo(Math.round(w * 0.49), sigY);
  ctx.stroke();

  ctx.fillStyle = INK_NAVY;
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText(letter.closing.toUpperCase(), lineStartX, sigY + 26);

  // Bottom-right Circular Diplomatic Gold Seal
  const sealX = Math.round(w * 0.79);
  const sealY = Math.round(h * 0.865);
  ctx.strokeStyle = INK_GOLD;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(sealX, sealY, 70, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = INK_BURGUNDY;
  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillText('REPUBLIC OF', sealX, sealY - 14);
  ctx.fillText('TANGERINES', sealX, sealY + 8);
  ctx.fillStyle = INK_NAVY;
  ctx.font = '600 15px "JetBrains Mono", monospace';
  ctx.fillText('06 • 08 • 2026', sealX, sealY + 32);
  ctx.restore();
}
