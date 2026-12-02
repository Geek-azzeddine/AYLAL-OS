import { useState } from 'react';
import { Camera, Film, RotateCcw, Sparkles, Wand2 } from 'lucide-react';
import { AlertBanner, Button, Card } from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import { DEMO_SUBLIMATION_SRC, MANNEQUINS, TOKEN_PACKS } from '../../data/mockData';
import {
  generateAiVideo,
  getVideoJobsByUser,
  purchaseTokenPack,
  usePublicPhotoTool,
} from '../../services';
import { calculateVideoTokenCost, formatDate, formatMad } from '../../utils/helpers';
import { navigateTo } from '../../utils/router';

const START_IMAGES = [
  {
    id: 'img_femme_studio',
    title: `${MANNEQUINS[0].name} · Femme ${MANNEQUINS[0].age} ans`,
    src: MANNEQUINS[0].imageSrc,
  },
  {
    id: 'img_homme_studio',
    title: `${MANNEQUINS[1].name} · Homme ${MANNEQUINS[1].age} ans`,
    src: MANNEQUINS[1].imageSrc,
  },
  {
    id: 'img_adulte_studio',
    title: `${MANNEQUINS[2].name} · Lookbook Chic`,
    src: MANNEQUINS[2].imageSrc,
  },
  { id: 'img_mma', title: 'Motif Sublimation · Atelier', src: DEMO_SUBLIMATION_SRC },
];

