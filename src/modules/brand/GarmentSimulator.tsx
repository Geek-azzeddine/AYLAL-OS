import React, { useMemo, useRef, useState } from 'react';
import { Sparkles, Upload } from 'lucide-react';
import {
  cleanJpgForSimulator,
  getMannequinById,
  ProductIconSvg,
  SIM_ZONES,
} from '../../components/SvgAssets';
import { AlertBanner, Button } from '../../components/ui';
import { DEMO_LOGO_SRC, DEMO_SUBLIMATION_SRC, GARMENT_COLORS, MANNEQUINS } from '../../data/mockData';
import { AiModelAgeGroup, BrandProjectState, CatalogProduct } from '../../types';
import { clamp, readFileAsDataUrl } from '../../utils/helpers';

const SIMULATABLE_SHAPES = new Set(['tee', 'polo', 'hoodie', 'sweat']);

export function GarmentSimulator({
  brandProject,
  products,
  onUpdateProject,
  onSaveSimulation,
  onGoToProducts,
}: {
  brandProject: BrandProjectState;
  products: CatalogProduct[];
  onUpdateProject: (updater: (curr: BrandProjectState) => BrandProjectState) => void;
  onSaveSimulation: (product: CatalogProduct) => void;
  onGoToProducts: () => void;
}) {
  const photoSvgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef<{ dx: number; dy: number } | null>(null);
  const [fileFeedback, setFileFeedback] = useState<{ tone: 'info' | 'warning' | 'error'; msg: string } | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [sexFilter, setSexFilter] = useState<'all' | 'f' | 'h'>(
    brandProject.modelCasting?.preferredSex || 'all'
  );
  const [ageFilter, setAgeFilter] = useState<'all' | AiModelAgeGroup>(
    brandProject.modelCasting?.preferredAgeGroup || 'all'
  );

  const simulatableProducts = useMemo(
    () =>
      brandProject.selectedProductIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is CatalogProduct => Boolean(p && SIMULATABLE_SHAPES.has(p.shape))),
    [brandProject.selectedProductIds, products]
  );

  const filteredMannequins = useMemo(
    () =>
      MANNEQUINS.filter((m) => {
        if (sexFilter !== 'all' && m.g !== sexFilter) return false;
        if (ageFilter !== 'all' && m.ageGroup !== ageFilter) return false;
        return true;
      }),
    [sexFilter, ageFilter]
  );

  const activeProduct =
    simulatableProducts.find((p) => p.id === brandProject.sim.pid) || simulatableProducts[0] || null;

  if (!activeProduct) {
    return (
      <div className="space-y-4">
        <AlertBanner
          tone="warning"
          message="Aucun produit simulable sélectionné. La simulation fonctionne pour les t-shirts, polos, sweats et hoodies."
        />
        <Button onClick={onGoToProducts}>Choisir des produits (étape 4)</Button>
      </div>
    );
  }

  const sim = brandProject.sim;
  const isSub = activeProduct.mode === 'sublimation';
  const mannequin = getMannequinById(sim.manId);

  const selectedLogo =
    brandProject.selectedLogoIndex >= 0 ? brandProject.logos[brandProject.selectedLogoIndex] : null;
  const activeLogoSrc = sim.logoSrc || selectedLogo?.src || DEMO_LOGO_SRC;
  const activeLogoW = sim.logoSrc ? sim.logoW : selectedLogo?.w || 200;
  const activeLogoH = sim.logoSrc ? sim.logoH : selectedLogo?.h || 200;

  const activeDesignSrc = sim.designSrc || DEMO_SUBLIMATION_SRC;
  const activeDesignW = sim.designSrc ? sim.designW : 600;
  const activeDesignH = sim.designSrc ? sim.designH : 600;

  const coverBox = (iw: number, ih: number, bx: number, by: number, bw: number, bh: number, k: number) => {
    const s = Math.max(bw / iw, bh / ih) * k;
    const w = iw * s;
    const h = ih * s;
    return { x: bx + bw / 2 - w / 2, y: by + bh / 2 - h / 2, width: w, height: h };
  };

  const zoneBounds = SIM_ZONES[sim.zone];
  const logoX = clamp(sim.x, zoneBounds.x[0], zoneBounds.x[1]);
  const logoY = clamp(sim.y, zoneBounds.y[0], zoneBounds.y[1]);
  const logoRenderW = sim.size;
  const logoRenderH = sim.size * (activeLogoH / Math.max(1, activeLogoW));

  // Mapping between vector garment coordinates (400x640, chest cx=200 cy=195) and real AI portrait overlay (300x400, chest cx=150 cy=224)
  const photoLogoX = 150 + (logoX - 200) * 0.56;
  const photoLogoY = 224 + (logoY - 195) * 0.56;
  const photoLogoW = logoRenderW * 0.56;
  const photoLogoH = logoRenderH * 0.56;
  const photoZoneRect = {
    x: 150 + (zoneBounds.x[0] - 200) * 0.56 - 6,
    y: 224 + (zoneBounds.y[0] - 195) * 0.56 - 6,
    w: (zoneBounds.x[1] - zoneBounds.x[0]) * 0.56 + 12,
    h: (zoneBounds.y[1] - zoneBounds.y[0]) * 0.56 + 12,
  };
  const photoSubRect = coverBox(activeDesignW, activeDesignH, 92, 168, 116, 176, sim.scale);

  const svgCoordsFromEvent = (
    e: React.PointerEvent<SVGImageElement>,
    targetSvg: SVGSVGElement | null,
    fallback: { x: number; y: number }
  ) => {
    if (!targetSvg) return fallback;
    const pt = targetSvg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const ctm = targetSvg.getScreenCTM();
    if (!ctm) return fallback;
    const transformed = pt.matrixTransform(ctm.inverse());
    return { x: transformed.x, y: transformed.y };
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/svg+xml'].includes(file.type)) {
      setFileFeedback({ tone: 'error', msg: 'Format non pris en charge. Utilisez PNG, SVG ou JPG.' });
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const img = new Image();
      img.onload = async () => {
        const w = img.naturalWidth || 300;
        const h = img.naturalHeight || 300;
        if (isSub) {
          onUpdateProject((bp) => ({
            ...bp,
            sim: { ...bp.sim, designSrc: dataUrl, designW: w, designH: h, scale: 1 },
          }));
          if (file.type !== 'image/svg+xml' && Math.max(w, h) < 2000) {
            setFileFeedback({
              tone: 'warning',
              msg: `Résolution faible (${w} × ${h} px) : l'impression risque d'être floue.`,
            });
          } else {
            setFileFeedback({ tone: 'info', msg: 'Design global chargé sur le gabarit.' });
          }
        } else if (file.type === 'image/jpeg') {
          const cleaned = await cleanJpgForSimulator(dataUrl);
          onUpdateProject((bp) => ({
            ...bp,
            sim: {
              ...bp.sim,
              logoSrc: cleaned.src,
              logoW: cleaned.w,
              logoH: cleaned.h,
              x: zoneBounds.cx,
              y: zoneBounds.cy,
            },
          }));
          setFileFeedback({
            tone: 'warning',
            msg: 'JPG converti : fond blanc supprimé automatiquement.',
          });
        } else {
          onUpdateProject((bp) => ({
            ...bp,
            sim: {
              ...bp.sim,
              logoSrc: dataUrl,
              logoW: w,
              logoH: h,
              x: zoneBounds.cx,
              y: zoneBounds.cy,
            },
          }));
          setFileFeedback({ tone: 'info', msg: 'Logo chargé sur le simulateur.' });
        }
      };
      img.src = dataUrl;
    } catch {
      setFileFeedback({ tone: 'error', msg: 'Impossible de lire ce fichier.' });
    }
  };

  return (
    <div className="space-y-4">
      {/* Product switcher */}
      <div className="flex flex-wrap gap-2">
        {simulatableProducts.map((p) => {
          const active = p.id === activeProduct.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() =>
                onUpdateProject((bp) => ({
                  ...bp,
                  sim: { ...bp.sim, pid: p.id, tab: 'man' },
                }))
              }
              className={`min-h-[38px] px-3.5 rounded-full border text-xs font-semibold cursor-pointer transition-colors ${
                active
                  ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {p.name}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-7 space-y-3">
          <div
            className="rounded-2xl border border-slate-200 p-3 flex items-center justify-center relative overflow-hidden"
            style={{
              background:
                'radial-gradient(120% 90% at 50% 20%, #F8F9FD 0%, #E3E7F3 60%, #D3D8EA 100%)',
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFileUpload(e.dataTransfer?.files?.[0]);
            }}
          >
            <div className="relative w-full max-w-[400px] aspect-[3/4] rounded-xl overflow-hidden shadow-sm bg-[#E6EAF2]">
                <img
                  src={mannequin.imageSrc}
                  alt={`${mannequin.name} (${mannequin.sexLabel}, ${mannequin.age} ans)`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top select-none pointer-events-none"
                />

                {/* Top badges: Model Identity & Selected Garment */}
                <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/90 backdrop-blur px-2.5 py-1 text-[11px] font-bold text-slate-900 shadow-sm">
                    <Sparkles className="w-3 h-3 text-[#0E8C8A]" />
                    {mannequin.name} · {mannequin.age} ans
                  </span>
                  {!isSub && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/80 backdrop-blur px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/50"
                        style={{ backgroundColor: sim.colorHex }}
                      />
                      {sim.colorName}
                    </span>
                  )}
                </div>

                {/* Bottom-right mini cut & color card when inspecting a hoodie/polo/dark color */}
                {!isSub && (activeProduct.shape !== 'tee' || sim.colorHex !== '#F3F1EC') && (
                  <div className="absolute bottom-2.5 right-2.5 rounded-xl bg-white/92 backdrop-blur border border-slate-200 p-2 shadow-sm flex items-center gap-2 pointer-events-none">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 p-1">
                      <ProductIconSvg shape={activeProduct.shape} color={sim.colorHex} className="w-full h-full" />
                    </div>
                    <div className="pr-1">
                      <p className="text-[10px] font-bold text-slate-900 leading-tight">
                        {activeProduct.name}
                      </p>
                      <p className="text-[10px] text-slate-500">Teinte {sim.colorName}</p>
                    </div>
                  </div>
                )}

                {/* Interactive SVG overlay aligned to real AI model's chest */}
                <svg
                  ref={photoSvgRef}
                  viewBox="0 0 300 400"
                  className="absolute inset-0 w-full h-full"
                  role="img"
                  aria-label="Zone d'impression interactive sur mannequin IA"
                >
                  <defs>
                    <clipPath id="aiChestSubClip">
                      <rect x="92" y="168" width="116" height="176" rx="16" />
                    </clipPath>
                  </defs>

                  {isSub ? (
                    <g clipPath="url(#aiChestSubClip)" style={{ mixBlendMode: 'multiply' }}>
                      <image
                        href={activeDesignSrc}
                        x={photoSubRect.x}
                        y={photoSubRect.y}
                        width={photoSubRect.width}
                        height={photoSubRect.height}
                        preserveAspectRatio="none"
                        opacity="0.92"
                      />
                    </g>
                  ) : (
                    <>
                      <rect
                        x={photoZoneRect.x}
                        y={photoZoneRect.y}
                        width={photoZoneRect.w}
                        height={photoZoneRect.h}
                        rx="6"
                        fill="none"
                        stroke="#0E8C8A"
                        strokeWidth="1.2"
                        strokeDasharray="4 3"
                        opacity="0.7"
                        style={{ pointerEvents: 'none' }}
                      />
                      <image
                        href={activeLogoSrc}
                        width={photoLogoW}
                        height={photoLogoH}
                        x={-photoLogoW / 2}
                        y={-photoLogoH / 2}
                        transform={`translate(${photoLogoX} ${photoLogoY}) rotate(${sim.rot})`}
                        preserveAspectRatio="xMidYMid meet"
                        className="cursor-grab touch-none"
                        style={{ mixBlendMode: 'multiply' }}
                        onPointerDown={(e) => {
                          e.preventDefault();
                          try {
                            e.currentTarget.setPointerCapture(e.pointerId);
                          } catch {
                            // ignore capture errors
                          }
                          const pt = svgCoordsFromEvent(e, photoSvgRef.current, {
                            x: photoLogoX,
                            y: photoLogoY,
                          });
                          draggingRef.current = { dx: photoLogoX - pt.x, dy: photoLogoY - pt.y };
                        }}
                        onPointerMove={(e) => {
                          if (!draggingRef.current) return;
                          const pt = svgCoordsFromEvent(e, photoSvgRef.current, {
                            x: photoLogoX,
                            y: photoLogoY,
                          });
                          const nextPx = pt.x + draggingRef.current.dx;
                          const nextPy = pt.y + draggingRef.current.dy;
                          const mappedX = clamp(200 + (nextPx - 150) / 0.56, zoneBounds.x[0], zoneBounds.x[1]);
                          const mappedY = clamp(195 + (nextPy - 224) / 0.56, zoneBounds.y[0], zoneBounds.y[1]);
                          onUpdateProject((bp) => ({ ...bp, sim: { ...bp.sim, x: mappedX, y: mappedY } }));
                        }}
                        onPointerUp={() => {
                          draggingRef.current = null;
                        }}
                        onPointerCancel={() => {
                          draggingRef.current = null;
                        }}
                      />
                    </>
                  )}
                </svg>
              </div>
          </div>

          {/* Interactive AI Model Selector with Sex & Age filters */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Choisir votre mannequin IA (Sexe & Âge)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['all', 'Tous'],
                      ['f', 'Femme'],
                      ['h', 'Homme'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setSexFilter(val)}
                      className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold cursor-pointer ${
                        sexFilter === val
                          ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                          : 'border-slate-300 bg-white text-slate-600'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                  {(
                    [
                      ['all', 'Tout âge'],
                      ['18-25', '18–25'],
                      ['26-40', '26–40'],
                      ['41-55', '41–55'],
                      ['55+', '55+'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAgeFilter(val)}
                      className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold cursor-pointer ${
                        ageFilter === val
                          ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                          : 'border-slate-300 bg-white text-slate-600'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredMannequins.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Aucun mannequin pour cette combinaison sexe/âge.{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setSexFilter('all');
                      setAgeFilter('all');
                    }}
                    className="font-semibold text-[#0E8C8A] hover:underline cursor-pointer"
                  >
                    Tout afficher
                  </button>
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {filteredMannequins.map((m) => {
                    const active = sim.manId === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          onUpdateProject((bp) => ({ ...bp, sim: { ...bp.sim, manId: m.id } }))
                        }
                        className={`flex items-center gap-2.5 p-1.5 rounded-xl border text-left cursor-pointer transition-colors ${
                          active
                            ? 'border-[#0E8C8A] bg-[#E6F4F3] ring-1 ring-[#0E8C8A]/25'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <img
                          src={m.imageSrc}
                          alt={m.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-12 rounded-lg object-cover object-top shrink-0 bg-[#E6EAF2]"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {m.name.split(' · ')[0]}
                          </p>
                          <p className="text-[11px] text-slate-600">
                            {m.sexLabel} · {m.age} ans
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">{m.morph}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          <p className="text-xs text-slate-500">
            Mannequin actif : <strong>{mannequin.name}</strong> ({mannequin.sexLabel}, {mannequin.age} ans, morphologie {mannequin.morph}). Glissez votre logo directement sur la zone poitrine.
          </p>
        </div>

        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
          {!isSub && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-900">Couleur du vêtement</h3>
              <div className="flex flex-wrap gap-2">
                {GARMENT_COLORS.map((c) => {
                  const active = sim.colorHex === c.hex;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      title={c.name}
                      aria-label={c.name}
                      onClick={() =>
                        onUpdateProject((bp) => ({
                          ...bp,
                          sim: { ...bp.sim, colorName: c.name, colorHex: c.hex },
                        }))
                      }
                      className={`w-9 h-9 rounded-full border-2 border-white cursor-pointer transition-shadow ${
                        active ? 'ring-2 ring-[#0E8C8A] shadow' : 'ring-1 ring-slate-300'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900">
              {isSub ? 'Votre design global (sublimation)' : 'Votre logo'}
            </h3>
            <label className="block border-2 border-dashed border-[#0E8C8A]/45 bg-[#E6F4F3]/40 hover:bg-[#E6F4F3]/70 rounded-xl p-4 text-center cursor-pointer transition-colors">
              <input
                type="file"
                accept="image/png,image/svg+xml,image/jpeg"
                className="sr-only"
                onChange={(e) => {
                  handleFileUpload(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <Upload className="w-5 h-5 text-[#0E8C8A] mx-auto mb-1" />
              <span className="block text-sm font-bold text-slate-900">
                {isSub ? 'Déposez votre design ici' : 'Déposez un autre logo'}
              </span>
              <span className="block text-xs text-slate-600 mt-0.5">
                {isSub
                  ? 'PNG ou JPG haute résolution (3000 px conseillés)'
                  : 'PNG ou SVG transparent. JPG converti avec suppression du fond blanc.'}
              </span>
            </label>
            {fileFeedback && (
              <AlertBanner
                tone={fileFeedback.tone}
                message={fileFeedback.msg}
                onClose={() => setFileFeedback(null)}
              />
            )}
          </div>

          {!isSub ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Emplacement
                </span>
                <div className="flex gap-2">
                  {(['centre', 'coeur'] as const).map((zk) => (
                    <button
                      key={zk}
                      type="button"
                      onClick={() => {
                        const z = SIM_ZONES[zk];
                        onUpdateProject((bp) => ({
                          ...bp,
                          sim: { ...bp.sim, zone: zk, x: z.cx, y: z.cy, size: z.size, rot: 0 },
                        }));
                      }}
                      className={`px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer ${
                        sim.zone === zk
                          ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                          : 'border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      {SIM_ZONES[zk].label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Taille</span>
                  <span className="font-mono tabular-nums">{sim.size} px</span>
                </div>
                <input
                  type="range"
                  min={24}
                  max={170}
                  value={sim.size}
                  onChange={(e) =>
                    onUpdateProject((bp) => ({
                      ...bp,
                      sim: { ...bp.sim, size: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#0E8C8A]"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Rotation</span>
                  <span className="font-mono tabular-nums">{sim.rot}°</span>
                </div>
                <input
                  type="range"
                  min={-45}
                  max={45}
                  value={sim.rot}
                  onChange={(e) =>
                    onUpdateProject((bp) => ({
                      ...bp,
                      sim: { ...bp.sim, rot: Number(e.target.value) },
                    }))
                  }
                  className="w-full accent-[#0E8C8A]"
                />
              </label>

              <p className="text-xs text-slate-500">
                Faites glisser le logo directement sur le t-shirt du mannequin.
              </p>
            </div>
          ) : (
            <label className="block space-y-1">
              <div className="flex justify-between text-xs text-slate-600">
                <span>Échelle du motif</span>
                <span className="font-mono tabular-nums">{Math.round(sim.scale * 100)} %</span>
              </div>
              <input
                type="range"
                min={100}
                max={300}
                value={Math.round(sim.scale * 100)}
                onChange={(e) =>
                  onUpdateProject((bp) => ({
                    ...bp,
                    sim: { ...bp.sim, scale: Number(e.target.value) / 100 },
                  }))
                }
                className="w-full accent-[#0E8C8A]"
              />
              <p className="text-xs text-slate-500">
                Le design couvre tout le vêtement : pas de nuancier.
              </p>
            </label>
          )}

          {savedToast && (
            <AlertBanner tone="success" message={savedToast} onClose={() => setSavedToast(null)} />
          )}

          <Button
            fullWidth
            onClick={() => {
              onSaveSimulation(activeProduct);
              setSavedToast(`Simulation enregistrée avec ${mannequin.name} pour « ${activeProduct.name} ».`);
            }}
          >
            Enregistrer cette simulation
          </Button>
          <p className="text-xs text-slate-500 text-center tabular-nums">
            {sim.saved.length} simulation{sim.saved.length > 1 ? 's' : ''} enregistrée
            {sim.saved.length > 1 ? 's' : ''} pour le lancement de la boutique.
          </p>
        </div>
      </div>
    </div>
  );
}
