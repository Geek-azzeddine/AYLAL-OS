import { useState } from 'react';
import { Check, Lock, Megaphone, Sparkles, Tag } from 'lucide-react';
import { AlertBanner, Button, Card, FormField, TextInput } from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import {
  createAdCampaign,
  getAllPromos,
  getBrandProject,
  getCampaignsByUser,
  getCatalogProducts,
} from '../../services';
import { AdCampaign } from '../../types';
import { formatMad } from '../../utils/helpers';
import { navigateTo } from '../../utils/router';

const CHANNELS: AdCampaign['channel'][] = ['Instagram', 'Facebook', 'Google', 'TikTok', 'WhatsApp'];

export function AdsManagerPage() {
  const { currentUser, db, refresh } = useStudio();
  const [wizardStep, setWizardStep] = useState(1);
  const [channel, setChannel] = useState<AdCampaign['channel']>('WhatsApp');
  const [selectedProdIds, setSelectedProdIds] = useState<number[]>([11]);
  const [selectedSyncedNames, setSelectedSyncedNames] = useState<string[]>([]);
  const [locations, setLocations] = useState('Maroc · Casablanca, Rabat');
  const [ageRange, setAgeRange] = useState('18-34 ans');
  const [interests, setInterests] = useState('Streetwear · sport');
  const [dailyBudgetMad, setDailyBudgetMad] = useState(150);
  const [durationDays, setDurationDays] = useState(14);
  const [metaConnected, setMetaConnected] = useState(true);
  const [headline, setHeadline] = useState('Découvrez notre nouvelle collection livrée partout au Maroc.');
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; msg: string } | null>(null);

  if (!currentUser) return null;

  const isAylal = currentUser.clientTier === 'aylal_client';
  const isSubActive = currentUser.subscriptionStatus === 'active';
  const canLaunchAds = isAylal || isSubActive;

  const products = getCatalogProducts();
  const brandProject = getBrandProject(currentUser.id);
  const syncedProducts = brandProject.syncedProducts || [];
  const campaigns = getCampaignsByUser(currentUser.id);

  // Match studioFeaturesService.ts fee logic: 5% for Client AYLAL, 12% for SaaS Studio subscribers
  const feePct = isAylal ? db.settings.adsFeePercent : 12;
  const totalMediaBudget = dailyBudgetMad * durationDays;
  const aylaFeeMad = Math.round((totalMediaBudget * feePct) / 100);

  const eligiblePromos = getAllPromos().filter(
    (p) =>
      p.active &&
      (p.target === 'all' ||
        (isAylal && p.target === 'aylal_client') ||
        (!isAylal && p.target === 'studio_client'))
  );

  if (!canLaunchAds) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Ads manager</h1>
          <p className="text-sm text-slate-600 mt-1">
            Campagnes publicitaires clés en main Meta, Google, TikTok & WhatsApp.
          </p>
        </div>

        <Card className="border-amber-200 bg-amber-50/70 space-y-4">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-base">
            <Lock className="w-5 h-5" />
            <span>Activez votre formule SaaS ou produisez avec AYLAL</span>
          </div>
          <p className="text-sm text-amber-900/90 max-w-2xl">
            Votre compte <strong>{currentUser.companyName}</strong> n’a pas encore d’abonnement actif.
            Souscrivez à une formule Studio SaaS pour lancer vos annonces (commission agence 12 %), ou
            lancez votre production sur <strong>aylal.com</strong> pour bénéficier du tarif préférentiel{' '}
            <strong>Client AYLAL ({db.settings.adsFeePercent} %)</strong>.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => navigateTo('/plans')}>
              Choisir un abonnement Studio SaaS
            </Button>
            <Button variant="secondary" onClick={() => navigateTo('/orders')}>
              Commander sur aylal.com ({db.settings.adsFeePercent} % Ads)
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const handleLaunchCampaign = () => {
    setFeedback(null);
    const res = createAdCampaign(currentUser.id, {
      channel,
      productIds: selectedProdIds,
      locations,
      ageRange,
      interests,
      dailyBudgetMad,
      durationDays,
      metaConnected,
      headline,
      status: 'active',
    });
    if (!res.ok) {
      setFeedback({ tone: 'error', msg: res.error || 'Création impossible.' });
      return;
    }
    refresh();
    setFeedback({
      tone: 'success',
      msg: `Campagne ${channel} lancée (${formatMad(dailyBudgetMad)}/jour pendant ${durationDays} jours · Frais agence ${feePct} %).`,
    });
    setWizardStep(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Ads manager · Nouvelle campagne
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Assistant en 5 étapes · Commission agence transparente de {feePct} %.
          </p>
        </div>
        {isAylal ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-[#E6F4F3] text-[#073938]">
            <Sparkles className="w-3.5 h-3.5 text-[#E8A33D]" />
            Client AYLAL · Tarif préférentiel {feePct} %
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-full bg-slate-100 text-slate-800 border border-slate-200">
            Studio SaaS · Frais standard {feePct} %
          </span>
        )}
      </div>

      {!isAylal && (
        <Card className="bg-amber-50/70 border-amber-200 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5 max-w-2xl">
            <p className="text-sm font-bold text-amber-950 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#E8A33D]" />
              Réduisez vos frais publicitaires de 12 % à {db.settings.adsFeePercent} % avec AYLAL
            </p>
            <p className="text-xs text-amber-900/90">
              Tous les abonnés SaaS accèdent à l’Ads Manager complet. En produisant vos articles avec la
              manufacture aylal.com, vous passez Client AYLAL ({db.settings.adsFeePercent} % de frais Ads,
              -15 % sur les tokens vidéo et Studio Photo illimité).
            </p>
          </div>
          <Button size="sm" onClick={() => navigateTo('/orders')}>
            Découvrir la fabrication aylal.com
          </Button>
        </Card>
      )}

      {eligiblePromos.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {eligiblePromos.map((promo) => (
            <div
              key={promo.id}
              className="inline-flex items-center gap-2 rounded-xl border border-[#0E8C8A]/30 bg-[#E6F4F3]/70 px-3 py-1.5 text-xs text-[#073938]"
            >
              <Tag className="w-3.5 h-3.5 text-[#0E8C8A]" />
              <span className="font-mono font-extrabold">{promo.code}</span>
              <span>· {promo.title}</span>
              <span className="font-bold">(-{promo.discountPercent} %)</span>
            </div>
          ))}
        </div>
      )}

      {feedback && (
        <AlertBanner
          tone={feedback.tone}
          message={feedback.msg}
          onClose={() => setFeedback(null)}
        />
      )}

      {/* 5-step indicator */}
      <div className="flex flex-wrap gap-2">
        {[
          '1. Objectif',
          '2. Produits',
          '3. Audience',
          '4. Budget & frais',
          '5. Publication',
        ].map((lbl, idx) => {
          const n = idx + 1;
          const active = wizardStep === n;
          return (
            <button
              key={lbl}
              type="button"
              onClick={() => setWizardStep(n)}
              className={`px-3.5 py-2 rounded-full border text-xs font-bold cursor-pointer ${
                active
                  ? 'border-[#0E8C8A] bg-[#0E8C8A] text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {lbl}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-7 space-y-5">
          {wizardStep === 1 && (
            <div className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900">1. Où diffuser ?</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {CHANNELS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setChannel(c)}
                    className={`rounded-xl border px-4 py-3 text-sm font-bold cursor-pointer text-left ${
                      channel === c
                        ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {wizardStep === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">2. Produits à promouvoir</h2>

              {syncedProducts.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#0E8C8A]">
                    Vos produits boutique (synchronisés AYLAL & importés)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {syncedProducts.map((sp) => {
                      const on = selectedSyncedNames.includes(sp.id);
                      return (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() =>
                            setSelectedSyncedNames((prev) =>
                              on ? prev.filter((id) => id !== sp.id) : [...prev, sp.id]
                            )
                          }
                          className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold text-left cursor-pointer flex items-center justify-between ${
                            on
                              ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                              : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          <span className="truncate pr-2">
                            {sp.productName} · {formatMad(sp.retailPriceMad)}
                          </span>
                          {on && <Check className="w-4 h-4 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Références catalogue AYLAL
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {products.slice(0, 6).map((p) => {
                    const on = selectedProdIds.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() =>
                          setSelectedProdIds((prev) =>
                            on ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                          )
                        }
                        className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold text-left cursor-pointer flex items-center justify-between ${
                          on
                            ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                            : 'border-slate-200 bg-white text-slate-700'
                        }`}
                      >
                        <span>{p.name}</span>
                        {on && <Check className="w-4 h-4" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <FormField label="Accroche publicitaire">
                <TextInput value={headline} onChange={(e) => setHeadline(e.target.value)} />
              </FormField>
            </div>
          )}

          {wizardStep === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">3. Audience cible</h2>
              <FormField label="Zones géographiques">
                <TextInput value={locations} onChange={(e) => setLocations(e.target.value)} />
              </FormField>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField label="Tranche d’âge">
                  <TextInput value={ageRange} onChange={(e) => setAgeRange(e.target.value)} />
                </FormField>
                <FormField label="Centres d’intérêt">
                  <TextInput value={interests} onChange={(e) => setInterests(e.target.value)} />
                </FormField>
              </div>
            </div>
          )}

          {wizardStep === 4 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">
                4. Budget & Commission agence ({feePct} %)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField label="Budget quotidien (MAD)">
                  <TextInput
                    type="number"
                    min={50}
                    value={dailyBudgetMad}
                    onChange={(e) => setDailyBudgetMad(Math.max(50, Number(e.target.value) || 50))}
                  />
                </FormField>
                <FormField label="Durée (jours)">
                  <TextInput
                    type="number"
                    min={1}
                    max={90}
                    value={durationDays}
                    onChange={(e) => setDurationDays(Math.max(1, Number(e.target.value) || 1))}
                  />
                </FormField>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Budget média Meta/Google</span>
                  <span className="font-bold tabular-nums">{formatMad(totalMediaBudget)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    Commission agence ({feePct} % {isAylal ? '· Client AYLAL' : '· Studio SaaS'})
                  </span>
                  <span className="font-bold tabular-nums text-[#0E8C8A]">
                    {formatMad(aylaFeeMad)}
                  </span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-slate-200 font-extrabold">
                  <span>Total estimé</span>
                  <span className="tabular-nums">{formatMad(totalMediaBudget + aylaFeeMad)}</span>
                </div>
              </div>
            </div>
          )}

          {wizardStep === 5 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">5. Connexion compte & publication</h2>
              <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={metaConnected}
                  onChange={(e) => setMetaConnected(e.target.checked)}
                  className="accent-[#0E8C8A]"
                />
                <span>Compte publicitaire Meta Business Manager connecté</span>
              </label>
              <Button fullWidth onClick={handleLaunchCampaign}>
                <Megaphone className="w-4 h-4" />
                Lancer la campagne {channel}
              </Button>
            </div>
          )}

          <div className="flex justify-between pt-2">
            {wizardStep > 1 ? (
              <Button variant="secondary" size="sm" onClick={() => setWizardStep((s) => s - 1)}>
                Précédent
              </Button>
            ) : (
              <span />
            )}
            {wizardStep < 5 && (
              <Button size="sm" onClick={() => setWizardStep((s) => s + 1)}>
                Étape suivante
              </Button>
            )}
          </div>
        </Card>

        {/* Live Instagram / Meta Sponsored Ad Preview */}
        <Card className="lg:col-span-5 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Aperçu sponsorisé ({channel})
          </p>
          <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white">
            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-[#0E8C8A] text-white text-[11px] font-bold flex items-center justify-center">
                  {currentUser.avatarInitials}
                </span>
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    {brandProject.brandName || currentUser.companyName}
                  </p>
                  <p className="text-[10px] text-slate-400">Sponsorisé</p>
                </div>
              </div>
              <span className="text-xs font-bold text-[#0E8C8A]">···</span>
            </div>
            <div className="h-44 bg-gradient-to-br from-[#073938] to-[#0E8C8A] p-4 flex flex-col justify-end text-white">
              <span className="text-[10px] uppercase tracking-wider text-[#E8A33D] font-bold">
                {brandProject.launch?.url ? brandProject.launch.url.replace('https://', '') : 'Boutique en ligne'}
              </span>
              <p className="text-base font-extrabold leading-snug mt-1">{headline}</p>
            </div>
            <div className="px-3.5 py-3 flex items-center justify-between bg-slate-50">
              <span className="text-xs font-semibold text-slate-600">{locations}</span>
              <span className="px-3 py-1 rounded-lg bg-[#0E8C8A] text-white text-xs font-bold">
                Commander
              </span>
            </div>
          </div>
        </Card>
      </div>

      {campaigns.length > 0 && (
        <Card className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">Campagnes enregistrées</h2>
          <div className="divide-y divide-slate-200">
            {campaigns.map((c) => (
              <div key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-slate-900">
                      {c.channel} · {c.headline}
                    </p>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        c.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {c.status === 'active' ? 'Active' : c.status === 'paused' ? 'En pause' : 'Brouillon'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {c.locations} · {c.ageRange} · Commission agence {c.aylalFeePercent} %
                  </p>
                </div>
                <span className="font-bold tabular-nums text-[#0E8C8A]">
                  {formatMad(c.dailyBudgetMad)} / jour · {c.durationDays} j
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
