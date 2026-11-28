import * as THREE from 'three';
import { I18N, type Language } from '@/constants/i18n';
import { COLORS, PASSPORT_ID } from '@/constants/tokens';
import type { DualSignatures, PassportTextures } from '@/types/passport';
import { assetUrl } from '@/utils/assetUrl';
import {
  renderFigmaPage01Base,
  renderFigmaPage02Base,
  renderFigmaPage03Base,
  renderFigmaPage04,
} from '@/utils/figmaVectorPages';

// High-DPI canvas matching exact ISO ID-3 ratio (2.2 / 3.125 = 0.704)
const TEX_WIDTH = 1280;
const TEX_HEIGHT = 1818;

function createCanvas(w = TEX_WIDTH, h = TEX_HEIGHT): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context for passport texture');
  }
  return [canvas, ctx];
}

function toTexture(canvas: HTMLCanvasElement, isColor = true): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = 16;
  texture.needsUpdate = true;
  return texture;
}

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * Checks `public/pages/<name>.png` for user-designed custom artwork (Figma/Canva/Photoshop).
 * Returns the loaded image if present, or null to fall back cleanly to built-in pages.
 */
function loadCustomPage(name: string): Promise<HTMLImageElement | null> {
  return loadImage(assetUrl(`pages/${name}.png`));
}

/**
 * Builds PBR maps (metalness, roughness, clearcoat, normal) from a user-supplied custom `cover.png`
 * by automatically detecting warm gold-foil pixels so custom covers still gleam in 3D!
 */
function buildCustomCoverTextures(customCoverImg: HTMLImageElement): {
  coverFront: THREE.CanvasTexture;
  coverMetalness: THREE.CanvasTexture;
  coverRoughness: THREE.CanvasTexture;
  coverNormal: THREE.CanvasTexture;
  coverClearcoat: THREE.CanvasTexture;
} {
  const [canvas, ctx] = createCanvas();
  ctx.drawImage(customCoverImg, 0, 0, TEX_WIDTH, TEX_HEIGHT);

  const [, smallCtx] = createCanvas(512, 728);
  smallCtx.drawImage(customCoverImg, 0, 0, 512, 728);
  const src = smallCtx.getImageData(0, 0, 512, 728).data;

  const [metalC, metalCtx] = createCanvas(512, 728);
  const [roughC, roughCtx] = createCanvas(512, 728);
  const [clearC, clearCtx] = createCanvas(512, 728);
  const [bumpC, bumpCtx] = createCanvas(512, 728);

  const metalData = metalCtx.createImageData(512, 728);
  const roughData = roughCtx.createImageData(512, 728);
  const clearData = clearCtx.createImageData(512, 728);
  const bumpData = bumpCtx.createImageData(512, 728);

  let seed = 42069;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < src.length; i += 4) {
    const r = src[i] ?? 0;
    const g = src[i + 1] ?? 0;
    const b = src[i + 2] ?? 0;

    // Detect warm metallic gold pixels (high R & G, noticeably lower B)
    const isGold = r > 155 && g > 120 && r - b > 55 && g - b > 30;
    const grain = (rand() - 0.5) * 36;

    const m = isGold ? 185 : 18;
    const ro = isGold ? 52 : 196;
    const cl = isGold ? 245 : 22;
    const bp = isGold ? 40 : Math.max(0, Math.min(255, Math.round(128 + grain)));

    metalData.data[i] = metalData.data[i + 1] = metalData.data[i + 2] = m;
    metalData.data[i + 3] = 255;

    roughData.data[i] = roughData.data[i + 1] = roughData.data[i + 2] = ro;
    roughData.data[i + 3] = 255;

    clearData.data[i] = clearData.data[i + 1] = clearData.data[i + 2] = cl;
    clearData.data[i + 3] = 255;

    bumpData.data[i] = bumpData.data[i + 1] = bumpData.data[i + 2] = bp;
    bumpData.data[i + 3] = 255;
  }

  metalCtx.putImageData(metalData, 0, 0);
  roughCtx.putImageData(roughData, 0, 0);
  clearCtx.putImageData(clearData, 0, 0);
  bumpCtx.putImageData(bumpData, 0, 0);

  return {
    coverFront: toTexture(canvas, true),
    coverMetalness: toTexture(metalC, false),
    coverRoughness: toTexture(roughC, false),
    coverNormal: heightCanvasToNormalTexture(bumpC, 1.9),
    coverClearcoat: toTexture(clearC, false),
  };
}

function customImageToPageTexture(
  img: HTMLImageElement,
  spineOnLeft: boolean,
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas();
  drawWarmPaperSubstrate(ctx, spineOnLeft);
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(img, 0, 0, TEX_WIDTH, TEX_HEIGHT);
  ctx.restore();
  return toTexture(canvas, true);
}

/**
 * Draws a warm matte archival cotton-paper substrate + subtle spine gutter shadow
 * so white-background Figma exports blend organically as real physical passport paper!
 */
