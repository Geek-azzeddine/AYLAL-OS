import React, { useMemo, useRef, useState } from 'react';
import { Download, ImagePlus, Palette, Sparkles, Upload } from 'lucide-react';
import {
  cleanJpgForSimulator,
  getMannequinById,
  SIM_ZONES,
} from '../../components/SvgAssets';
import { AlertBanner, Button } from '../../components/ui';
import { DEMO_LOGO_SRC, DEMO_SUBLIMATION_SRC, GARMENT_COLORS, MANNEQUINS } from '../../data/mockData';
import { AiModelAgeGroup, BrandProjectState, CatalogProduct } from '../../types';
import { clamp, readFileAsDataUrl } from '../../utils/helpers';
import {
  buildGarmentTorsoPath,
  getMannequinAnchors,
  renderMannequinMockupPng,
} from './MannequinGarmentLayer';

type MarkingFinish = 'serigraphie' | 'broderie' | 'dtf';

const FINISH_OPTIONS: Array<{ id: MarkingFinish; label: string; hint: string }> = [
  { id: 'serigraphie', label: 'Sérigraphie', hint: 'Encre intégrée à la fibre' },
  { id: 'broderie', label: 'Broderie', hint: 'Relief léger sur poitrine' },
  { id: 'dtf', label: 'DTF', hint: 'Couleurs vives opaques' },
];