export function ShootingVideoPage() {
  const { currentUser, db, refresh } = useStudio();
  const [selectedStart, setSelectedStart] = useState(START_IMAGES[0]);
  const [durationSec, setDurationSec] = useState<5 | 10 | 20 | 30>(20);
  const [aspectRatio, setAspectRatio] = useState<'9:16' | '1:1' | '4:5' | '16:9'>('9:16');
  const [quality, setQuality] = useState<'720p' | '1080p' | '4K'>('1080p');
  const [options, setOptions] = useState({
    music: true,
    logo: true,
    endText: true,
    aiLabel: false,
  });
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'warning' | 'error'; msg: string } | null>(null);

  if (!currentUser) return null;

  const isAylal = currentUser.clientTier === 'aylal_client';
  const jobs = getVideoJobsByUser(currentUser.id);
  const tokenCost = calculateVideoTokenCost(durationSec, quality);
  const freePhotoRemaining = Math.max(
    0,
    db.settings.dailyPublicPhotoQuota - currentUser.dailyPhotoQuotaUsed
  );

  const handleGenerateVideo = () => {
    setFeedback(null);
    const res = generateAiVideo(currentUser.id, {
      startImageTitle: selectedStart.title,
      startImageSrc: selectedStart.src,
      durationSec,
      aspectRatio,
      quality,
      options,
      simulateFailure,
    });
    if (!res.ok) {
      setFeedback({ tone: 'error', msg: res.error || 'Génération impossible.' });
      return;
    }
    refresh();
    if (res.data?.status === 'refunded') {
      setFeedback({
        tone: 'warning',
        msg: `Échec simulé : ${res.data.tokenCost} tokens remboursés automatiquement sur votre compte.`,
      });
    } else {
      setFeedback({
        tone: 'success',
        msg: `Vidéo ${durationSec} s (${aspectRatio} · ${quality}) générée pour ${tokenCost} tokens.`,
      });
    }
  };

  const handlePhotoTool = (toolName: string) => {
    const res = usePublicPhotoTool(currentUser.id, toolName);
    if (!res.ok) {
      setFeedback({ tone: 'error', msg: res.error || 'Quota atteint.' });
      return;
    }
    refresh();
    setFeedback({
      tone: 'success',
      msg: isAylal
        ? `Outil « ${toolName} » exécuté (gratuit illimité Client AYLAL).`
        : res.data?.usedTokens
          ? `Outil « ${toolName} » exécuté (1 token débité après quota journalier).`
          : `Outil « ${toolName} » exécuté (quota gratuit du jour).`,
    });
  };

  const handleBuyPack = (packId: string) => {
    const res = purchaseTokenPack(currentUser.id, packId);
    if (!res.ok) {
      setFeedback({ tone: 'error', msg: res.error || 'Achat impossible.' });
      return;
    }
    refresh();
    setFeedback({
      tone: 'success',
      msg: `+${res.data?.tokens} tokens crédités sur votre solde.`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Shooting photo & Générateur vidéo IA
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Transformez vos fiches produits en vidéos Reels/TikTok par tokens et retouchez vos visuels.
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-[#073938] text-white px-4 py-2 text-sm">
          <Sparkles className="w-4 h-4 text-[#E8A33D]" />
          <span className="font-bold tabular-nums">{currentUser.tokens} tokens disponibles</span>
        </div>
      </div>

      {feedback && (
        <AlertBanner
          tone={feedback.tone}
          message={feedback.msg}
          onClose={() => setFeedback(null)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Film className="w-5 h-5 text-[#0E8C8A]" />
              Générateur vidéo IA
            </h2>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-amber-50 text-amber-900 tabular-nums">
              Coût : {tokenCost} tokens
            </span>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              1. Choisir l’image de départ
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {START_IMAGES.map((img) => {
                const active = selectedStart.id === img.id;
                return (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedStart(img)}
                    className={`rounded-xl border p-2 text-left cursor-pointer transition-colors ${
                      active
                        ? 'border-[#0E8C8A] bg-[#E6F4F3]/40 ring-2 ring-[#0E8C8A]/15'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <img
                      src={img.src}
                      alt={img.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-24 object-cover object-top rounded-lg mb-1.5 bg-[#E6EAF2]"
                    />
                    <p className="text-[11px] font-bold text-slate-900 truncate">{img.title}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Durée</p>
              <div className="flex flex-wrap gap-1.5">
                {([5, 10, 20, 30] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDurationSec(d)}
                    className={`px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer tabular-nums ${
                      durationSec === d
                        ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {d} s
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Format</p>
              <div className="flex flex-wrap gap-1.5">
                {(['9:16', '1:1', '4:5', '16:9'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setAspectRatio(r)}
                    className={`px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer tabular-nums ${
                      aspectRatio === r
                        ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Qualité</p>
              <div className="flex flex-wrap gap-1.5">
                {(['720p', '1080p', '4K'] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setQuality(q)}
                    className={`px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer tabular-nums ${
                      quality === q
                        ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Options vidéo</p>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {(
                [
                  ['music', 'Musique d’ambiance'],
                  ['logo', 'Logo incrusté'],
                  ['endText', 'Texte de fin CTA'],
                  ['aiLabel', 'Mention IA discrète'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={options[key]}
                    onChange={(e) =>
                      setOptions((prev) => ({ ...prev, [key]: e.target.checked }))
                    }
                    className="accent-[#0E8C8A]"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <label className="flex items-center gap-2 text-slate-600 cursor-pointer">
              <input
                type="checkbox"
                checked={simulateFailure}
                onChange={(e) => setSimulateFailure(e.target.checked)}
                className="accent-[#0E8C8A]"
              />
              <span>Tester le remboursement automatique en cas d’échec technique</span>
            </label>
            <span className="flex items-center gap-1 text-[#0A6E6C] font-semibold">
              <RotateCcw className="w-3.5 h-3.5" />
              Garantie zéro perte
            </span>
          </div>

          <Button fullWidth onClick={handleGenerateVideo}>
            <Sparkles className="w-4 h-4" />
            Générer la vidéo · {tokenCost} tokens
          </Button>
        </Card>

        <div className="lg:col-span-5 space-y-5">
          <Card className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#0E8C8A]" />
                Outils Photo Studio
              </h2>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#E6F4F3] text-[#073938]">
                {isAylal ? 'Illimité Client AYLAL' : `${freePhotoRemaining}/3 gratuits/jour`}
              </span>
            </div>
            <p className="text-xs text-slate-600">
              {isAylal
                ? 'En tant que Client AYLAL, tous les outils de détourage et mise en scène photo sont gratuits.'
                : '3 utilisations gratuites par jour pour les clients Studio, puis 1 token par image.'}
            </p>
            <div className="grid grid-cols-1 gap-2">
              {[
                'Détourage automatique (fond studio)',
                'Mise sur mannequin AYLAL',
                'Packshot fiche produit HD',
              ].map((tool) => (
                <Button
                  key={tool}
                  size="sm"
                  variant="secondary"
                  fullWidth
                  onClick={() => handlePhotoTool(tool)}
                  className="justify-between"
                >
                  <span>{tool}</span>
                  <Wand2 className="w-3.5 h-3.5 text-[#0E8C8A]" />
                </Button>
              ))}
            </div>
          </Card>

          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Recharger des tokens</h2>
              <button
                type="button"
                onClick={() => navigateTo('/billing')}
                className="text-xs font-semibold text-[#0E8C8A] hover:underline cursor-pointer"
              >
                Voir portefeuille
              </button>
            </div>
            <div className="space-y-2">
              {TOKEN_PACKS.map((pk) => {
                const price = isAylal ? Math.round(pk.priceMad * 0.85) : pk.priceMad;
                return (
                  <div
                    key={pk.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
                  >
                    <div>
                      <span className="font-bold tabular-nums">{pk.tokens} tokens</span>
                      {pk.discountLabel && (
                        <span className="ml-2 text-xs font-semibold text-[#0E8C8A]">
                          {pk.discountLabel}
                        </span>
                      )}
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => handleBuyPack(pk.id)}>
                      {formatMad(price)}
                    </Button>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      <Card className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">Historique de génération vidéo</h2>
        {jobs.length === 0 ? (
          <p className="text-sm text-slate-500">Aucune vidéo générée pour le moment.</p>
        ) : (
          <div className="divide-y divide-slate-200">
            {jobs.map((job) => (
              <div
                key={job.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div>
                  <p className="font-bold text-slate-900">
                    {job.startImageTitle} · {job.durationSec} s ({job.aspectRatio} · {job.quality})
                  </p>
                  <p className="text-xs text-slate-500">{formatDate(job.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono tabular-nums text-slate-600">
                    {job.tokenCost} tokens
                  </span>
                  <span
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                      job.status === 'refunded'
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {job.status === 'refunded' ? 'Remboursé auto' : 'Prête (démo)'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