function drawWarmPaperSubstrate(ctx: CanvasRenderingContext2D, spineOnLeft: boolean): void {
  ctx.fillStyle = COLORS.paperCream;
  ctx.fillRect(0, 0, TEX_WIDTH, TEX_HEIGHT);

  const gutterW = 165;
  const g0 = spineOnLeft ? 0 : TEX_WIDTH;
  const g1 = spineOnLeft ? gutterW : TEX_WIDTH - gutterW;
  const grad = ctx.createLinearGradient(g0, 0, g1, 0);
  grad.addColorStop(0, 'rgba(34, 24, 18, 0.22)');
  grad.addColorStop(0.28, 'rgba(34, 24, 18, 0.08)');
  grad.addColorStop(1, 'rgba(34, 24, 18, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(spineOnLeft ? 0 : TEX_WIDTH - gutterW, 0, gutterW, TEX_HEIGHT);
}

/**
 * Blends a real photographed Poly Haven leather tangent-space normal map with our
 * debossed/embossed gold-foil & hinge-crease height map for photorealistic passport leather!
 */
function blendLeatherAndFoilNormals(
  leatherNorImg: HTMLImageElement | null,
  foilBumpCanvas: HTMLCanvasElement,
): THREE.CanvasTexture {
  const w = 768;
  const h = 1090;
  const [bumpSmall, bumpSmallCtx] = createCanvas(w, h);
  bumpSmallCtx.drawImage(foilBumpCanvas, 0, 0, w, h);

  if (!leatherNorImg) {
    return heightCanvasToNormalTexture(bumpSmall, 2.2);
  }

  const [outC, outCtx] = createCanvas(w, h);
  // Tile photographed leather normal map finely across cover (2x3)
  const tileW = w / 2;
  const tileH = h / 3;
  for (let ty = 0; ty < 3; ty += 1) {
    for (let tx = 0; tx < 2; tx += 1) {
      outCtx.drawImage(leatherNorImg, tx * tileW, ty * tileH, tileW, tileH);
    }
  }

  const leatherData = outCtx.getImageData(0, 0, w, h);
  const bumpData = bumpSmallCtx.getImageData(0, 0, w, h).data;
  const dst = leatherData.data;

  const sampleBump = (x: number, y: number): number => {
    const cx = Math.max(0, Math.min(w - 1, x));
    const cy = Math.max(0, Math.min(h - 1, y));
    return (bumpData[(cy * w + cx) * 4] ?? 128) / 255;
  };

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const idx = (y * w + x) * 4;
      // Base photographed leather tangent normal
      const lx = ((dst[idx] ?? 128) / 255) * 2 - 1;
      const ly = ((dst[idx + 1] ?? 128) / 255) * 2 - 1;
      const lz = ((dst[idx + 2] ?? 255) / 255) * 2 - 1;

      // Sobel gradient of debossed gold foil & spine hinge groove
      const dx = (sampleBump(x + 1, y) - sampleBump(x - 1, y)) * 2.4;
      const dy = (sampleBump(x, y + 1) - sampleBump(x, y - 1)) * 2.4;

      // Reoriented / whiteout normal blend
      const nx = lx * 0.72 - dx;
      const ny = ly * 0.72 - dy;
      const nz = Math.max(0.15, lz);
      const len = Math.hypot(nx, ny, nz) || 1;

      dst[idx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(leatherData, 0, 0);
  return toTexture(outC, false);
}

/**
 * Builds a razor-sharp 1280×1818 diplomatic burgundy leather cover matching the user's Figma cover
 * (`PASSPORT` + high-res gold coat of arms + `Republic of Tangerines` + gold biometric chip),
 * backed by real photographed CC0 Poly Haven leather normal & roughness maps.
 */
function buildFigmaBurgundyCoverTextures(
  goldCoatImg: HTMLImageElement | null,
  leatherNorImg: HTMLImageElement | null,
  leatherRoughImg: HTMLImageElement | null,
): {
  coverFront: THREE.CanvasTexture;
  coverMetalness: THREE.CanvasTexture;
  coverRoughness: THREE.CanvasTexture;
  coverNormal: THREE.CanvasTexture;
  coverClearcoat: THREE.CanvasTexture;
} {
  const [canvas, ctx] = createCanvas();
  const [metalCanvas, metalCtx] = createCanvas();
  const [roughCanvas, roughCtx] = createCanvas();
  const [bumpCanvas, bumpCtx] = createCanvas();
  const [clearcoatCanvas, clearcoatCtx] = createCanvas();

  // Rich diplomatic burgundy leather base (#5E1B29)
  ctx.fillStyle = COLORS.leatherNavy;
  ctx.fillRect(0, 0, TEX_WIDTH, TEX_HEIGHT);

  const vignette = ctx.createRadialGradient(
    TEX_WIDTH * 0.5,
    TEX_HEIGHT * 0.45,
    TEX_WIDTH * 0.14,
    TEX_WIDTH * 0.5,
    TEX_HEIGHT * 0.5,
    TEX_HEIGHT * 0.78,
  );
  vignette.addColorStop(0, 'rgba(255, 255, 255, 0.045)');
  vignette.addColorStop(1, 'rgba(18, 4, 8, 0.36)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, TEX_WIDTH, TEX_HEIGHT);

  const spineCrease = ctx.createLinearGradient(0, 0, 86, 0);
  spineCrease.addColorStop(0, 'rgba(0,0,0,0.38)');
  spineCrease.addColorStop(0.45, 'rgba(255,255,255,0.05)');
  spineCrease.addColorStop(0.72, 'rgba(0,0,0,0.18)');
  spineCrease.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spineCrease;
  ctx.fillRect(0, 0, 86, TEX_HEIGHT);

  metalCtx.fillStyle = '#0e0e0e';
  metalCtx.fillRect(0, 0, TEX_WIDTH, TEX_HEIGHT);

  // Tile photographed leather roughness map for authentic matte-satin grain variation
  if (leatherRoughImg) {
    const rTileW = TEX_WIDTH / 2;
    const rTileH = TEX_HEIGHT / 3;
    for (let ty = 0; ty < 3; ty += 1) {
      for (let tx = 0; tx < 2; tx += 1) {
        roughCtx.drawImage(leatherRoughImg, tx * rTileW, ty * rTileH, rTileW, rTileH);
      }
    }
    // Gently lift roughness toward authentic bookbinding leather range (~0.62-0.78)
    roughCtx.fillStyle = 'rgba(210, 210, 210, 0.32)';
    roughCtx.fillRect(0, 0, TEX_WIDTH, TEX_HEIGHT);
  } else {
    roughCtx.fillStyle = '#c4c4c4';
    roughCtx.fillRect(0, 0, TEX_WIDTH, TEX_HEIGHT);
  }

  bumpCtx.fillStyle = '#808080';
  bumpCtx.fillRect(0, 0, TEX_WIDTH, TEX_HEIGHT);
  clearcoatCtx.fillStyle = '#181818';
  clearcoatCtx.fillRect(0, 0, TEX_WIDTH, TEX_HEIGHT);

  // Subtle leather tonal variation + debossed spine hinge groove
  let seed = 42069;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 14000; i += 1) {
    const x = rand() * TEX_WIDTH;
    const y = rand() * TEX_HEIGHT;
    const r = 1.0 + rand() * 2.2;
    const bright = rand() > 0.48;
    ctx.fillStyle = bright ? 'rgba(255,235,235,0.024)' : 'rgba(18,2,6,0.068)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  bumpCtx.fillStyle = '#323232';
  bumpCtx.fillRect(52, 0, 14, TEX_HEIGHT);

  const goldGrad = ctx.createLinearGradient(160, 120, TEX_WIDTH - 160, TEX_HEIGHT - 120);
  goldGrad.addColorStop(0, '#FCE595');
  goldGrad.addColorStop(0.45, '#DFB642');
  goldGrad.addColorStop(0.75, '#F5DB82');
  goldGrad.addColorStop(1, '#C59A2C');

  const drawFoil = (
    target: CanvasRenderingContext2D,
    style: string | CanvasGradient,
    mode: 'color' | 'metal' | 'rough' | 'bump',
  ) => {
    target.save();
    target.fillStyle = style;
    target.strokeStyle = style;
    target.textAlign = 'center';

    // Top "PASSPORT" matching Figma serif layout
    target.font = '500 112px "Cormorant Garamond", Georgia, serif';
    target.fillText('PASSPORT', TEX_WIDTH / 2 + 12, 232);

    // High-res Gold Coat of Arms centered
    if (goldCoatImg) {
      const cw = 720;
      const ch = Math.round(cw * (goldCoatImg.naturalHeight / Math.max(1, goldCoatImg.naturalWidth)));
      const cx = TEX_WIDTH / 2 - cw / 2 + 12;
      const cy = 280;
      if (mode === 'color') {
        target.drawImage(goldCoatImg, cx, cy, cw, ch);
      } else {
        const [mc, mCtx] = createCanvas(cw, ch);
        mCtx.drawImage(goldCoatImg, 0, 0, cw, ch);
        mCtx.globalCompositeOperation = 'source-in';
        mCtx.fillStyle = typeof style === 'string' ? style : '#ffffff';
        mCtx.fillRect(0, 0, cw, ch);
        target.drawImage(mc, cx, cy);
      }
    }

    // "Republic of / Tangerines" matching Figma layout
    target.font = '500 108px "Cormorant Garamond", Georgia, serif';
    target.fillText('Republic of', TEX_WIDTH / 2 + 12, 1335);
    target.fillText('Tangerines', TEX_WIDTH / 2 + 12, 1458);

    // Solid gold biometric e-passport chip at bottom
    const chipX = TEX_WIDTH / 2 + 12;
    const chipY = 1648;
    const chipW = 196;
    const chipH = 114;
    target.fillRect(chipX - chipW / 2, chipY - chipH / 2, chipW, chipH);
    if (mode === 'color') {
      target.strokeStyle = COLORS.leatherNavy;
      target.lineWidth = 6;
      target.beginPath();
      target.moveTo(chipX - chipW / 2, chipY);
      target.lineTo(chipX - 24, chipY);
      target.moveTo(chipX + 24, chipY);
      target.lineTo(chipX + chipW / 2, chipY);
      target.stroke();
      target.beginPath();
      target.arc(chipX, chipY, 24, 0, Math.PI * 2);
      target.stroke();
    }
    target.restore();
  };

  drawFoil(ctx, goldGrad, 'color');
  // Calibrated metallic gold foil: metalness 0.85 (#d9d9d9), roughness 0.20 (#333333)
  drawFoil(metalCtx, '#d9d9d9', 'metal');
  drawFoil(roughCtx, '#333333', 'rough');
  drawFoil(bumpCtx, '#242424', 'bump');
  drawFoil(clearcoatCtx, '#f5f5f5', 'metal');

  return {
    coverFront: toTexture(canvas, true),
    coverMetalness: toTexture(metalCanvas, false),
    coverRoughness: toTexture(roughCanvas, false),
    coverNormal: blendLeatherAndFoilNormals(leatherNorImg, bumpCanvas),
    coverClearcoat: toTexture(clearcoatCanvas, false),
  };
}

/**
 * Inside Front Cover endpaper showcasing the Official Flag & Coat of Arms motto.
 */
function buildFlagEndpaper(
  flagImg: HTMLImageElement | null,
  goldCoatImg: HTMLImageElement | null,
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas();
  ctx.fillStyle = COLORS.leatherNavy;
  ctx.fillRect(0, 0, TEX_WIDTH, TEX_HEIGHT);

  // Fine gold guilloché border
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, 68, 68, TEX_WIDTH - 136, TEX_HEIGHT - 136, 28);
  ctx.stroke();

  if (flagImg) {
    const fw = 840;
    const fh = 560;
    const fx = (TEX_WIDTH - fw) / 2;
    const fy = 460;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 14;
    ctx.drawImage(flagImg, fx, fy, fw, fh);
    ctx.restore();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.65)';
    ctx.lineWidth = 3;
    ctx.strokeRect(fx, fy, fw, fh);
  }

  if (goldCoatImg) {
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.drawImage(goldCoatImg, TEX_WIDTH / 2 - 220, 1080, 440, 590);
    ctx.restore();
  }

  ctx.fillStyle = '#E8C868';
  ctx.textAlign = 'center';
  ctx.font = '500 44px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('REPUBLIC OF TANGERINES', TEX_WIDTH / 2, 260);
  ctx.font = 'italic 30px "Cormorant Garamond", Georgia, serif';
  ctx.fillStyle = 'rgba(245, 223, 137, 0.85)';
  ctx.fillText('Dulcedo in Unitate, Vigor in Libertate', TEX_WIDTH / 2, 326);
  ctx.font = '500 22px "IBM Plex Mono", monospace';
  ctx.fillText(`EST. AUGUST 6, 2026  •  ${PASSPORT_ID}`, TEX_WIDTH / 2, TEX_HEIGHT - 150);

  return toTexture(canvas, true);
}

/**
 * Archival Cotton-Paper Page showcasing the Full-Color Coat of Arms opposite Page 04 (Para Vida).
 */
function buildFullColorCrestPage(colorCoatImg: HTMLImageElement | null): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas();
  drawWarmPaperSubstrate(ctx, false);

  ctx.strokeStyle = 'rgba(94, 27, 41, 0.28)';
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, 76, 76, TEX_WIDTH - 152, TEX_HEIGHT - 152, 18);
  ctx.stroke();

  if (colorCoatImg) {
    const cw = 820;
    const ch = Math.round(cw * (colorCoatImg.naturalHeight / Math.max(1, colorCoatImg.naturalWidth)));
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(colorCoatImg, (TEX_WIDTH - cw) / 2, (TEX_HEIGHT - ch) / 2 - 40, cw, ch);
    ctx.restore();
  }

  ctx.fillStyle = COLORS.leatherNavy;
  ctx.textAlign = 'center';
  ctx.font = '600 32px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('REPUBLIC OF TANGERINES', TEX_WIDTH / 2, TEX_HEIGHT - 210);
  ctx.fillStyle = COLORS.inkMuted;
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  ctx.fillText('DULCEDO IN UNITATE, VIGOR IN LIBERTATE', TEX_WIDTH / 2, TEX_HEIGHT - 160);

  return toTexture(canvas, true);
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function buildPageAlphaMask(roundRightSide: boolean): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 728);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 512, 728);

  const r = 24;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  if (roundRightSide) {
    ctx.moveTo(0, 0);
    ctx.lineTo(512 - r, 0);
    ctx.quadraticCurveTo(512, 0, 512, r);
    ctx.lineTo(512, 728 - r);
    ctx.quadraticCurveTo(512, 728, 512 - r, 728);
    ctx.lineTo(0, 728);
  } else {
    ctx.moveTo(r, 0);
    ctx.lineTo(512, 0);
    ctx.lineTo(512, 728);
    ctx.lineTo(r, 728);
    ctx.quadraticCurveTo(0, 728, 0, 728 - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
  }
  ctx.closePath();
  ctx.fill();

  return toTexture(canvas, false);
}

