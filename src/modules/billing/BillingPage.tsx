import { useState } from 'react';
import { Check, Sparkles, Wallet } from 'lucide-react';
import { AlertBanner, Button, Card } from '../../components/ui';
import { WalletModal } from '../../components/WalletModal';
import { useStudio } from '../../context/StudioContext';
import { HOSTING_PLANS, TOKEN_PACKS } from '../../data/mockData';
import { activateSubscription, purchaseTokenPack } from '../../services';
import { formatMad } from '../../utils/helpers';

export function BillingPage() {
  const { currentUser, refresh } = useStudio();
  const [walletOpen, setWalletOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; msg: string } | null>(null);

  if (!currentUser) return null;

  const isAylal = currentUser.clientTier === 'aylal_client';

  const handleBuyTokens = (packId: string) => {
    setFeedback(null);
    const res = purchaseTokenPack(currentUser.id, packId);
    if (!res.ok) {
      setFeedback({ tone: 'error', msg: res.error || 'Achat impossible.' });
      return;
    }
    refresh();
    setFeedback({
      tone: 'success',
      msg: `+${res.data?.tokens} tokens ajoutés à votre solde.`,
    });
  };

  const handleChangePlan = (planId: 'demarrage' | 'boutique' | 'pro') => {
    activateSubscription(currentUser.id, planId);
    refresh();
    setFeedback({
      tone: 'success',
      msg: `Abonnement ${planId.toUpperCase()} activé sur votre compte.`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Abonnements, Portefeuille & Tokens
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Gérez votre solde en MAD, vos packs de tokens vidéo IA et votre formule WooCommerce.
          </p>
        </div>
        <Button onClick={() => setWalletOpen(true)}>
          <Wallet className="w-4 h-4" />
          Recharger le portefeuille
        </Button>
      </div>

      {feedback && (
        <AlertBanner
          tone={feedback.tone}
          message={feedback.msg}
          onClose={() => setFeedback(null)}
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-[#073938] text-white border-[#073938] space-y-1">
          <p className="text-xs uppercase tracking-wider text-teal-200/80">Portefeuille disponible</p>
          <p className="text-3xl font-extrabold tabular-nums text-[#E8A33D]">
            {formatMad(currentUser.walletMad)}
          </p>
          <p className="text-xs text-teal-100/80">Virement pro forma, CMI ou PayPal</p>
        </Card>

        <Card className="space-y-1">
          <p className="text-xs uppercase tracking-wider text-slate-500">Solde de tokens</p>
          <p className="text-3xl font-extrabold tabular-nums text-slate-900">
            {currentUser.tokens}
          </p>
          <p className="text-xs text-slate-500">
            +50 tokens offerts à chaque acompte production de 50 %
          </p>
        </Card>

        <Card className="space-y-1">
          <p className="text-xs uppercase tracking-wider text-slate-500">Statut commercial</p>
          <p className="text-xl font-extrabold text-[#0E8C8A] flex items-center gap-1.5 mt-1">
            <Sparkles className="w-5 h-5 text-[#E8A33D]" />
            {isAylal ? 'Client AYLAL' : 'Client Studio'}
          </p>
          <p className="text-xs text-slate-500">
            {isAylal
              ? '-15 % sur les tokens · Ads Manager & Photo illimités actifs'
              : 'Tarif standard · Passez commande usine pour devenir Client AYLAL'}
          </p>
        </Card>
      </div>

      <Card className="space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-lg font-bold text-slate-900">Packs de Tokens</h2>
          {isAylal && (
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#E6F4F3] text-[#073938]">
              Remise -15 % Client AYLAL appliquée automatiquement
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {TOKEN_PACKS.map((pk) => {
            const finalPrice = isAylal ? Math.round(pk.priceMad * 0.85) : pk.priceMad;
            return (
              <div
                key={pk.id}
                className="rounded-2xl border border-slate-200 p-4 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-extrabold tabular-nums text-slate-900">
                      {pk.tokens} tokens
                    </span>
                    {pk.discountLabel && (
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800">
                        {pk.discountLabel}
                      </span>
                    )}
                  </div>
                  <p className="text-2xl font-extrabold tabular-nums text-[#0E8C8A] mt-2">
                    {formatMad(finalPrice)}
                  </p>
                </div>
                <Button size="sm" fullWidth onClick={() => handleBuyTokens(pk.id)}>
                  Acheter avec le portefeuille
                </Button>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Formules d’hébergement WooCommerce</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {HOSTING_PLANS.map((plan) => {
            const active =
              currentUser.subscriptionPlan === plan.id &&
              currentUser.subscriptionStatus === 'active';
            return (
              <div
                key={plan.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between gap-4 ${
                  active ? 'border-[#0E8C8A] ring-2 ring-[#0E8C8A]/15' : 'border-slate-200'
                }`}
              >
                <div>
                  <h3 className="font-bold text-base text-slate-900">{plan.name}</h3>
                  <p className="text-2xl font-extrabold tabular-nums text-slate-900 mt-1">
                    {formatMad(plan.priceMad)}
                    <span className="text-xs font-normal text-slate-500"> / mois</span>
                  </p>
                  <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-[#0E8C8A] shrink-0" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Button
                  size="sm"
                  fullWidth
                  variant={active ? 'secondary' : 'primary'}
                  onClick={() => handleChangePlan(plan.id)}
                >
                  {active ? 'Formule active ✓' : `Passer à ${plan.name}`}
                </Button>
              </div>
            );
          })}
        </div>
      </Card>

      <WalletModal open={walletOpen} onClose={() => setWalletOpen(false)} />
    </div>
  );
}
