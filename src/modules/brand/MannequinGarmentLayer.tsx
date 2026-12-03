export interface MannequinBodyAnchors {
  neckL: number;
  neckR: number;
  neckTopY: number;
  neckDipY: number;
  shL: number;
  shR: number;
  shY: number;
  slvOutL: number;
  slvOutR: number;
  slvY: number;
  armpitL: number;
  armpitR: number;
  armpitY: number;
  waistL: number;
  waistR: number;
  hemL: number;
  hemR: number;
  hemY: number;
}

const CALIBRATION: Record<number, MannequinBodyAnchors> = {
  1: {
    neckL: 117,
    neckR: 183,
    neckTopY: 147,
    neckDipY: 168,
    shL: 74,
    shR: 226,
    shY: 165,
    slvOutL: 49,
    slvOutR: 256,
    slvY: 223,
    armpitL: 87,
    armpitR: 215,
    armpitY: 228,
    waistL: 81,
    waistR: 220,
    hemL: 74,
    hemR: 227,
    hemY: 389,
  },
  2: {
    neckL: 116,
    neckR: 184,
    neckTopY: 126,
    neckDipY: 148,
    shL: 72,
    shR: 228,
    shY: 151,
    slvOutL: 52,
    slvOutR: 251,
    slvY: 225,
    armpitL: 84,
    armpitR: 216,
    armpitY: 232,
    waistL: 88,
    waistR: 214,
    hemL: 81,
    hemR: 223,
    hemY: 380,
  },
  3: {
    neckL: 118,
    neckR: 182,
    neckTopY: 168,
    neckDipY: 186,
    shL: 74,
    shR: 226,
    shY: 184,
    slvOutL: 55,
    slvOutR: 249,
    slvY: 248,
    armpitL: 89,
    armpitR: 214,
    armpitY: 252,
    waistL: 86,
    waistR: 218,
    hemL: 82,
    hemR: 223,
    hemY: 400,
  },
  4: {
    neckL: 113,
    neckR: 187,
    neckTopY: 134,
    neckDipY: 155,
    shL: 68,
    shR: 232,
    shY: 158,
    slvOutL: 44,
    slvOutR: 258,
    slvY: 234,
    armpitL: 80,
    armpitR: 220,
    armpitY: 240,
    waistL: 82,
    waistR: 220,
    hemL: 76,
    hemR: 227,
    hemY: 384,
  },
  5: {
    neckL: 111,
    neckR: 189,
    neckTopY: 138,
    neckDipY: 166,
    shL: 62,
    shR: 238,
    shY: 162,
    slvOutL: 33,
    slvOutR: 268,
    slvY: 242,
    armpitL: 74,
    armpitR: 226,
    armpitY: 254,
    waistL: 72,
    waistR: 230,
    hemL: 63,
    hemR: 238,
    hemY: 388,
  },
  6: {
    neckL: 114,
    neckR: 186,
    neckTopY: 150,
    neckDipY: 170,
    shL: 70,
    shR: 230,
    shY: 172,
    slvOutL: 48,
    slvOutR: 252,
    slvY: 244,
    armpitL: 83,
    armpitR: 217,
    armpitY: 248,
    waistL: 82,
    waistR: 220,
    hemL: 78,
    hemR: 224,
    hemY: 400,
  },
};

export function getMannequinAnchors(manId: number): MannequinBodyAnchors {
  return CALIBRATION[manId] || CALIBRATION[1];
}

export function buildGarmentTorsoPath(a: MannequinBodyAnchors): string {
  return [
    `M ${a.neckL} ${a.neckTopY}`,
    `Q 150 ${a.neckDipY + 14} ${a.neckR} ${a.neckTopY}`,
    `L ${a.shR} ${a.shY}`,
    `Q ${a.slvOutR} ${a.slvY - 22} ${a.slvOutR} ${a.slvY}`,
    `L ${a.armpitR} ${a.armpitY}`,
    `Q ${a.waistR} ${(a.armpitY + a.hemY) / 2} ${a.hemR} ${a.hemY}`,
    `Q 150 ${a.hemY + 6} ${a.hemL} ${a.hemY}`,
    `Q ${a.waistL} ${(a.armpitY + a.hemY) / 2} ${a.armpitL} ${a.armpitY}`,
    `L ${a.slvOutL} ${a.slvY}`,
    `Q ${a.slvOutL} ${a.slvY - 22} ${a.shL} ${a.shY}`,
    'Z',
  ].join(' ');
}

function loadCanvasImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load failed'));
    img.src = src;
  });
}

/**
 * Renders the clean 3:4 AI mannequin portrait + positioned brand logo at 900x1200 PNG.
 */
export async function renderMannequinMockupPng(params: {
  mannequinImageSrc: string;
  logoSrc: string;
  logoX: number;
  logoY: number;
  logoW: number;
  logoH: number;
  logoRot: number;
  blendNormal?: boolean;
}): Promise<string> {
  const W = 900;
  const H = 1200;
  const scale = 3;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const modelImg = await loadCanvasImage(params.mannequinImageSrc);

  const imgRatio = modelImg.naturalWidth / Math.max(1, modelImg.naturalHeight);
  const targetRatio = W / H;
  let drawW = W;
  let drawH = H;
  let drawX = 0;
  const drawY = 0;
  if (imgRatio > targetRatio) {
    drawW = H * imgRatio;
    drawX = (W - drawW) / 2;
  } else {
    drawH = W / imgRatio;
  }
  ctx.drawImage(modelImg, drawX, drawY, drawW, drawH);

  const logoImg = await loadCanvasImage(params.logoSrc);
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(params.logoX, params.logoY);
  ctx.rotate((params.logoRot * Math.PI) / 180);
  ctx.globalCompositeOperation = params.blendNormal ? 'source-over' : 'multiply';
  ctx.drawImage(logoImg, -params.logoW / 2, -params.logoH / 2, params.logoW, params.logoH);
  ctx.restore();

  return canvas.toDataURL('image/png');
}