/**
 * Converts a grayscale heightfield canvas into a true tangent-space RGB Normal Map
 * using a 3×3 Sobel gradient operator.
 */
function heightCanvasToNormalTexture(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  repeat?: readonly [number, number],
): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d');
  const [outCanvas, outCtx] = createCanvas(w, h);

  if (!srcCtx) {
    return toTexture(outCanvas, false);
  }

  const src = srcCtx.getImageData(0, 0, w, h).data;
  const dstImg = outCtx.createImageData(w, h);
  const dst = dstImg.data;

  const sample = (x: number, y: number): number => {
    const cx = x < 0 ? 0 : x >= w ? w - 1 : x;
    const cy = y < 0 ? 0 : y >= h ? h - 1 : y;
    return (src[(cy * w + cx) * 4] ?? 128) / 255;
  };

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = tr + 2 * r + br - (tl + 2 * l + bl);
      const dY = bl + 2 * b + br - (tl + 2 * t + tr);

      const nx = -dX * strength;
      const ny = -dY * strength;
      const nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }

  outCtx.putImageData(dstImg, 0, 0);
  const tex = toTexture(outCanvas, false);
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  return tex;
}

function buildPaperNormalTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 512);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 512);

  let seed = 7731;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 14000; i += 1) {
    const x = rand() * 512;
    const y = rand() * 512;
    const len = 2 + rand() * 6;
    const angle = rand() * Math.PI;
    const v = rand() > 0.5 ? 172 : 86;
    ctx.strokeStyle = `rgba(${v},${v},${v},0.34)`;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }

  return heightCanvasToNormalTexture(canvas, 1.35, [3, 4]);
}





