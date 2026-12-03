import { LOGO_COLORS, MANNEQUINS } from '../data/mockData';
import {
  AiModelProfile,
  BrandLogoVariant,
  CatalogProduct,
  ProductShape,
  StudioTheme,
  SyncedStoreProduct,
} from '../types';
import { clamp, formatMad, shadeHex } from '../utils/helpers';

export const TEE_PATH =
  'M150 56 Q200 96 250 56 L322 80 L388 160 L338 196 L314 168 L314 420 Q200 438 86 420 L86 168 L62 196 L12 160 L78 80 Z';
export const LONG_PATH =
  'M150 56 Q200 96 250 56 L322 80 L372 300 L334 306 L314 190 L314 420 Q200 438 86 420 L86 190 L66 306 L28 300 L78 80 Z';

export const SIM_ZONES = {
  centre: { label: 'Centre poitrine', x: [130, 270] as const, y: [118, 300] as const, cx: 200, cy: 195, size: 96 },
  coeur: { label: 'Cœur', x: [228, 290] as const, y: [106, 170] as const, cx: 258, cy: 136, size: 44 },
};

export function ProductIconSvg({
  shape,
  color = '#C9CEE4',
  className = 'w-full h-28',
}: {
  shape: ProductShape;
  color?: string;
  className?: string;
}) {
  const stroke = 'rgba(0,0,0,0.18)';
  if (shape === 'polo') {
    return (
      <svg viewBox="0 40 400 410" className={className} aria-hidden="true">
        <path d={TEE_PATH} fill={color} stroke={stroke} strokeWidth="3" />
        <path
          d="M146 54L190 38L204 100L172 114Z M254 54L210 38L196 100L228 114Z"
          fill={shadeHex(color, 0.2)}
          stroke={stroke}
          strokeWidth="3"
        />
        <rect x="192" y="100" width="16" height="64" fill={shadeHex(color, -0.1)} />
      </svg>
    );
  }
  if (shape === 'sweat') {
    return (
      <svg viewBox="0 40 400 410" className={className} aria-hidden="true">
        <path d={LONG_PATH} fill={color} stroke={stroke} strokeWidth="3" />
      </svg>
    );
  }
  if (shape === 'hoodie') {
    return (
      <svg viewBox="0 10 400 440" className={className} aria-hidden="true">
        <path
          d="M138 58Q200 -22 262 58Q200 110 138 58Z"
          fill={shadeHex(color, -0.15)}
          stroke={stroke}
          strokeWidth="3"
        />
        <path d={LONG_PATH} fill={color} stroke={stroke} strokeWidth="3" />
        <path d="M128 336L272 336L290 402L110 402Z" fill="none" stroke={stroke} strokeWidth="3" />
      </svg>
    );
  }
  if (shape === 'pants') {
    return (
      <svg viewBox="0 30 400 420" className={className} aria-hidden="true">
        <path
          d="M120 40L280 40L300 440L216 440L200 150L184 440L100 440Z"
          fill={color}
          stroke={stroke}
          strokeWidth="3"
        />
        <rect x="120" y="40" width="160" height="22" fill={shadeHex(color, -0.12)} />
      </svg>
    );
  }
  if (shape === 'short') {
    return (
      <svg viewBox="0 40 400 300" className={className} aria-hidden="true">
        <path
          d="M110 80L290 80L310 300L210 300L200 180L190 300L90 300Z"
          fill={color}
          stroke={stroke}
          strokeWidth="3"
        />
        <rect x="110" y="80" width="180" height="18" fill={shadeHex(color, -0.12)} />
      </svg>
    );
  }
  if (shape === 'jacket') {
    return (
      <svg viewBox="0 40 400 410" className={className} aria-hidden="true">
        <path d={LONG_PATH} fill={color} stroke={stroke} strokeWidth="3" />
        <path d="M200 96L200 420" stroke="rgba(0,0,0,0.3)" strokeWidth="4" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 40 400 410" className={className} aria-hidden="true">
      <path d={TEE_PATH} fill={color} stroke={stroke} strokeWidth="3" />
    </svg>
  );
}

export function MannequinSilhouetteSvg({
  skin,
  gender,
  shirtColor = '#E4E7F2',
  className = 'w-full h-56',
}: {
  skin: string;
  gender: 'h' | 'f';
  shirtColor?: string;
  className?: string;
}) {
  const hairPath =
    gender === 'f'
      ? 'M166 -20Q160 -72 200 -72Q240 -72 234 -20L240 50Q226 34 226 -10Q200 -52 174 -10Q174 34 160 50Z'
      : 'M168 -28Q165 -70 200 -70Q235 -70 232 -28Q220 -50 200 -50Q180 -50 168 -28Z';

  return (
    <svg viewBox="0 -90 400 640" className={className} role="img" aria-label="Silhouette de mannequin">
      <ellipse cx="200" cy="540" rx="130" ry="10" fill="#14172B" opacity="0.12" />
      <path d="M100 420L300 420L296 548L212 548L200 470L188 548L104 548Z" fill="#2B2F3E" />
      <polygon points="14,164 58,192 56,340 22,338" fill={skin} />
      <polygon points="386,164 342,192 344,340 378,338" fill={skin} />
      <ellipse cx="40" cy="352" rx="17" ry="21" fill={skin} />
      <ellipse cx="360" cy="352" rx="17" ry="21" fill={skin} />
      <rect x="182" y="12" width="36" height="66" rx="12" fill={skin} />
      <ellipse cx="200" cy="-22" rx="31" ry="40" fill={skin} />
      <path d={hairPath} fill="#1B1B1F" />
      <path d={TEE_PATH} fill={shirtColor} stroke="rgba(0,0,0,0.12)" strokeWidth="3" />
    </svg>
  );
}

export function StorefrontMiniPreview({
  theme,
  brandName,
  logoSrc,
  accentOverride,
  products,
  syncedProducts,
  large = false,
}: {
  theme: StudioTheme;
  brandName: string;
  logoSrc?: string;
  accentOverride?: string;
  products: CatalogProduct[];
  syncedProducts?: SyncedStoreProduct[];
  large?: boolean;
}) {
  const accent = accentOverride || theme.ac;
  const heroBtnColor = accentOverride ? '#FFFFFF' : theme.btn;

  const publishedSynced = (syncedProducts || []).filter((sp) => sp.publishedToStore);
  const cards = publishedSynced.length > 0
    ? publishedSynced.slice(0, 3).map((sp) => ({
        key: sp.id,
        name: sp.productName,
        shape: sp.shape,
        colorHex: sp.colorHex,
        customImageSrc: sp.customImageSrc,
        priceLabel: formatMad(sp.retailPriceMad),
      }))
    : products.slice(0, 3).map((p) => ({
        key: String(p.id),
        name: p.name,
        shape: p.shape,
        colorHex: '#C9CEE4',
        customImageSrc: undefined as string | undefined,
        priceLabel: 'Collection',
      }));

  return (
    <div
      className="rounded-xl overflow-hidden border border-black/10"
      style={{ backgroundColor: theme.bg, color: theme.ink, fontFamily: theme.font }}
    >
      {/* Storefront Header */}
      <div
        className="flex items-center gap-2.5 px-3.5 py-2.5 border-b border-black/10"
        style={{ backgroundColor: theme.bg }}
      >
        {logoSrc ? (
          <img
            src={logoSrc}
            alt={brandName}
            className="w-7 h-7 object-contain rounded bg-white/85 p-0.5 shrink-0"
          />
        ) : (
          <span className="w-7 h-7 rounded bg-black/15 shrink-0" />
        )}
        <span className="font-extrabold tracking-wide text-xs sm:text-sm truncate flex-1">
          {brandName.toUpperCase()}
        </span>
        <div className="hidden sm:flex items-center gap-3 text-[11px] opacity-80">
          <span>Collection</span>
          <span>Lookbook</span>
          <span>Panier (0)</span>
        </div>
      </div>

      {/* Editorial Fashion Hero */}
      {theme.heroImageSrc ? (
        <div className={`relative overflow-hidden ${large ? 'h-56 sm:h-64' : 'h-40'}`} style={{ backgroundColor: accent }}>
          <img
            src={theme.heroImageSrc}
            alt={`${theme.name} — Aperçu boutique mode`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent" />
          <div className={`relative z-10 h-full flex flex-col justify-end ${large ? 'p-5' : 'p-3.5'} text-white`}>
            <p className="text-[10px] font-semibold uppercase tracking-widest opacity-85">
              {theme.fashionCategory || 'Prêt-à-porter'}
            </p>
            <h4 className={`${large ? 'text-2xl' : 'text-base'} font-extrabold leading-tight mt-0.5`}>
              Collection {brandName}
            </h4>
            <div className="flex items-center justify-between gap-2 mt-2">
              <p className="text-[11px] opacity-90 truncate">
                {publishedSynced.length > 0
                  ? `${publishedSynced.length} pièce(s) prêtes à commander`
                  : 'Nouvelle collection WooCommerce'}
              </p>
              <span
                className="inline-block px-3 py-1 text-[11px] font-bold shrink-0"
                style={{
                  backgroundColor: accent,
                  color: '#FFFFFF',
                  borderRadius: theme.r,
                }}
              >
                Découvrir
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div
          className={large ? 'px-5 py-8' : 'px-4 py-5'}
          style={{ backgroundColor: accent, color: heroBtnColor }}
        >
          <h4 className={large ? 'text-2xl font-extrabold' : 'text-lg font-extrabold'}>
            Collection {brandName}
          </h4>
          <p className="text-xs opacity-90 mt-1 mb-3">
            {publishedSynced.length > 0
              ? `${publishedSynced.length} produit(s) en boutique · Prêt à commander`
              : 'Des vêtements confectionnés au Maroc.'}
          </p>
          <span
            className="inline-block px-3 py-1.5 text-[11px] font-bold"
            style={{
              backgroundColor: heroBtnColor,
              color: accent,
              borderRadius: theme.r,
            }}
          >
            Découvrir
          </span>
        </div>
      )}

      {/* Apparel Product Grid with Swatches */}
      <div className="grid grid-cols-3 gap-2 p-3" style={{ backgroundColor: theme.bg }}>
        {cards.map((c) => (
          <div
            key={c.key}
            className="p-2 text-center border border-black/5"
            style={{ backgroundColor: theme.card, borderRadius: theme.r }}
          >
            {c.customImageSrc ? (
              <img
                src={c.customImageSrc}
                alt={c.name}
                referrerPolicy="no-referrer"
                className={`${large ? 'h-20' : 'h-12'} w-full object-cover rounded mx-auto`}
              />
            ) : (
              <ProductIconSvg
                shape={c.shape}
                color={c.colorHex}
                className={large ? 'w-full h-20' : 'w-full h-12'}
              />
            )}
            <div className="flex justify-center gap-1 mt-1.5" aria-hidden="true">
              <span className="w-2 h-2 rounded-full bg-[#1B1B1F]" />
              <span className="w-2 h-2 rounded-full bg-[#CDB78F]" />
              <span className="w-2 h-2 rounded-full border border-black/20 bg-[#F3F1EC]" />
            </div>
            <p className="text-[10px] font-semibold mt-1 truncate">{c.name}</p>
            <p className="text-[10px] font-bold tabular-nums opacity-85">{c.priceLabel}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Browser canvas logo helpers (ported from index_fcfe0b9c.html) ---------- */

const STAR_POINTS =
  '90,50 70.33,58.42 78.28,78.28 58.42,70.33 50,90 41.58,70.33 21.72,78.28 29.67,58.42 10,50 29.67,41.58 21.72,21.72 41.58,29.67 50,10 58.42,29.67 78.28,21.72 70.33,41.58';

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image unreadable'));
    img.src = src;
  });
}

function toCanvas(img: HTMLImageElement, maxDim: number): HTMLCanvasElement {
  let w = img.naturalWidth;
  let h = img.naturalHeight;
  if (!w || !h || (w <= 300 && h <= 300 && /^data:image\/svg/.test(img.src))) {
    w = h = maxDim;
  }
  const scale = Math.min(1, maxDim / Math.max(w, h));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * scale));
  c.height = Math.max(1, Math.round(h * scale));
  const ctx = c.getContext('2d');
  ctx?.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

function hasAlpha(c: HTMLCanvasElement): boolean {
  const ctx = c.getContext('2d');
  if (!ctx) return false;
  const data = ctx.getImageData(0, 0, c.width, c.height).data;
  for (let i = 3; i < data.length; i += 4) {
    if (data[i] < 250) return true;
  }
  return false;
}

function mapCanvas(
  c: HTMLCanvasElement,
  fn: (data: Uint8ClampedArray, idx: number) => void
): HTMLCanvasElement {
  const n = document.createElement('canvas');
  n.width = c.width;
  n.height = c.height;
  const ctx = n.getContext('2d');
  if (!ctx) return n;
  ctx.drawImage(c, 0, 0);
  const imgData = ctx.getImageData(0, 0, n.width, n.height);
  for (let i = 0; i < imgData.data.length; i += 4) {
    fn(imgData.data, i);
  }
  ctx.putImageData(imgData, 0, 0);
  return n;
}

function cleanWhiteBackground(c: HTMLCanvasElement): HTMLCanvasElement {
  return mapCanvas(c, (a, i) => {
    const m = Math.min(a[i], a[i + 1], a[i + 2]);
    if (m > 240) a[i + 3] = 0;
    else if (m > 212) a[i + 3] = Math.round((a[i + 3] * (240 - m)) / 28);
  });
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function dominantHex(c: HTMLCanvasElement): string {
  const ctx = c.getContext('2d');
  if (!ctx) return '#1F2A4D';
  const a = ctx.getImageData(0, 0, c.width, c.height).data;
  let r = 0;
  let g = 0;
  let b = 0;
  let count = 0;
  for (let i = 0; i < a.length; i += 4) {
    if (a[i + 3] > 200 && Math.min(a[i], a[i + 1], a[i + 2]) < 235) {
      r += a[i];
      g += a[i + 1];
      b += a[i + 2];
      count++;
    }
  }
  if (!count) return '#1F2A4D';
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.round(v / count).toString(16).padStart(2, '0'))
      .join('')
  );
}

function tintCanvas(c: HTMLCanvasElement, rgb: [number, number, number]): HTMLCanvasElement {
  return mapCanvas(c, (a, i) => {
    a[i] = rgb[0];
    a[i + 1] = rgb[1];
    a[i + 2] = rgb[2];
  });
}

function badgeCanvas(c: HTMLCanvasElement, bg: string, round: boolean): HTMLCanvasElement {
  const n = document.createElement('canvas');
  n.width = 600;
  n.height = 600;
  const ctx = n.getContext('2d');
  if (!ctx) return n;
  ctx.fillStyle = bg;
  ctx.beginPath();
  if (round) {
    ctx.arc(300, 300, 300, 0, Math.PI * 2);
  } else {
    ctx.roundRect(0, 0, 600, 600, 80);
  }
  ctx.fill();
  const fg: [number, number, number] = luminance(bg) > 0.65 ? [27, 27, 31] : [255, 255, 255];
  const tinted = tintCanvas(c, fg);
  const k = Math.min(360 / tinted.width, 360 / tinted.height);
  ctx.drawImage(tinted, 300 - (tinted.width * k) / 2, 300 - (tinted.height * k) / 2, tinted.width * k, tinted.height * k);
  return n;
}

export async function generateLogoVariantsFromSource(
  src: string
): Promise<{ variants: BrandLogoVariant[]; dominant: string; bgCleaned: boolean }> {
  const img = await loadImage(src);
  let c = toCanvas(img, 800);
  let bgCleaned = false;
  if (!hasAlpha(c)) {
    c = cleanWhiteBackground(c);
    bgCleaned = true;
  }
  const dom = dominantHex(c);
  const fg = luminance(dom) > 0.65 ? '#1B1B1F' : '#FFFFFF';
  const makeItem = (
    idSuffix: string,
    label: string,
    canvas: HTMLCanvasElement,
    bg: string | null,
    kind: 'up' | 'var'
  ): BrandLogoVariant => ({
    id: `lg_${idSuffix}_${Date.now()}`,
    kind,
    label,
    src: canvas.toDataURL('image/png'),
    w: canvas.width,
    h: canvas.height,
    c1: dom,
    c2: fg,
    bg,
  });

  const variants: BrandLogoVariant[] = [
    makeItem('orig', 'Original', c, null, 'up'),
    makeItem('blk', 'Noir', tintCanvas(c, [27, 27, 31]), null, 'var'),
    makeItem('wht', 'Blanc', tintCanvas(c, [255, 255, 255]), '#073938', 'var'),
    makeItem('dom', 'Couleur de marque', tintCanvas(c, hexToRgb(dom)), null, 'var'),
    makeItem('pill', 'Pastille', badgeCanvas(c, dom, true), null, 'var'),
    makeItem('sq', 'Carré', badgeCanvas(c, dom, false), null, 'var'),
  ];

  return { variants, dominant: dom, bgCleaned };
}

export async function generateAiVariantFromLogo(
  baseSrc: string,
  brandName: string,
  variantKind: 'icon' | 'horiz' | 'emb',
  dominantHexColor: string
): Promise<BrandLogoVariant> {
  const img = await loadImage(baseSrc);
  const c = toCanvas(img, 600);
  const out = document.createElement('canvas');

  if (variantKind === 'icon') {
    out.width = 600;
    out.height = 600;
    const x = out.getContext('2d')!;
    x.save();
    x.beginPath();
    x.arc(300, 300, 290, 0, Math.PI * 2);
    x.clip();
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, 600, 600);
    const k = Math.max(600 / c.width, 600 / c.height) * 0.9;
    x.drawImage(c, 300 - (c.width * k) / 2, 300 - (c.height * k) / 2, c.width * k, c.height * k);
    x.restore();
    x.lineWidth = 14;
    x.strokeStyle = dominantHexColor;
    x.beginPath();
    x.arc(300, 300, 293, 0, Math.PI * 2);
    x.stroke();
    return {
      id: `lg_ai_icon_${Date.now()}`,
      kind: 'var',
      label: 'Icône seule (IA)',
      src: out.toDataURL('image/png'),
      w: 600,
      h: 600,
      c1: dominantHexColor,
      c2: '#FFFFFF',
      bg: null,
    };
  }

  if (variantKind === 'horiz') {
    out.width = 1200;
    out.height = 360;
    const x = out.getContext('2d')!;
    const k = 300 / c.height;
    x.drawImage(c, 30, 30, c.width * k, 300);
    const left = 60 + c.width * k;
    x.fillStyle = dominantHexColor;
    x.textBaseline = 'middle';
    let fs = 120;
    x.font = `900 ${fs}px Arial, sans-serif`;
    const w = x.measureText(brandName.toUpperCase()).width;
    const avail = 1150 - left;
    if (w > avail) {
      fs = Math.floor((fs * avail) / w);
      x.font = `900 ${fs}px Arial, sans-serif`;
    }
    x.fillText(brandName.toUpperCase(), left, 180);
    return {
      id: `lg_ai_horiz_${Date.now()}`,
      kind: 'var',
      label: 'Version horizontale (IA)',
      src: out.toDataURL('image/png'),
      w: 1200,
      h: 360,
      c1: dominantHexColor,
      c2: '#FFFFFF',
      bg: null,
    };
  }

  const rgb = hexToRgb(dominantHexColor);
  const emb = mapCanvas(c, (a, i) => {
    const l = (a[i] + a[i + 1] + a[i + 2]) / 3;
    const on = a[i + 3] > 128 && l < 225;
    a[i] = rgb[0];
    a[i + 1] = rgb[1];
    a[i + 2] = rgb[2];
    a[i + 3] = on ? 255 : 0;
  });
  return {
    id: `lg_ai_emb_${Date.now()}`,
    kind: 'var',
    label: 'Broderie simplifiée (IA)',
    src: emb.toDataURL('image/png'),
    w: emb.width,
    h: emb.height,
    c1: dominantHexColor,
    c2: '#FFFFFF',
    bg: null,
  };
}

export async function cleanJpgForSimulator(dataUrl: string): Promise<{ src: string; w: number; h: number }> {
  const img = await loadImage(dataUrl);
  const c = toCanvas(img, 1000);
  const cleaned = cleanWhiteBackground(c);
  return { src: cleaned.toDataURL('image/png'), w: cleaned.width, h: cleaned.height };
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function symbolSvg(symbol: string, color: string, initial: string): string {
  if (symbol === 'soleil') {
    let rays = '';
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      rays += `<line x1="${(120 + 30 * Math.cos(a)).toFixed(1)}" y1="${(92 + 30 * Math.sin(a)).toFixed(1)}" x2="${(120 + 44 * Math.cos(a)).toFixed(1)}" y2="${(92 + 44 * Math.sin(a)).toFixed(1)}" stroke="${color}" stroke-width="6" stroke-linecap="round"/>`;
    }
    return `<circle cx="120" cy="92" r="20" fill="${color}"/>${rays}`;
  }
  if (symbol === 'montagne') {
    return `<polygon points="68,128 108,60 132,100 148,76 172,128" fill="${color}"/>`;
  }
  if (symbol === 'arche') {
    return `<path d="M82 130V96A38 38 0 0 1 158 96V130" fill="none" stroke="${color}" stroke-width="8"/><path d="M100 130V98A20 20 0 0 1 140 98V130" fill="none" stroke="${color}" stroke-width="6"/>`;
  }
  if (symbol === 'etoile') {
    return `<g transform="translate(76 48) scale(.88)"><polygon points="${STAR_POINTS}" fill="${color}"/></g>`;
  }
  if (symbol === 'couronne') {
    return `<polygon points="76,126 84,70 104,98 120,64 136,98 156,70 164,126" fill="${color}"/>`;
  }
  return `<text x="120" y="122" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="78" fill="${color}">${escapeXml(initial)}</text>`;
}

export function generateAiLogoProposal(
  params: {
    brandName: string;
    style: string;
    symbol: string;
    c1: string;
    c2: string;
  },
  seed: number,
  indexNumber: number
): BrandLogoVariant {
  const name = (params.brandName || 'MARQUE').toUpperCase();
  const ini = name.charAt(0) || 'A';
  const len = name.length;
  const fs = clamp(26 - Math.max(0, len - 6) * 2, 12, 26);
  const tl = Math.min(len * fs * 0.78, 176);
  const odd = seed % 2 === 1;
  const c1 = params.c1;
  const c2 = params.c2;

  let body = '';
  const nameTag = (y: number, col: string) =>
    `<text x="120" y="${y}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="${fs}" fill="${col}" textLength="${tl}" lengthAdjust="spacingAndGlyphs">${escapeXml(name)}</text>`;

  if (params.style === 'emblème') {
    const a = odd ? c2 : c1;
    const b = odd ? c1 : c2;
    body = `<path d="M40 28H200V130Q200 188 120 214Q40 188 40 130Z" fill="${a}"/>${symbolSvg(params.symbol, b, ini)}<rect x="40" y="150" width="160" height="34" fill="${b}"/><text x="120" y="174" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="${Math.min(fs, 20)}" fill="${a}">${escapeXml(name)}</text>`;
  } else if (params.style === 'typographique') {
    body = `<text x="120" y="130" text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" font-size="${clamp(52 - Math.max(0, len - 5) * 4, 20, 52)}" fill="${c1}">${escapeXml(name)}</text><rect x="40" y="${odd ? 150 : 146}" width="${odd ? 160 : 90}" height="8" fill="${c2}"/>`;
  } else if (params.style === 'géométrique') {
    body = `<g transform="translate(20 8) scale(2)"><polygon points="${STAR_POINTS}" fill="${c1}"/><circle cx="50" cy="50" r="${odd ? 20 : 14}" fill="${c2}"/></g>${nameTag(224, c1)}`;
  } else if (params.style === 'minimaliste') {
    body = `${symbolSvg(params.symbol, c1, ini)}<rect x="60" y="156" width="120" height="3" fill="${c2}"/>${nameTag(190, c1)}`;
  } else {
    body = `<circle cx="120" cy="120" r="${odd ? 104 : 108}" fill="${odd ? c2 : 'none'}" stroke="${c1}" stroke-width="${odd ? 4 : 8}"/><g transform="translate(0 -4)">${symbolSvg(params.symbol, c1, ini)}</g>${nameTag(176, c1)}`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">${body}</svg>`;
  return {
    id: `lg_gen_${Date.now()}_${seed}`,
    kind: 'gen',
    label: `Proposition ${indexNumber}`,
    src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg),
    w: 240,
    h: 240,
    c1,
    c2,
    bg: null,
  };
}

export function buildAiLogoPrompt(
  brandName: string,
  form: {
    style: string;
    symbol: string;
    garment: string;
    mood: string;
    c1: string;
    c2: string;
    extra: string;
  }
): string {
  const colorName = (hex: string) =>
    LOGO_COLORS.find((c) => c.hex.toLowerCase() === hex.toLowerCase())?.name.toLowerCase() || hex;
  const symMap: Record<string, string> = {
    lettre: 'the brand initial',
    soleil: 'a sun',
    montagne: 'a mountain',
    arche: 'a Moroccan arch',
    etoile: 'an eight-point zellige star',
    couronne: 'a crown',
  };
  const styleMap: Record<string, string> = {
    monogramme: 'monogram badge',
    emblème: 'crest emblem',
    minimaliste: 'minimalist',
    typographique: 'wordmark-only typographic',
    géométrique: 'geometric zellige-inspired',
  };
  return `Professional clothing brand logo for "${brandName}", ${form.garment.toLowerCase()} apparel label, ${styleMap[form.style] || form.style} style, featuring ${symMap[form.symbol] || form.symbol}, ${form.mood.toLowerCase()} mood, using only ${colorName(form.c1)} and ${colorName(form.c2)}, flat vector look, centered, transparent background, bold shapes readable at small size for woven labels and embroidery, no mockup, no gradients${form.extra ? `, ${form.extra}` : ''}.`;
}

/* ---------- Textile natural query parser (Step 4) ---------- */

const SYNONYMS = {
  gender: {
    homme: 'homme',
    men: 'homme',
    masculin: 'homme',
    femme: 'femme',
    women: 'femme',
    dame: 'femme',
    feminin: 'femme',
    enfant: 'enfant',
    kid: 'enfant',
    junior: 'enfant',
    unisexe: 'unisexe',
    mixte: 'unisexe',
  } as Record<string, string>,
  style: {
    streetwear: 'streetwear',
    urbain: 'streetwear',
    oversize: 'streetwear',
    sport: 'sport',
    foot: 'sport',
    football: 'sport',
    club: 'sport',
    equipe: 'sport',
    maillot: 'sport',
    premium: 'premium',
    elegant: 'premium',
    chic: 'premium',
    casual: 'casual',
    quotidien: 'casual',
  } as Record<string, string>,
  mode: {
    sublimation: 'sublimation',
    sublime: 'sublimation',
    fullprint: 'sublimation',
    integral: 'sublimation',
  } as Record<string, string>,
  shape: {
    tshirt: 'tee',
    tee: 'tee',
    polo: 'polo',
    hoodie: 'hoodie',
    capuche: 'hoodie',
    sweat: 'sweat',
    pull: 'sweat',
    jogging: 'pants',
    pantalon: 'pants',
    short: 'short',
    veste: 'jacket',
    coupevent: 'jacket',
  } as Record<string, string>,
};

export function filterCatalogByNaturalQuery(products: CatalogProduct[], rawQuery: string) {
  const f = {
    gender: null as string | null,
    style: null as string | null,
    mode: null as string | null,
    shape: null as string | null,
    rest: [] as string[],
  };

  rawQuery
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[\s,;-]+/)
    .filter(Boolean)
    .forEach((word) => {
      if (SYNONYMS.gender[word]) {
        f.gender = SYNONYMS.gender[word];
      } else if (SYNONYMS.style[word]) {
        f.style = SYNONYMS.style[word];
      } else if (SYNONYMS.mode[word]) {
        f.mode = SYNONYMS.mode[word];
      } else if (SYNONYMS.shape[word]) {
        f.shape = SYNONYMS.shape[word];
      } else if (word.length > 2) {
        f.rest.push(word);
      }
    });

  const list = products.filter((p) => {
    if (f.gender && p.gender !== f.gender && p.gender !== 'unisexe') return false;
    if (f.style && !p.style.includes(f.style)) return false;
    if (f.mode && p.mode !== f.mode) return false;
    if (f.shape && p.shape !== f.shape) return false;
    const text = `${p.name} ${p.style} ${p.category}`
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    return f.rest.every((w) => text.includes(w));
  });

  const understood: string[] = [];
  if (f.gender) understood.push(`genre : ${f.gender}`);
  if (f.style) understood.push(`style : ${f.style}`);
  if (f.mode) understood.push(`mode : ${f.mode}`);
  if (f.shape) understood.push(`type : ${f.shape}`);

  return { list, understood };
}

export function getMannequinById(id: number, extraModels: AiModelProfile[] = []) {
  return [...extraModels, ...MANNEQUINS].find((m) => m.id === id) ?? MANNEQUINS[0];
}