export function GarmentSimulator({
  brandProject,
  products,
  onUpdateProject,
  onSaveSimulation,
  onApplyImageToStoreProduct,
}: {
  brandProject: BrandProjectState;
  products: CatalogProduct[];
  onUpdateProject: (updater: (curr: BrandProjectState) => BrandProjectState) => void;
  onSaveSimulation: (product: CatalogProduct) => void;
  onGoToProducts?: () => void;
  onApplyImageToStoreProduct?: (syncedProductId: string, imageDataUrl: string) => void;
}) {
  const photoSvgRef = useRef<SVGSVGElement | null>(null);
  const draggingRef = useRef<{ dx: number; dy: number } | null>(null);
  const [fileFeedback, setFileFeedback] = useState<{ tone: 'info' | 'warning' | 'error'; msg: string } | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [exportingPng, setExportingPng] = useState(false);
  const [markingFinish, setMarkingFinish] = useState<MarkingFinish>('serigraphie');
  const [targetCustomProductId, setTargetCustomProductId] = useState<string>('');
  const [sexFilter, setSexFilter] = useState<'all' | 'f' | 'h'>(
    brandProject.modelCasting?.preferredSex || 'all'
  );
  const [ageFilter, setAgeFilter] = useState<'all' | AiModelAgeGroup>(
    brandProject.modelCasting?.preferredAgeGroup || 'all'
  );

  const customStoreProducts = useMemo(
    () => (brandProject.syncedProducts || []).filter((sp) => sp.source === 'custom'),
    [brandProject.syncedProducts]
  );

  const allMannequins = useMemo(
    () => [...(brandProject.customModels || []), ...MANNEQUINS],
    [brandProject.customModels]
  );

  const filteredMannequins = useMemo(
    () =>
      allMannequins.filter((m) => {
        if (sexFilter !== 'all' && m.g !== sexFilter) return false;
        if (ageFilter !== 'all' && m.ageGroup !== ageFilter) return false;
        return true;
      }),
    [allMannequins, sexFilter, ageFilter]
  );

  const activeProduct: CatalogProduct =
    products.find((p) => p.id === brandProject.sim.pid) ||
    products[0] || {
      id: 1,
      sku: 'AYL-STUDIO-01',
      name: 'Vêtement Studio',
      nameEn: 'Studio Garment',
      category: 'Studio',
      shape: 'tee',
      gender: 'unisexe',
      style: 'casual',
      mode: 'marking',
      moq: 1,
      sizes: ['S', 'M', 'L', 'XL'],
      isActive: true,
    };

  const sim = brandProject.sim;
  const isSub = activeProduct.mode === 'sublimation';
  const mannequin = getMannequinById(sim.manId, brandProject.customModels || []);
  const anchors = getMannequinAnchors(mannequin.id);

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

  // Calibrate logo coordinates cleanly against each mannequin's neck & chest anchors
  const zoneBounds = SIM_ZONES[sim.zone];
  const logoX = clamp(sim.x, zoneBounds.x[0], zoneBounds.x[1]);
  const logoY = clamp(sim.y, zoneBounds.y[0], zoneBounds.y[1]);
  const logoRenderW = sim.size;
  const logoRenderH = sim.size * (activeLogoH / Math.max(1, activeLogoW));

  const refCenterY = anchors.neckDipY + 58;
  const photoLogoX = 150 + (logoX - 200) * 0.56;
  const photoLogoY = refCenterY + (logoY - 195) * 0.56;
  const photoLogoW = logoRenderW * 0.56;
  const photoLogoH = logoRenderH * 0.56;
  const photoZoneRect = {
    x: 150 + (zoneBounds.x[0] - 200) * 0.56 - 6,
    y: refCenterY + (zoneBounds.y[0] - 195) * 0.56 - 6,
    w: (zoneBounds.x[1] - zoneBounds.x[0]) * 0.56 + 12,
    h: (zoneBounds.y[1] - zoneBounds.y[0]) * 0.56 + 12,
  };

  const torsoClipPathD = buildGarmentTorsoPath(anchors);
  const photoSubRect = coverBox(
    activeDesignW,
    activeDesignH,
    anchors.slvOutL - 6,
    anchors.neckTopY - 4,
    anchors.slvOutR - anchors.slvOutL + 12,
    anchors.hemY - anchors.neckTopY + 12,
    sim.scale
  );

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
            setFileFeedback({ tone: 'info', msg: 'Design global appliqué sur le vêtement.' });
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
          setFileFeedback({ tone: 'info', msg: 'Logo chargé sur le mannequin.' });
        }
      };
      img.src = dataUrl;
    } catch {
      setFileFeedback({ tone: 'error', msg: 'Impossible de lire ce fichier.' });
    }
  };

  const logoBlendMode: React.CSSProperties['mixBlendMode'] =
    markingFinish === 'dtf' ? 'normal' : 'multiply';

  const logoFilter =
    markingFinish === 'broderie'
      ? 'drop-shadow(0px 1px 1.2px rgba(0,0,0,0.28))'
      : undefined;

  const handleDownloadComposite = async () => {
    setExportingPng(true);
    try {
      const dataUrl = await renderMannequinMockupPng({
        mannequinImageSrc: mannequin.imageSrc,
        logoSrc: activeLogoSrc,
        logoX: photoLogoX,
        logoY: photoLogoY,
        logoW: photoLogoW,
        logoH: photoLogoH,
        logoRot: sim.rot,
        blendNormal: markingFinish === 'dtf',
      });
      const link = document.createElement('a');
      const cleanBrand = (brandProject.brandName || 'aylal-studio').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      link.download = `${cleanBrand}-${sim.colorName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
      link.href = dataUrl;
      link.click();
      setActionToast(`Visuel haute définition téléchargé en PNG.`);
    } catch {
      setActionToast('Impossible de générer le PNG pour ce fichier image.');
    } finally {
      setExportingPng(false);
    }
  };

  const handleAttachToStoreProduct = async () => {
    if (!onApplyImageToStoreProduct || customStoreProducts.length === 0) return;
    const chosenId = targetCustomProductId || customStoreProducts[0].id;
    setExportingPng(true);
    try {
      const dataUrl = await renderMannequinMockupPng({
        mannequinImageSrc: mannequin.imageSrc,
        logoSrc: activeLogoSrc,
        logoX: photoLogoX,
        logoY: photoLogoY,
        logoW: photoLogoW,
        logoH: photoLogoH,
        logoRot: sim.rot,
        blendNormal: markingFinish === 'dtf',
      });
      onApplyImageToStoreProduct(chosenId, dataUrl);
      const targetName = customStoreProducts.find((p) => p.id === chosenId)?.productName || 'votre produit';
      setActionToast(`Visuel appliqué comme photo principale pour « ${targetName} ».`);
    } catch {
      setActionToast('Erreur lors de la création du visuel produit.');
    } finally {
      setExportingPng(false);
    }
  };

  return (
    <div className="space-y-4">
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

              {/* Top badges: Model Identity & Active Garment Dye */}
              <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none z-10">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/92 backdrop-blur px-2.5 py-1 text-[11px] font-bold text-slate-900 shadow-sm">
                  <Sparkles className="w-3 h-3 text-[#0E8C8A]" />
                  {mannequin.name} · {mannequin.age} ans
                </span>
                {!isSub && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900/85 backdrop-blur px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/60"
                      style={{ backgroundColor: sim.colorHex }}
                    />
                    {sim.colorName}
                  </span>
                )}
              </div>

              {/* Interactive SVG Logo Overlay */}
              <svg
                ref={photoSvgRef}
                viewBox="0 0 300 400"
                className="absolute inset-0 w-full h-full"
                role="img"
                aria-label={`Aperçu logo sur ${mannequin.name}`}
              >
                <defs>
                  <clipPath id="aylGarmentSubClip">
                    <path d={torsoClipPathD} />
                  </clipPath>
                </defs>

                {isSub ? (
                  <g clipPath="url(#aylGarmentSubClip)" style={{ mixBlendMode: 'multiply' }}>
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
                      opacity="0.65"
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
                      style={{
                        mixBlendMode: logoBlendMode,
                        filter: logoFilter,
                      }}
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
                        const mappedX = clamp(
                          200 + (nextPx - 150) / 0.56,
                          zoneBounds.x[0],
                          zoneBounds.x[1]
                        );
                        const mappedY = clamp(
                          195 + (nextPy - refCenterY) / 0.56,
                          zoneBounds.y[0],
                          zoneBounds.y[1]
                        );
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
        </div>

        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
          {!isSub && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">Couleur du vêtement</h3>
                <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                  <span
                    className="w-3 h-3 rounded-full border border-slate-300"
                    style={{ backgroundColor: sim.colorHex }}
                  />
                  {sim.colorName}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {GARMENT_COLORS.map((c) => {
                  const active = sim.colorHex.toLowerCase() === c.hex.toLowerCase();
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
                      className={`w-9 h-9 rounded-full border-2 border-white cursor-pointer transition-transform hover:scale-105 ${
                        active ? 'ring-2 ring-[#0E8C8A] shadow scale-105' : 'ring-1 ring-slate-300'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  );
                })}

                <label
                  title="Choisir une teinte sur mesure"
                  className="inline-flex items-center gap-1.5 px-2.5 h-9 rounded-full border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 cursor-pointer"
                >
                  <Palette className="w-3.5 h-3.5 text-[#0E8C8A]" />
                  <span>Sur mesure</span>
                  <input
                    type="color"
                    value={sim.colorHex}
                    aria-label="Teinte sur mesure"
                    onChange={(e) => {
                      const hex = e.target.value.toUpperCase();
                      onUpdateProject((bp) => ({
                        ...bp,
                        sim: { ...bp.sim, colorName: `Perso (${hex})`, colorHex: hex },
                      }));
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900">
              {isSub ? 'Votre design global (sublimation)' : 'Votre logo sur le vêtement'}
            </h3>

            {!isSub && brandProject.logos.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                {brandProject.logos.map((lg, idx) => {
                  const active = !sim.logoSrc && brandProject.selectedLogoIndex === idx;
                  return (
                    <button
                      key={lg.id}
                      type="button"
                      onClick={() =>
                        onUpdateProject((bp) => ({
                          ...bp,
                          selectedLogoIndex: idx,
                          sim: { ...bp.sim, logoSrc: null },
                        }))
                      }
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                        active
                          ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span
                        className="w-4 h-4 rounded flex items-center justify-center overflow-hidden"
                        style={{ backgroundColor: lg.bg || '#FFFFFF' }}
                      >
                        <img src={lg.src} alt="" className="w-3.5 h-3.5 object-contain" />
                      </span>
                      {lg.label}
                    </button>
                  );
                })}
              </div>
            )}

            <label className="block border-2 border-dashed border-[#0E8C8A]/45 bg-[#E6F4F3]/40 hover:bg-[#E6F4F3]/70 rounded-xl p-3.5 text-center cursor-pointer transition-colors">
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
                {isSub ? 'Déposez votre design ici' : 'Importer un autre logo'}
              </span>
              <span className="block text-xs text-slate-600 mt-0.5">
                {isSub
                  ? 'PNG ou JPG haute résolution (3000 px conseillés)'
                  : 'PNG ou SVG transparent. JPG détouré automatiquement.'}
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
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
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

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Finition marquage
                </span>
                <div className="flex gap-1.5">
                  {FINISH_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      title={opt.hint}
                      onClick={() => setMarkingFinish(opt.id)}
                      className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                        markingFinish === opt.id
                          ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                          : 'border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Taille du logo</span>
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
            </label>
          )}

          {actionToast && (
            <AlertBanner tone="success" message={actionToast} onClose={() => setActionToast(null)} />
          )}

          <div className="space-y-2.5 pt-1">
            <Button
              fullWidth
              onClick={() => {
                onSaveSimulation(activeProduct);
                setActionToast(
                  `Visuel validé avec ${mannequin.name} (${sim.colorName}) pour votre boutique.`
                );
              }}
            >
              Valider ce visuel pour la boutique
            </Button>

            {!isSub && (
              <Button
                fullWidth
                variant="secondary"
                disabled={exportingPng}
                onClick={handleDownloadComposite}
              >
                <Download className="w-4 h-4" />
                {exportingPng ? 'Export en cours…' : 'Télécharger le visuel (PNG)'}
              </Button>
            )}

            {!isSub && onApplyImageToStoreProduct && customStoreProducts.length > 0 && (
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                <p className="text-[11px] font-bold text-slate-700">
                  Utiliser ce mannequin comme photo d’un produit boutique
                </p>
                <div className="flex gap-2">
                  <select
                    value={targetCustomProductId || customStoreProducts[0].id}
                    onChange={(e) => setTargetCustomProductId(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                  >
                    {customStoreProducts.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.productName}
                      </option>
                    ))}
                  </select>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={exportingPng}
                    onClick={handleAttachToStoreProduct}
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    Appliquer
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