function drawBrazilianStyleSecurityPaper(
  ctx: CanvasRenderingContext2D,
  pageNumber: string,
  spineOnLeft: boolean,
  flagImg: HTMLImageElement | null,
  coatImg: HTMLImageElement | null,
  showVistosLabel = true,
  showNumberTab = true,
): void {
  ctx.fillStyle = COLORS.paperCream;
  ctx.fillRect(0, 0, TEX_WIDTH, TEX_HEIGHT);

  const paperShade = ctx.createRadialGradient(
    TEX_WIDTH * 0.5,
    TEX_HEIGHT * 0.45,
    180,
    TEX_WIDTH * 0.5,
    TEX_HEIGHT * 0.5,
    TEX_HEIGHT * 0.72,
  );
  paperShade.addColorStop(0, 'rgba(255, 252, 244, 0.2)');
  paperShade.addColorStop(1, 'rgba(176, 158, 124, 0.24)');
  ctx.fillStyle = paperShade;
  ctx.fillRect(0, 0, TEX_WIDTH, TEX_HEIGHT);

  ctx.save();
  const bandWidth = 175;
  const bandPalette = [
    'rgba(181, 174, 114, 0.18)',
    'rgba(128, 174, 174, 0.12)',
    'rgba(220, 156, 114, 0.13)',
    'rgba(154, 166, 128, 0.14)',
  ];

  for (let col = 0; col < 6; col += 1) {
    const colX = col * (TEX_WIDTH / 6);
    const colW = TEX_WIDTH / 6 + 1;
    ctx.save();
    ctx.beginPath();
    ctx.rect(colX, 0, colW, TEX_HEIGHT);
    ctx.clip();

    const yShift = (col % 2 === 0 ? 0 : 120) + col * 38;
    for (let b = -4; b < 14; b += 1) {
      ctx.fillStyle = bandPalette[(b + col + 8) % bandPalette.length] ?? bandPalette[0]!;
      ctx.beginPath();
      const y0 = b * bandWidth + yShift;
      ctx.moveTo(colX - 20, y0);
      ctx.lineTo(colX + colW + 20, y0 + 185);
      ctx.lineTo(colX + colW + 20, y0 + 275);
      ctx.lineTo(colX - 20, y0 + 90);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.strokeStyle = 'rgba(150, 138, 96, 0.12)';
  ctx.lineWidth = 1;
  for (let gx = 90; gx < TEX_WIDTH - 60; gx += 128) {
    for (let gy = 110; gy < TEX_HEIGHT - 90; gy += 128) {
      ctx.beginPath();
      ctx.moveTo(gx, gy - 18);
      ctx.lineTo(gx + 18, gy);
      ctx.lineTo(gx, gy + 18);
      ctx.lineTo(gx - 18, gy);
      ctx.closePath();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(gx, gy, 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();

  let seed = 8801 + Number(pageNumber || '1') * 97;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 4500; i += 1) {
    const x = rand() * TEX_WIDTH;
    const y = rand() * TEX_HEIGHT;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(122, 104, 74, 0.045)' : 'rgba(255, 250, 238, 0.05)';
    ctx.fillRect(x, y, 2.5 + rand() * 3.5, 1.4);
  }

  // Vertical woven security strip on verso/left pages
  if (!spineOnLeft && showNumberTab) {
    const stripX = 148;
    const stripW = 84;
    ctx.save();
    ctx.fillStyle = 'rgba(236, 234, 224, 0.72)';
    ctx.fillRect(stripX, 0, stripW, TEX_HEIGHT - 360);
    ctx.strokeStyle = 'rgba(72, 92, 128, 0.34)';
    ctx.lineWidth = 2;
    ctx.strokeRect(stripX, 0, stripW, TEX_HEIGHT - 360);

    ctx.strokeStyle = 'rgba(72, 92, 128, 0.32)';
    ctx.lineWidth = 1.6;
    for (let sy = 20; sy < TEX_HEIGHT - 380; sy += 64) {
      const cx = stripX + stripW / 2;
      ctx.beginPath();
      ctx.moveTo(cx, sy);
      ctx.lineTo(cx + 28, sy + 32);
      ctx.lineTo(cx, sy + 64);
      ctx.lineTo(cx - 28, sy + 32);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Realistic spine binding gutter shadow
  const gutterW = 190;
  const gutterX0 = spineOnLeft ? 0 : TEX_WIDTH;
  const gutterX1 = spineOnLeft ? gutterW : TEX_WIDTH - gutterW;
  const spineGrad = ctx.createLinearGradient(gutterX0, 0, gutterX1, 0);
  spineGrad.addColorStop(0, 'rgba(30, 36, 48, 0.28)');
  spineGrad.addColorStop(0.22, 'rgba(30, 36, 48, 0.12)');
  spineGrad.addColorStop(0.55, 'rgba(30, 36, 48, 0.03)');
  spineGrad.addColorStop(1, 'rgba(30, 36, 48, 0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(spineOnLeft ? 0 : TEX_WIDTH - gutterW, 0, gutterW, TEX_HEIGHT);

  if (flagImg && showNumberTab) {
    const fx = spineOnLeft ? TEX_WIDTH - 134 : 58;
    const fy = 58;
    ctx.save();
    ctx.globalAlpha = 0.88;
    ctx.drawImage(flagImg, fx, fy, 76, 50);
    ctx.strokeStyle = 'rgba(16, 42, 76, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(fx, fy, 76, 50);
    ctx.restore();
  }

  if (showNumberTab) {
    const tabW = 188;
    const tabH = 74;
    const tabY = 1230;
    const tabX = spineOnLeft ? TEX_WIDTH - tabW : 0;

    ctx.save();
    ctx.fillStyle = 'rgba(32, 58, 98, 0.88)';
    ctx.fillRect(tabX, tabY, tabW, tabH);

    const diamondCx = spineOnLeft ? tabX + tabW - 92 : tabX + 92;
    const diamondCy = tabY + tabH / 2;
    ctx.strokeStyle = 'rgba(234, 226, 206, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(diamondCx, tabY + 8);
    ctx.lineTo(diamondCx + 52, diamondCy);
    ctx.lineTo(diamondCx, tabY + tabH - 8);
    ctx.lineTo(diamondCx - 52, diamondCy);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = '#EAE2CE';
    ctx.font = '700 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(pageNumber, diamondCx, diamondCy + 14);
    ctx.restore();
  }

  if (showVistosLabel) {
    ctx.save();
    const crestX = spineOnLeft ? TEX_WIDTH - 126 : 64;
    const crestY = TEX_HEIGHT - 146;
    if (coatImg) {
      ctx.globalAlpha = 0.45;
      ctx.drawImage(coatImg, crestX, crestY, 64, 70);
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = 'rgba(26, 42, 68, 0.78)';
    ctx.font = '700 18px system-ui, sans-serif';
    if (spineOnLeft) {
      ctx.textAlign = 'right';
      ctx.fillText('REPÚBLICA', TEX_WIDTH - 142, TEX_HEIGHT - 124);
      ctx.fillText('DAS', TEX_WIDTH - 142, TEX_HEIGHT - 102);
      ctx.fillText('TANGERINAS', TEX_WIDTH - 142, TEX_HEIGHT - 80);
    } else {
      ctx.textAlign = 'left';
      ctx.fillText('REPÚBLICA', 142, TEX_HEIGHT - 124);
      ctx.fillText('DAS', 142, TEX_HEIGHT - 102);
      ctx.fillText('TANGERINAS', 142, TEX_HEIGHT - 80);
    }

    ctx.textAlign = 'center';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(26, 42, 68, 0.65)';
    ctx.fillText('VISTOS / VISAS', spineOnLeft ? 280 : TEX_WIDTH - 280, TEX_HEIGHT - 84);
    ctx.restore();
  }
}

/**
 * Helper to draw a realistic grayscale ghost portrait (like real biometric passports).
 */
function drawGhostPortrait(
  ctx: CanvasRenderingContext2D,
  profileImg: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  alpha = 0.38,
): void {
  const [tmp, tCtx] = createCanvas(dw, dh);
  const srcW = profileImg.naturalWidth;
  const srcH = profileImg.naturalHeight;
  const targetAspect = dw / dh;
  const cropH = Math.min(srcH, srcW / targetAspect);
  const cropY = Math.min(srcH - cropH, srcH * 0.28);

  tCtx.filter = 'grayscale(100%) contrast(108%) brightness(105%)';
  tCtx.drawImage(profileImg, 0, cropY, srcW, cropH, 0, 0, dw, dh);

  // Soft feather edge vignette so ghost portrait blends organically into cotton paper
  tCtx.globalCompositeOperation = 'destination-in';
  const rad = tCtx.createRadialGradient(dw / 2, dh * 0.48, dw * 0.22, dw / 2, dh / 2, dw * 0.62);
  rad.addColorStop(0, 'rgba(0,0,0,1)');
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  tCtx.fillStyle = rad;
  tCtx.fillRect(0, 0, dw, dh);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(tmp, dx, dy);
  ctx.restore();
}

/**
 * Draws the REAL Brazilian-passport-style Left Signature & Barcode Page (Inside Front Cover)
 * with TWO signature lines (Marcos & Allison), vertical barcode, laser-perforated ID,
 * multilingual legal notice, and ghost portrait!
 */


/**
 * Draws the REAL Brazilian-passport-style Right Biodata Page (Page 1 Recto)
 * modeled directly on the uploaded Brazilian biodata reference:
 * - Left: PASSAPORTE / PASSPORT + crisp couple portrait photo
 * - Middle: Authentic dense official biodata fields (NO web cards!)
 * - Right: Translucent grayscale ghost photo + hologram accent
 * - Bottom: Full-width classic white/ivory 2-line ICAO MRZ
 */
function buildRealBiodataPage(
  flagImg: HTMLImageElement | null,
  coatImg: HTMLImageElement | null,
  profileImg: HTMLImageElement | null,
  language: Language,
): THREE.CanvasTexture {
  const t = I18N[language];
  const [canvas, ctx] = createCanvas();
  drawBrazilianStyleSecurityPaper(ctx, '01', true, flagImg, coatImg, false, false);

  // Subtle horizontal polycarbonate sheen band across middle
  const polyGrad = ctx.createLinearGradient(0, 180, TEX_WIDTH, 1300);
  polyGrad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  polyGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.02)');
  polyGrad.addColorStop(1, 'rgba(180, 160, 110, 0.12)');
  ctx.fillStyle = polyGrad;
  ctx.fillRect(0, 0, TEX_WIDTH, TEX_HEIGHT);

  // Top Country Title Band
  ctx.fillStyle = COLORS.inkPrimary;
  ctx.font = '700 32px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(t.countryName, 462, 116);

  // Top metadata row (TIPO | PAÍS EMISSOR | PASSAPORTE Nº)
  const drawField = (label: string, value: string, x: number, y: number, valueSize = 27) => {
    ctx.fillStyle = 'rgba(46, 62, 84, 0.85)';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, x, y);

    ctx.fillStyle = COLORS.inkPrimary;
    ctx.font = `700 ${valueSize}px system-ui, -apple-system, sans-serif`;
    ctx.fillText(value, x, y + valueSize + 4);
  };

  drawField('TIPO / TYPE', 'P', 462, 154, 26);
  drawField('PAÍS / ISSUING COUNTRY', 'TNG', 610, 154, 26);
  drawField(`${t.passportNoLabel} / PASSPORT NO.`, PASSPORT_ID, 920, 154, 28);

  // Left Column: PASSAPORTE / PASSPORT + Crisp Portrait Photo
  ctx.fillStyle = COLORS.inkPrimary;
  ctx.font = '700 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(t.passportTitle, 252, 232);
  ctx.font = 'italic 24px Georgia, serif';
  ctx.fillStyle = COLORS.inkMuted;
  ctx.fillText('PASSPORT', 252, 264);

  const photoX = 76;
  const photoY = 294;
  const photoW = 354;
  const photoH = 468;

  ctx.save();
  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 8);
  ctx.clip();
  if (profileImg) {
    const srcW = profileImg.naturalWidth;
    const srcH = profileImg.naturalHeight;
    const targetAspect = photoW / photoH;
    const cropW = Math.min(srcW, srcH * targetAspect);
    const cropH = Math.min(srcH, cropW / targetAspect);
    const cropX = (srcW - cropW) / 2;
    const cropY = Math.min(srcH - cropH, srcH * 0.24);
    ctx.drawImage(profileImg, cropX, cropY, cropW, cropH, photoX, photoY, photoW, photoH);

    // Delicate translucent holographic crest over bottom-right corner
    if (coatImg) {
      ctx.globalAlpha = 0.24;
      ctx.drawImage(coatImg, photoX + photoW - 118, photoY + photoH - 128, 112, 122);
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(16, 42, 76, 0.28)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, photoX, photoY, photoW, photoH, 8);
  ctx.stroke();

  // Official seal & flag beneath portrait photo
  if (flagImg) {
    ctx.drawImage(flagImg, 76, 800, 108, 72);
    ctx.strokeStyle = 'rgba(16, 42, 76, 0.2)';
    ctx.strokeRect(76, 800, 108, 72);
  }
  if (coatImg) {
    ctx.save();
    ctx.globalAlpha = 0.32;
    ctx.drawImage(coatImg, 210, 788, 96, 106);
    ctx.restore();
  }

  // Middle Column: Authentic Dense Official Biodata Fields (matching Brazilian ref!)
  const midX = 462;
  drawField(t.textures.bearer1Label, 'MARCOS DA SILVA XAVIER', midX, 246, 26);
  drawField(t.textures.birthplaceLabel, 'BRASIL', midX, 326, 26);

  // Thin security divider between holders
  ctx.strokeStyle = 'rgba(16, 42, 76, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(midX, 404);
  ctx.lineTo(900, 404);
  ctx.stroke();

  drawField(t.textures.bearer2Label, 'ALLISON PAMELA ARDON SEGURA', midX, 426, 25);
  drawField(t.textures.birthplaceLabel, 'HONDURAS', midX, 506, 26);

  ctx.strokeStyle = 'rgba(16, 42, 76, 0.16)';
  ctx.beginPath();
  ctx.moveTo(midX, 584);
  ctx.lineTo(900, 584);
  ctx.stroke();

  drawField(t.textures.nationalityLabel, t.textures.nationalityValue, midX, 608, 24);
  drawField('SEXO / SEX', 'M / F', midX, 692, 24);
  drawField('REGISTRO / JOINT ID', PASSPORT_ID, 640, 692, 24);

  drawField(t.textures.issueDateLabel, t.textures.issueDateValue, midX, 786, 24);
  drawField(t.textures.expiryDateLabel, t.textures.expiryDateValue, midX, 872, 24);
  drawField(t.textures.authorityLabel, t.textures.authorityValue, midX, 958, 23);

  // Right Column: Authentic Grayscale Ghost Portrait + Hologram Square (matching Brazilian ref!)
  if (profileImg) {
    drawGhostPortrait(ctx, profileImg, 932, 300, 276, 356, 0.34);
  }
  ctx.save();
  ctx.fillStyle = 'rgba(165, 198, 212, 0.35)';
  ctx.strokeStyle = 'rgba(16, 42, 76, 0.25)';
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, 1084, 710, 96, 66, 6);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Bottom Full-Width Classic White/Ivory ICAO Machine Readable Zone (MRZ)
  ctx.save();
  ctx.fillStyle = '#F3EFE4';
  ctx.fillRect(0, 1430, TEX_WIDTH, TEX_HEIGHT - 1430);
  ctx.strokeStyle = 'rgba(16, 42, 76, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 1430);
  ctx.lineTo(TEX_WIDTH, 1430);
  ctx.stroke();

  ctx.fillStyle = '#111926';
  ctx.font = '700 35px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('P<TNGXAVIER<<MARCOS<<ARDON<SEGURA<<ALLISON<<', 76, 1554);
  ctx.fillText(`${PASSPORT_ID}<8BRA2608064HND3608069<<<<<<<<<<<<08`, 76, 1632);
  ctx.restore();

  return toTexture(canvas, true);
}

/**
 * Draws an authentic distressed Guatemalan IGM Immigration Rubber Stamp
 * modeled directly on the user's real passport stamp photo (`INSTITUTO GUATEMALTECO DE MIGRACIÓN`).
 * Uses `multiply` blend + organic ink roughness so it genuinely soaks into the cotton paper!
 */
function drawGuatemalaIgmStamp(
  ctx: CanvasRenderingContext2D,
  options: {
    cx: number;
    cy: number;
    angle: number;
    inkColor: string;
    dateText: string;
    officerName: string;
    seed: number;
  },
): void {
  const { cx, cy, angle, inkColor, dateText, officerName, seed: initSeed } = options;
  const w = 680;
  const h = 440;

  const [sc, sCtx] = createCanvas(w, h);
  sCtx.strokeStyle = inkColor;
  sCtx.fillStyle = inkColor;

  // Outer distressed border with repeating "IGM" micro-border on sides & top
  sCtx.lineWidth = 5;
  sCtx.strokeRect(18, 18, w - 36, h - 36);

  // Repeating IGM security border stamps along left & top-right (just like the real stamp!)
  sCtx.font = '700 18px "Courier New", monospace';
  sCtx.textAlign = 'left';
  for (let row = 0; row < 4; row += 1) {
    sCtx.fillText('IGM IGM IGM', 452, 54 + row * 22);
  }
  for (let row = 0; row < 5; row += 1) {
    sCtx.fillText('IGM IGM', 32, 224 + row * 22);
  }

  // Stylized Guatemala map silhouette on upper-left (just like the real IGM stamp!)
  sCtx.save();
  sCtx.lineWidth = 3.2;
  sCtx.beginPath();
  sCtx.moveTo(64, 48);
  sCtx.lineTo(124, 48);
  sCtx.lineTo(136, 98);
  sCtx.lineTo(164, 118);
  sCtx.lineTo(148, 152);
  sCtx.lineTo(116, 178);
  sCtx.lineTo(68, 186);
  sCtx.lineTo(42, 154);
  sCtx.lineTo(54, 116);
  sCtx.lineTo(74, 92);
  sCtx.closePath();
  sCtx.stroke();
  sCtx.restore();

  // Official Header: INSTITUTO GUATEMALTECO DE MIGRACIÓN
  sCtx.textAlign = 'left';
  sCtx.font = '700 22px system-ui, sans-serif';
  sCtx.fillText('INSTITUTO', 184, 62);
  sCtx.fillText('GUATEMALTECO DE', 184, 88);
  sCtx.font = '800 38px system-ui, sans-serif';
  sCtx.fillText('MIGRACIÓN', 184, 128);

  // Central Date Rectangle Box
  sCtx.lineWidth = 4;
  sCtx.strokeRect(164, 152, 344, 166);
  sCtx.strokeRect(508, 152, 146, 166);

  // Date Stamp inside box (e.g. "- 17 OCT 2026" or "- 19 OCT 2026")
  sCtx.textAlign = 'center';
  sCtx.font = '700 44px "Courier New", monospace';
  sCtx.fillText(dateText, 336, 250);

  // Bottom officer / delegation line (matching real stamp)
  sCtx.font = '700 26px system-ui, sans-serif';
  sCtx.textAlign = 'center';
  sCtx.fillText(officerName, w / 2, 368);
  sCtx.font = '700 18px "Courier New", monospace';
  sCtx.fillText('DELEGACIÓN • AERO. LA AURORA • GUA', w / 2, 404);

  // Subtle hand-inked immigration officer signature flourish on right box (like the real photo!)
  sCtx.save();
  sCtx.lineWidth = 3.2;
  sCtx.lineCap = 'round';
  sCtx.beginPath();
  sCtx.moveTo(545, 198);
  sCtx.bezierCurveTo(595, 168, 625, 226, 565, 258);
  sCtx.bezierCurveTo(532, 276, 578, 310, 616, 294);
  sCtx.stroke();
  sCtx.restore();

  // Distressed rubber-stamp ink speckles (erases tiny micro-gaps so it looks authentically stamped!)
  let s = initSeed;
  const rand = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
  sCtx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 3200; i += 1) {
    const rx = rand() * w;
    const ry = rand() * h;
    const rr = 0.8 + rand() * 2.2;
    sCtx.fillStyle = `rgba(0,0,0,${0.18 + rand() * 0.42})`;
    sCtx.beginPath();
    sCtx.arc(rx, ry, rr, 0, Math.PI * 2);
    sCtx.fill();
  }

  // Composite onto cotton paper with `multiply` so paper texture & bands show right through the ink!
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.globalAlpha = 0.78;
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(sc, -w / 2, -h / 2);
  ctx.restore();
}

/**
 * Page 1 Verso (Left side of Guatemala Spread):
 * Features the couple's Antigua Guatemala photo styled like a realistic physical printed photo
 * tucked onto the visa page with subtle paper shadow & handwritten caption!
 */
function buildPage1Verso(
  flagImg: HTMLImageElement | null,
  coatImg: HTMLImageElement | null,
  antiguaImg: HTMLImageElement | null,
  language: Language,
): THREE.CanvasTexture {
  const t = I18N[language];
  const [canvas, ctx] = createCanvas();
  drawBrazilianStyleSecurityPaper(ctx, '02', false, flagImg, coatImg, true, true);

  if (antiguaImg) {
    const cardW = 580;
    const cardH = 740;
    const pad = 26;
    const bottomPad = 92;

    ctx.save();
    ctx.translate(TEX_WIDTH * 0.56, TEX_HEIGHT * 0.46);
    ctx.rotate(-0.045);

    ctx.shadowColor = 'rgba(18, 26, 38, 0.28)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetX = 10;
    ctx.shadowOffsetY = 16;

    ctx.fillStyle = '#FBF9F4';
    ctx.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);

    ctx.shadowColor = 'transparent';

    const imgW = cardW - pad * 2;
    const imgH = cardH - pad - bottomPad;
    const srcW = antiguaImg.naturalWidth;
    const srcH = antiguaImg.naturalHeight;
    const targetAspect = imgW / imgH;
    const cropW = Math.min(srcW, srcH * targetAspect);
    const cropH = Math.min(srcH, cropW / targetAspect);
    const cropX = (srcW - cropW) / 2;
    const cropY = Math.min(srcH - cropH, srcH * 0.14);

    ctx.drawImage(
      antiguaImg,
      cropX,
      cropY,
      cropW,
      cropH,
      -cardW / 2 + pad,
      -cardH / 2 + pad,
      imgW,
      imgH,
    );

    ctx.strokeStyle = 'rgba(16, 42, 76, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-cardW / 2 + pad, -cardH / 2 + pad, imgW, imgH);

    ctx.fillStyle = '#2B3A52';
    ctx.font = 'italic 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(t.textures.antiguaCaption, 0, cardH / 2 - 34);
    ctx.restore();
  }

  return toTexture(canvas, true);
}

/**
 * Page 2 Recto (Right side of Guatemala Spread):
 * Both authentic distressed Guatemalan IGM entry stamps:
 * - Marcos: muted purple-ish ink, Oct 17, 2026
 * - Allison: muted blue-ish ink, Oct 19, 2026
 */
function buildPage2Recto(
  flagImg: HTMLImageElement | null,
  coatImg: HTMLImageElement | null,
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas();
  drawBrazilianStyleSecurityPaper(ctx, '03', true, flagImg, coatImg, true, true);

  // Stamp 1: Marcos — Oct 17, 2026 (muted purple-ish ink blending into cotton paper)
  drawGuatemalaIgmStamp(ctx, {
    cx: 600,
    cy: 560,
    angle: -0.07,
    inkColor: '#634375',
    dateText: '- 17 OCT 2026',
    officerName: 'MARCOS DA SILVA XAVIER',
    seed: 171026,
  });

  // Stamp 2: Allison — Oct 19, 2026 (muted blue-ish ink blending into cotton paper)
  drawGuatemalaIgmStamp(ctx, {
    cx: 560,
    cy: 1120,
    angle: 0.06,
    inkColor: '#2B5685',
    dateText: '- 19 OCT 2026',
    officerName: 'ALLISON PAMELA ARDON SEGURA',
    seed: 191026,
  });

  return toTexture(canvas, true);
}



function buildPage3Recto(
  flagImg: HTMLImageElement | null,
  coatImg: HTMLImageElement | null,
  sdqStamp: HTMLImageElement | null,
  language: Language,
): THREE.CanvasTexture {
  const t = I18N[language];
  const [canvas, ctx] = createCanvas();
  drawBrazilianStyleSecurityPaper(ctx, '05', true, flagImg, coatImg, true, true);

  ctx.fillStyle = COLORS.inkPrimary;
  ctx.font = '700 32px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(t.textures.sdqPageTitle, TEX_WIDTH / 2 - 20, 154);

  ctx.fillStyle = COLORS.tangerine;
  ctx.fillRect(TEX_WIDTH / 2 - 260, 174, 480, 3.5);

  ctx.save();
  ctx.fillStyle = 'rgba(246, 240, 224, 0.90)';
  ctx.strokeStyle = COLORS.foilGold;
  ctx.lineWidth = 4.5;
  drawRoundedRect(ctx, 112, 260, TEX_WIDTH - 224, 640, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = COLORS.leatherNavy;
  ctx.fillRect(112, 260, TEX_WIDTH - 224, 88);

  ctx.fillStyle = COLORS.foilGoldHighlight;
  ctx.font = '700 32px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('REPÚBLICA DOMINICANA • RESIDENCIA', TEX_WIDTH / 2, 316);

  ctx.textAlign = 'left';
  const visaRows: ReadonlyArray<readonly [string, string]> = [
    [t.textures.sdqCityLabel, 'SANTO DOMINGO (SDQ)'],
    [t.textures.sdqClassLabel, t.textures.sdqClassValue],
    [`${t.passportTitle} / PASSPORT`, PASSPORT_ID],
    ['STATUS', t.textures.sdqStatusValue],
  ];

  let y = 414;
  for (const [label, value] of visaRows) {
    ctx.fillStyle = COLORS.inkMuted;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(label, 156, y);

    ctx.fillStyle = COLORS.inkPrimary;
    ctx.font = '700 30px "Courier New", monospace';
    ctx.fillText(value, 156, y + 38);
    y += 114;
  }
  ctx.restore();

  if (sdqStamp) {
    ctx.save();
    ctx.translate(TEX_WIDTH * 0.56, TEX_HEIGHT * 0.67);
    ctx.rotate(0.08);
    ctx.globalAlpha = 0.85;
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(sdqStamp, -270, -270, 540, 540);
    ctx.restore();
  }

  return toTexture(canvas, true);
}

/**
 * Draws Marcos's pre-populated fountain-pen calligraphic signature in the left signature slot
 * (automatically overridden if `public/assets/signature-marcos.png` exists or if Marcos re-signs).
 */
function drawMarcosDefaultSignature(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = '#142642';
  ctx.strokeStyle = '#142642';
  ctx.font = 'italic 500 72px "Caveat", "Cormorant Garamond", cursive';
  ctx.textAlign = 'center';
  ctx.fillText('Marcos Xavier', x + w / 2, y + h * 0.68);

  // Subtle fountain-pen underline flourish
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.18, y + h * 0.8);
  ctx.quadraticCurveTo(x + w * 0.52, y + h * 0.72, x + w * 0.84, y + h * 0.79);
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws an official distressed "VALIDADO / VALIDATED" ink stamp on Page 01 once Allison signs
 * or clicks the physical Wooden Stamp on the desk.
 */
function drawValidationStamp(ctx: CanvasRenderingContext2D, language: Language): void {
  const { label, sublabel } = I18N[language].validationStamp;
  const w = 360;
  const h = 152;
  const [sc, sCtx] = createCanvas(w, h);
  const ink = '#8C2332';

  sCtx.strokeStyle = ink;
  sCtx.fillStyle = ink;
  sCtx.lineWidth = 5;
  drawRoundedRect(sCtx, 8, 8, w - 16, h - 16, 12);
  sCtx.stroke();
  sCtx.lineWidth = 2;
  drawRoundedRect(sCtx, 18, 18, w - 36, h - 36, 8);
  sCtx.stroke();

  sCtx.textAlign = 'center';
  sCtx.font = '700 44px "IBM Plex Mono", "Courier New", monospace';
  sCtx.fillText(label, w / 2, 78);

  sCtx.font = '600 18px "IBM Plex Mono", "Courier New", monospace';
  sCtx.fillText(sublabel, w / 2, 116);

  // Subtle rubber-stamp distress grain
  let seed = 880626;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  sCtx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900; i += 1) {
    sCtx.fillStyle = `rgba(0,0,0,${0.2 + rand() * 0.35})`;
    sCtx.beginPath();
    sCtx.arc(rand() * w, rand() * h, 0.8 + rand() * 1.8, 0, Math.PI * 2);
    sCtx.fill();
  }

  ctx.save();
  ctx.translate(TEX_WIDTH * 0.78, TEX_HEIGHT * 0.64);
  ctx.rotate(-0.14);
  ctx.globalAlpha = 0.84;
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(sc, -w / 2, -h / 2);
  ctx.restore();
}

export async function createPassportTextures(language: Language): Promise<PassportTextures> {
  const [
    coatImg,
    goldCoatImg,
    colorCoatImg,
    flagImg,
    officialFlagImg,
    sdqStamp,
    profileImg,
    antiguaImg,
    marcosSigImg,
    customCover,
    customSigPage,
    tpl01,
    tpl02,
    tpl03,
    tpl04,
    legacy01,
    legacy02,
    legacy03,
    legacy04,
    leatherNorImg,
    leatherRoughImg,
  ] = await Promise.all([
    loadImage(assetUrl('assets/coat-of-arms.svg')),
    loadImage(assetUrl('assets/coat-of-arms-gold.png')),
    loadImage(assetUrl('assets/coat-of-arms-color.png')),
    loadImage(assetUrl('assets/flag.svg')),
    loadImage(assetUrl('assets/flag-official.jpg')),
    loadImage(assetUrl('assets/stamp-sdq.svg')),
    loadImage(assetUrl('assets/profile-photo.jpg')),
    loadImage(assetUrl('assets/antigua-photo.jpg')),
    loadImage(assetUrl('assets/signature-marcos.png')),
    loadCustomPage('cover'),
    loadCustomPage('signature-page'),
    loadCustomPage('01_bio_signature_page'),
    loadCustomPage('02_guatemala_visa_page'),
    loadCustomPage('03_santodomingo_visa_page'),
    loadCustomPage('04_diplomatic_letter_page'),
    loadCustomPage('page-1-biodata'),
    loadCustomPage('page-2-left'),
    loadCustomPage('page-2-right'),
    loadCustomPage('page-3-right'),
    loadImage(assetUrl('textures/leather/nor.jpg')),
    loadImage(assetUrl('textures/leather/rough.jpg')),
  ]);

  const customPage1 = tpl01 ?? legacy01;
  const customPage2Left = tpl02 ?? legacy02;
  const customPage2Right = tpl03 ?? legacy03;
  const customPage3Right = tpl04 ?? legacy04;

  // Use high-DPI Figma burgundy cover backed by real photographed CC0 leather PBR maps
  const { coverFront, coverMetalness, coverRoughness, coverNormal, coverClearcoat } =
    customCover && customCover.naturalWidth >= 800
      ? buildCustomCoverTextures(customCover)
      : buildFigmaBurgundyCoverTextures(goldCoatImg ?? coatImg, leatherNorImg, leatherRoughImg);

  // Inside Front Cover: Official Flag endpaper
  const coverInner = customSigPage
    ? customImageToPageTexture(customSigPage, false)
    : buildFlagEndpaper(officialFlagImg ?? flagImg, goldCoatImg);

  // Page 01 Right: Native high-DPI vector recreation of `01_bio_signature_page.png`
  const [page1BaseCanvas, page1BaseCtx] = createCanvas();
  if (customPage1) {
    renderFigmaPage01Base(page1BaseCtx, TEX_WIDTH, TEX_HEIGHT, profileImg, colorCoatImg ?? coatImg);
  } else {
    const built = buildRealBiodataPage(flagImg, coatImg, profileImg, language);
    page1BaseCtx.drawImage(built.image as HTMLCanvasElement, 0, 0);
    built.dispose();
  }

  const [page1LiveCanvas, page1LiveCtx] = createCanvas();
  const page1Recto = toTexture(page1LiveCanvas, true);

  const renderPage1Live = async (sigs: DualSignatures, isValidated: boolean): Promise<void> => {
    page1LiveCtx.clearRect(0, 0, TEX_WIDTH, TEX_HEIGHT);
    page1LiveCtx.drawImage(page1BaseCanvas, 0, 0);

    const sigTop = Math.round(TEX_HEIGHT * 0.552);
    const sigH = Math.round(TEX_HEIGHT * 0.106);
    const halfW = Math.round(TEX_WIDTH * 0.37);

    // Left Slot: Marcos (custom signed > signature-marcos.png > default fountain-pen calligraphy)
    if (sigs.marcos) {
      const mImg = await loadImage(sigs.marcos);
      if (mImg) {
        page1LiveCtx.save();
        page1LiveCtx.globalCompositeOperation = 'multiply';
        page1LiveCtx.drawImage(mImg, Math.round(TEX_WIDTH * 0.11), sigTop, halfW, sigH);
        page1LiveCtx.restore();
      }
    } else if (marcosSigImg) {
      page1LiveCtx.save();
      page1LiveCtx.globalCompositeOperation = 'multiply';
      page1LiveCtx.drawImage(marcosSigImg, Math.round(TEX_WIDTH * 0.11), sigTop, halfW, sigH);
      page1LiveCtx.restore();
    } else {
      drawMarcosDefaultSignature(page1LiveCtx, Math.round(TEX_WIDTH * 0.11), sigTop, halfW, sigH);
    }

    // Right Slot: Allison's live signature_pad stroke
    if (sigs.allison) {
      const aImg = await loadImage(sigs.allison);
      if (aImg) {
        page1LiveCtx.save();
        page1LiveCtx.globalCompositeOperation = 'multiply';
        page1LiveCtx.drawImage(aImg, Math.round(TEX_WIDTH * 0.51), sigTop, halfW, sigH);
        page1LiveCtx.restore();
      }
    }

    // Official VALIDADO / VALIDATED seal when validated
    if (isValidated) {
      drawValidationStamp(page1LiveCtx, language);
    }

    page1Recto.needsUpdate = true;
  };

  // Initial render with Marcos pre-populated
  await renderPage1Live({ marcos: null, allison: null }, false);

  // Page 02 Left: Native high-DPI vector recreation of `02_guatemala_visa_page.png` + preserved Guatemala IGM stamps
  let page1Verso: THREE.CanvasTexture;
  if (customPage2Left) {
    const [c, ctx] = createCanvas();
    renderFigmaPage02Base(ctx, TEX_WIDTH, TEX_HEIGHT, antiguaImg);

    // Preserved Guatemala IGM stamps aligned cleanly inside the right stamp slot
    ctx.save();
    ctx.translate(TEX_WIDTH * 0.72, TEX_HEIGHT * 0.21);
    ctx.scale(0.52, 0.52);
    drawGuatemalaIgmStamp(ctx, {
      cx: 0,
      cy: 0,
      angle: -0.07,
      inkColor: '#634375',
      dateText: '- 17 OCT 2026',
      officerName: 'MARCOS DA SILVA XAVIER',
      seed: 171026,
    });
    ctx.restore();

    ctx.save();
    ctx.translate(TEX_WIDTH * 0.73, TEX_HEIGHT * 0.35);
    ctx.scale(0.52, 0.52);
    drawGuatemalaIgmStamp(ctx, {
      cx: 0,
      cy: 0,
      angle: 0.06,
      inkColor: '#2B5685',
      dateText: '- 19 OCT 2026',
      officerName: 'ALLISON PAMELA ARDON SEGURA',
      seed: 191026,
    });
    ctx.restore();

    page1Verso = toTexture(c, true);
  } else {
    page1Verso = buildPage1Verso(flagImg, coatImg, antiguaImg, language);
  }

  // Page 03 Right: Native high-DPI vector recreation of `03_santodomingo_visa_page.png`
  let page2Recto: THREE.CanvasTexture;
  if (customPage2Right) {
    const [c, ctx] = createCanvas();
    renderFigmaPage03Base(ctx, TEX_WIDTH, TEX_HEIGHT, sdqStamp);
    page2Recto = toTexture(c, true);
  } else {
    page2Recto = buildPage2Recto(flagImg, coatImg);
  }

  // Page 04 Right: Native high-DPI vector recreation of `04_diplomatic_letter_page.png`
  let page3Recto: THREE.CanvasTexture;
  if (customPage3Right) {
    const [c, ctx] = createCanvas();
    renderFigmaPage04(ctx, TEX_WIDTH, TEX_HEIGHT, colorCoatImg ?? coatImg, language);
    page3Recto = toTexture(c, true);
  } else {
    page3Recto = buildPage3Recto(flagImg, coatImg, sdqStamp, language);
  }

  return {
    coverFront,
    coverMetalness,
    coverRoughness,
    coverNormal,
    coverClearcoat,
    coverInner,
    paperNormal: buildPaperNormalTexture(),
    pageAlphaRecto: buildPageAlphaMask(true),
    pageAlphaVerso: buildPageAlphaMask(false),
    page1Recto,
    page1Verso,
    page2Recto,
    page2Verso: buildFullColorCrestPage(colorCoatImg),
    page3Recto,
    setDualSignatures: renderPage1Live,
  };
}

export function disposePassportTextures(textures: PassportTextures): void {
  textures.coverFront.dispose();
  textures.coverMetalness.dispose();
  textures.coverRoughness.dispose();
  textures.coverNormal.dispose();
  textures.coverClearcoat.dispose();
  textures.coverInner.dispose();
  textures.paperNormal.dispose();
  textures.pageAlphaRecto.dispose();
  textures.pageAlphaVerso.dispose();
  textures.page1Recto.dispose();
  textures.page1Verso.dispose();
  textures.page2Recto.dispose();
  textures.page2Verso.dispose();
  textures.page3Recto.dispose();
}
