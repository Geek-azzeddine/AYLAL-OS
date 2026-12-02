import { useState } from 'react';
import { Megaphone, Pause, Play, Plus, Sparkles, Tag, TrendingUp } from 'lucide-react';
import { AlertBanner, Button, Card, FormField, SelectInput, TextInput } from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import {
  createPromoCoupon,
  getAllAdCampaigns,
  getAllPromos,
  togglePromoCoupon,
  updateAdCampaignStatus,
} from '../../services';
import { AdCampaign, PromoCoupon } from '../../types';
import { formatMad } from '../../utils/helpers';
import { navigateTo } from '../../utils/router';

const TARGET_LABELS: Record<PromoCoupon['target'], string> = {
  all: 'Tous les comptes',
  aylal_client: 'Clients AYLAL uniquement',
  studio_client: 'Abonnés Studio SaaS',
};

export function AdminAdsCrmPage() {
  const { db, refresh } = useStudio();
  const [promoCode, setPromoCode] = useState('');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoTarget, setPromoTarget] = useState<PromoCoupon['target']>('all');
  const [promoDiscount, setPromoDiscount] = useState(15);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; msg: string } | null>(null);

  const campaigns = getAllAdCampaigns();
  const promos = getAllPromos();

  const activeCampaigns = campaigns.filter((c) => c.status === 'active');
  const totalDailySpendMad = activeCampaigns.reduce((sum, c) => sum + c.dailyBudgetMad, 0);
  const estMonthlyCommissionMad = activeCampaigns.reduce(
    (sum, c) => sum + Math.round((c.dailyBudgetMad * 30 * c.aylalFeePercent) / 100),
    0
  );

  const handleStatusChange = (campaignId: string, nextStatus: AdCampaign['status']) => {
    updateAdCampaignStatus(campaignId, nextStatus);
    refresh();
    setFeedback({
      tone: 'success',
      msg: `Campagne passée au statut « ${nextStatus === 'active' ? 'Active' : nextStatus === 'paused' ? 'En pause' : 'Brouillon'} ».`,
    });
  };

  const handleCreatePromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoCode.trim() || !promoTitle.trim()) {
      setFeedback({ tone: 'error', msg: 'Renseignez un code promo et un libellé.' });
      return;
    }
    const created = createPromoCoupon({
      code: promoCode,
      title: promoTitle,
      target: promoTarget,
      discountPercent: promoDiscount,
    });
    refresh();
    setPromoCode('');
    setPromoTitle('');
    setPromoDiscount(15);
    setFeedback({
      tone: 'success',
      msg: `Code promo ${created.code} (-${created.discountPercent} %) créé et activé.`,
    });
  };

  const handleTogglePromo = (promoId: string) => {
    togglePromoCoupon(promoId);
    refresh();
    setFeedback({ tone: 'success', msg: 'Statut du code promo mis à jour.' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Ads, Promotions & Pilotage Agence
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Supervisez les campagnes publicitaires de tous les marchands et gérez les codes promo SaaS & Client AYLAL.
          </p>
        </div>
        <Button variant="secondary" onClick={() => navigateTo('/admin/customers')}>
          Ouvrir le CRM Clients
        </Button>
      </div>

      {feedback && (
        <AlertBanner
          tone={feedback.tone}
          message={feedback.msg}
          onClose={() => setFeedback(null)}
        />
      )}

      {/* Agency KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Campagnes actives</span>
            <Megaphone className="w-4 h-4 text-[#0E8C8A]" />
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-slate-900">
            {activeCampaigns.length}
          </p>
          <p className="text-xs text-slate-500">Sur {campaigns.length} campagne(s) créées</p>
        </Card>

        <Card className="space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Budget média / jour</span>
            <TrendingUp className="w-4 h-4 text-[#0E8C8A]" />
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-slate-900">
            {formatMad(totalDailySpendMad)}
          </p>
          <p className="text-xs text-slate-500">Dépense quotidienne cumulée</p>
        </Card>

        <Card className="space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Commission mensuelle est.</span>
            <Sparkles className="w-4 h-4 text-[#E8A33D]" />
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-[#0E8C8A]">
            {formatMad(estMonthlyCommissionMad)}
          </p>
          <p className="text-xs text-slate-500">
            {db.settings.adsFeePercent} % Client AYLAL · 12 % Studio SaaS
          </p>
        </Card>

        <Card className="space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Promotions actives</span>
            <Tag className="w-4 h-4 text-[#0E8C8A]" />
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-slate-900">
            {promos.filter((p) => p.active).length}
          </p>
          <p className="text-xs text-slate-500">Sur {promos.length} coupon(s) configurés</p>
        </Card>
      </div>

      {/* Campaigns Management */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Campagnes publicitaires marchands</h2>
            <p className="text-xs text-slate-500">
              Activez, mettez en pause ou suivez les annonces Meta, TikTok, Google & WhatsApp des comptes clients.
            </p>
          </div>
        </div>

        {campaigns.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">Aucune campagne publicitaire lancée pour le moment.</p>
        ) : (
          <div className="divide-y divide-slate-200">
            {campaigns.map((camp) => {
              const owner = db.users.find((u) => u.id === camp.userId);
              const isAylal = owner?.clientTier === 'aylal_client';
              return (
                <div
                  key={camp.id}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-4 text-sm"
                >
                  <div className="space-y-1 max-w-2xl">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900">
                        {owner?.companyName || 'Marque'}
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {camp.channel}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          isAylal
                            ? 'bg-[#E6F4F3] text-[#073938]'
                            : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {isAylal ? `Client AYLAL · ${camp.aylalFeePercent}%` : `Studio SaaS · ${camp.aylalFeePercent}%`}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          camp.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : camp.status === 'paused'
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {camp.status === 'active'
                          ? 'Active'
                          : camp.status === 'paused'
                            ? 'En pause'
                            : 'Brouillon'}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-800">{camp.headline}</p>
                    <p className="text-xs text-slate-500">
                      {camp.locations} · {camp.ageRange} · {camp.interests}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-right">
                      <p className="font-bold tabular-nums text-[#0E8C8A]">
                        {formatMad(camp.dailyBudgetMad)} / j
                      </p>
                      <p className="text-xs text-slate-500">{camp.durationDays} jours</p>
                    </div>
                    {camp.status === 'active' ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleStatusChange(camp.id, 'paused')}
                      >
                        <Pause className="w-3.5 h-3.5" />
                        Mettre en pause
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => handleStatusChange(camp.id, 'active')}
                      >
                        <Play className="w-3.5 h-3.5" />
                        Activer
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Promotions & Coupons Management */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-5 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Créer une offre ou code promo</h2>
          <form onSubmit={handleCreatePromo} className="space-y-3">
            <FormField label="Code promo (ex. RAMADAN25)">
              <TextInput
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="RAMADAN25"
              />
            </FormField>
            <FormField label="Titre de l’offre">
              <TextInput
                value={promoTitle}
                onChange={(e) => setPromoTitle(e.target.value)}
                placeholder="Remise lancement boutique & Ads"
              />
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Cible CRM">
                <SelectInput
                  value={promoTarget}
                  onChange={(e) => setPromoTarget(e.target.value as PromoCoupon['target'])}
                >
                  <option value="all">Tous les comptes</option>
                  <option value="aylal_client">Clients AYLAL</option>
                  <option value="studio_client">Abonnés Studio SaaS</option>
                </SelectInput>
              </FormField>
              <FormField label="Remise (%)">
                <TextInput
                  type="number"
                  min={5}
                  max={80}
                  value={promoDiscount}
                  onChange={(e) => setPromoDiscount(Math.min(80, Math.max(5, Number(e.target.value) || 5)))}
                />
              </FormField>
            </div>
            <Button type="submit" fullWidth>
              <Plus className="w-4 h-4" />
              Publier le code promo
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-7 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Codes promotionnels & Avantages actifs</h2>
          <div className="divide-y divide-slate-200">
            {promos.map((promo) => (
              <div
                key={promo.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-extrabold text-[#073938] bg-[#E6F4F3] px-2.5 py-0.5 rounded-lg">
                      {promo.code}
                    </span>
                    <span className="font-bold text-slate-900">-{promo.discountPercent} %</span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        promo.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {promo.active ? 'Actif' : 'Désactivé'}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-800">{promo.title}</p>
                  <p className="text-xs text-slate-500">
                    {TARGET_LABELS[promo.target]} · {promo.redemptions} utilisation(s)
                  </p>
                </div>

                <Button
                  size="sm"
                  variant={promo.active ? 'secondary' : 'primary'}
                  onClick={() => handleTogglePromo(promo.id)}
                >
                  {promo.active ? 'Désactiver' : 'Réactiver'}
                </Button>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
