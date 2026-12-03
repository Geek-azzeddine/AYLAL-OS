import { useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  Calculator,
  CheckCircle2,
  Clock,
  Globe,
  Megaphone,
  Package,
  Sparkles,
  Video,
} from 'lucide-react';
import { MarginCalculatorModal } from '../../components/MarginCalculatorModal';
import { Button, Card } from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import {
  getBrandProject,
  getCampaignsByUser,
  getOrdersByUser,
  getSocialPostsByUser,
  getVideoJobsByUser,
} from '../../services';
import { formatMad } from '../../utils/helpers';
import { navigateTo } from '../../utils/router';

const WEEKLY_SALES = [
  { label: 'S-5', valueMad: 8400 },
  { label: 'S-4', valueMad: 11200 },
  { label: 'S-3', valueMad: 14600 },
  { label: 'S-2', valueMad: 13800 },
  { label: 'S-1', valueMad: 17900 },
  { label: 'S0', valueMad: 20500 },
];

export function DashboardPage() {
  const { currentUser, t } = useStudio();
  const [marginModalOpen, setMarginModalOpen] = useState(false);
  if (!currentUser) return null;

  const isAylal = currentUser.clientTier === 'aylal_client';
  const brandProject = getBrandProject(currentUser.id);
  const orders = getOrdersByUser(currentUser.id);
  const campaigns = getCampaignsByUser(currentUser.id);
  const socialPosts = getSocialPostsByUser(currentUser.id);
  const videoJobs = getVideoJobsByUser(currentUser.id);

  const activeOrder = orders[0] || null;
  const maxSale = Math.max(...WEEKLY_SALES.map((w) => w.valueMad));
  const shopSalesMad = isAylal ? 86400 : brandProject.launch?.finished ? 12400 : 0;
  const visits30d = isAylal ? 14820 : brandProject.launch?.finished ? 1940 : 185;
  const costPerContact = campaigns.length > 0 ? 4.2 : null;
  const followers = 840 + socialPosts.length * 48 + videoJobs.length * 120;

  const stepsCompleted = [
    brandProject.domains.length > 0,
    brandProject.selectedLogoIndex >= 0 && brandProject.logos.length > 0,
    Boolean(brandProject.themeId),
    brandProject.selectedProductIds.length > 0 ||
      (brandProject.syncedProducts || []).length > 0 ||
      brandProject.sim.saved.length > 0,
    Boolean(
      brandProject.moroccoReadiness?.codEnabled ||
        brandProject.moroccoReadiness?.cmiEnabled ||
        brandProject.moroccoReadiness?.stripeEnabled ||
        brandProject.moroccoReadiness?.customGateway?.requested
    ),
    Boolean(brandProject.launch?.finished),
    Boolean(brandProject.ompic.consultationRequested || brandProject.ompic.status === 'done'),
  ].filter(Boolean).length;
  const primaryDomain = brandProject.domains.find((d) => d.isPrimary) || brandProject.domains[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {t('welcome')} {currentUser.companyName}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {isAylal
              ? 'Votre activité AYLAL · Production textile, boutique et croissance'
              : 'Votre espace AYLAL Studio · Créez votre marque et préparez votre lancement'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" size="sm" onClick={() => setMarginModalOpen(true)}>
            <Calculator className="w-4 h-4 text-[#0E8C8A]" />
            Simulateur marge COD
          </Button>
          <Button variant="secondary" size="sm" onClick={() => navigateTo('/brand')}>
            {t('openBrandJourney')}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => navigateTo('/ads')}>
            {t('newCampaign')}
          </Button>
          <Button size="sm" onClick={() => navigateTo('/shooting')}>
            <Video className="w-4 h-4" />
            {t('generateVideo')}
          </Button>
        </div>
      </div>

      {/* 4 KPI cards (PDF Page 11) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t('visits30d')}
          </p>
          <p className="text-2xl font-extrabold tabular-nums text-slate-900">
            {visits30d.toLocaleString('fr-FR')}
          </p>
          <p className="text-xs font-semibold text-emerald-700">+18 % ce mois-ci</p>
        </Card>

        <Card className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t('shopSales')}
          </p>
          <p className="text-2xl font-extrabold tabular-nums text-[#0E8C8A]">
            {formatMad(shopSalesMad)}
          </p>
          <p className="text-xs text-slate-500">
            {brandProject.launch?.finished ? 'Boutique active' : 'Lancez votre boutique à l’étape 6'}
          </p>
        </Card>

        <Card className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t('costPerContact')}
          </p>
          <p className="text-2xl font-extrabold tabular-nums text-slate-900">
            {costPerContact !== null ? `${costPerContact.toFixed(1).replace('.', ',')} MAD` : '—'}
          </p>
          <p className="text-xs text-slate-500">
            {campaigns.length > 0 ? `${campaigns.length} campagne(s) active(s)` : 'Prêt pour vos annonces'}
          </p>
        </Card>

        <Card className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {t('followersGained')}
          </p>
          <p className="text-2xl font-extrabold tabular-nums text-slate-900">
            +{followers.toLocaleString('fr-FR')}
          </p>
          <p className="text-xs text-slate-500">{socialPosts.length} publications planifiées</p>
        </Card>
      </div>

      {/* Studio 7-step readiness + OMPIC / Accountant Consultation status */}
      <Card className="border-[#0E8C8A]/25 bg-white space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0E8C8A]">
              Parcours SaaS 7 étapes · {brandProject.brandName}
            </p>
            <h2 className="text-lg font-bold text-slate-900">
              Avancement marque, boutique WooCommerce & Dossier OMPIC / Comptable
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#E6F4F3] text-[#073938] tabular-nums">
              {stepsCompleted} / 7 étapes validées
            </span>
            <Button size="sm" variant="secondary" onClick={() => navigateTo('/brand', { step: '7' })}>
              <Building2 className="w-3.5 h-3.5 text-[#0E8C8A]" />
              OMPIC & Comptable (étape 7)
            </Button>
          </div>
        </div>

        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full bg-[#0E8C8A] transition-all"
            style={{ width: `${Math.round((stepsCompleted / 7) * 100)}%` }}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-start gap-2.5">
            <Globe className="w-4 h-4 text-[#0E8C8A] shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-slate-900">
                {primaryDomain ? `${primaryDomain.name}${primaryDomain.tld}` : 'Nom de domaine à choisir'}
              </p>
              <p className="text-slate-500 mt-0.5">
                {primaryDomain?.registrar === 'registrarma'
                  ? 'Registrar.ma (.ma ANRT)'
                  : primaryDomain?.registrar === 'namecheap'
                    ? 'Namecheap'
                    : 'Étape 1 · Namecheap / Registrar.ma'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-start gap-2.5">
            <CheckCircle2
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                brandProject.launch?.finished ? 'text-emerald-600' : 'text-slate-400'
              }`}
            />
            <div>
              <p className="font-bold text-slate-900">
                {brandProject.launch?.finished ? 'Boutique WooCommerce en ligne' : 'Boutique en préparation'}
              </p>
              <p className="text-slate-500 mt-0.5">
                {[
                  brandProject.moroccoReadiness?.codEnabled !== false ? 'COD inclus' : null,
                  brandProject.moroccoReadiness?.cmiEnabled ? 'CMI' : null,
                  brandProject.moroccoReadiness?.stripeEnabled ? 'Stripe' : null,
                  brandProject.moroccoReadiness?.customGateway?.requested ? 'Devis sur mesure' : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-start gap-2.5">
            <Building2
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                brandProject.ompic.consultationRequested ? 'text-emerald-600' : 'text-amber-600'
              }`}
            />
            <div>
              <p className="font-bold text-slate-900">
                {brandProject.ompic.consultationRequested
                  ? `Dossier ${brandProject.ompic.consultationRef || 'OMPIC'} transmis`
                  : 'Consultation OMPIC / Comptable'}
              </p>
              <p className="text-slate-500 mt-0.5">
                {brandProject.ompic.consultationRequested
                  ? `Cabinet partenaire · ${brandProject.ompic.consultationCity || 'Maroc'}`
                  : 'Planifiez votre consultation à l’étape 7'}
              </p>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Weekly Sales chart */}
        <Card className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{t('weeklySales')}</h2>
              <p className="text-xs text-slate-500">Évolution hebdomadaire estimée en MAD</p>
            </div>
            <span className="text-xs font-bold text-[#0E8C8A] bg-[#E6F4F3] px-2.5 py-1 rounded-full tabular-nums">
              {formatMad(shopSalesMad)}
            </span>
          </div>

          <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4">
            {WEEKLY_SALES.map((w) => {
              const heightPct = Math.round((w.valueMad / maxSale) * 100);
              return (
                <div key={w.label} className="flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] font-mono tabular-nums text-slate-500">
                    {Math.round(w.valueMad / 1000)}k
                  </span>
                  <div className="w-full max-w-[44px] bg-[#E6F4F3] rounded-t-xl h-28 flex items-end overflow-hidden">
                    <div
                      className="w-full bg-[#0E8C8A] rounded-t-xl transition-all"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-slate-600">{w.label}</span>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Live AYLAL Production tracking (PDF Page 11) */}
        <Card className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">{t('liveProduction')}</h2>
            {activeOrder && (
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-[#E6F4F3] text-[#073938]">
                {activeOrder.orderNumber}
              </span>
            )}
          </div>

          {activeOrder ? (
            <div className="space-y-3">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm">
                <p className="font-bold text-slate-900">
                  {activeOrder.items[0]?.productName} ·{' '}
                  {activeOrder.items.reduce((s, i) => s + i.totalQty, 0)} pièces
                </p>
                {activeOrder.adminNotes && (
                  <p className="text-xs text-slate-600 mt-1">{activeOrder.adminNotes}</p>
                )}
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-medium text-slate-800">
                    <CheckCircle2
                      className={`w-4 h-4 ${
                        activeOrder.sampleValidated ? 'text-emerald-600' : 'text-slate-300'
                      }`}
                    />
                    {t('sampleValidated')}
                  </span>
                  <span className="font-semibold text-slate-500">
                    {activeOrder.sampleValidated ? 'Validé' : 'En attente'}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-medium text-slate-800">
                    <CheckCircle2
                      className={`w-4 h-4 ${
                        activeOrder.deposit50Paid ? 'text-emerald-600' : 'text-slate-300'
                      }`}
                    />
                    {t('depositReceived')}
                  </span>
                  <span className="font-semibold text-slate-500">
                    {activeOrder.deposit50Paid ? 'Reçu' : 'À régler'}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-medium text-slate-800">
                      <Clock className="w-4 h-4 text-[#0E8C8A]" />
                      {t('inProduction')}
                    </span>
                    <span className="font-bold tabular-nums text-[#0E8C8A]">
                      {activeOrder.productionPercent} %
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-[#0E8C8A]"
                      style={{ width: `${activeOrder.productionPercent}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 font-medium text-slate-800">
                    <Package
                      className={`w-4 h-4 ${
                        activeOrder.status === 'shipped' ? 'text-emerald-600' : 'text-slate-300'
                      }`}
                    />
                    {t('shippingDoor')}
                  </span>
                  <span className="font-semibold text-slate-500">
                    {activeOrder.status === 'shipped' ? 'Expédiée' : 'Solde 50 % requis'}
                  </span>
                </div>
              </div>

              <Button
                variant="secondary"
                size="sm"
                fullWidth
                onClick={() => navigateTo('/orders')}
              >
                Ouvrir le suivi Sanaa
                <ArrowUpRight className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">
                Aucune production textile en cours. Envoyez une demande de devis via Sanaa pour démarrer.
              </p>
              <Button size="sm" onClick={() => navigateTo('/orders')}>
                Demander un devis AYLAL
              </Button>
            </div>
          )}
        </Card>
      </div>

      {/* Renewals + Quick actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">{t('renewals')}</h2>
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 text-sm">
            <div className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="font-semibold text-slate-900">
                  Domaine{' '}
                  {brandProject.domains[0]
                    ? `${brandProject.domains[0].name}${brandProject.domains[0].tld}`
                    : 'à configurer'}
                </p>
                <p className="text-xs text-slate-500">Notification WhatsApp J-30 & J-7 activée</p>
              </div>
              <span className="text-xs font-bold tabular-nums text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                284 jours
              </span>
            </div>
            <div className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="font-semibold text-slate-900">
                  Hébergement {currentUser.subscriptionPlan.toUpperCase()}
                </p>
                <p className="text-xs text-slate-500">WordPress / WooCommerce · SSL actif</p>
              </div>
              <span className="text-xs font-bold tabular-nums text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full">
                21 jours
              </span>
            </div>
          </div>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">{t('quickActions')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Button variant="secondary" onClick={() => navigateTo('/brand')}>
              <Sparkles className="w-4 h-4 text-[#0E8C8A]" />
              Créer ma marque & boutique
            </Button>
            <Button variant="secondary" onClick={() => navigateTo('/shooting')}>
              <Video className="w-4 h-4 text-[#0E8C8A]" />
              Studio photo & vidéo IA
            </Button>
            <Button variant="secondary" onClick={() => navigateTo('/social')}>
              Calendrier social 14 j
            </Button>
            <Button variant="secondary" onClick={() => navigateTo('/ads')}>
              <Megaphone className="w-4 h-4 text-[#0E8C8A]" />
              Ads Manager
            </Button>
          </div>
        </Card>
      </div>

      <MarginCalculatorModal open={marginModalOpen} onClose={() => setMarginModalOpen(false)} />
    </div>
  );
}
