import { Check, Sparkles } from 'lucide-react';
import { Button, Card } from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import { HOSTING_PLANS, TOKEN_PACKS } from '../../data/mockData';
import { activateSubscription } from '../../services';
import { formatMad } from '../../utils/helpers';
import { navigateTo } from '../../utils/router';

export function PlansPage() {
  const { currentUser, refresh } = useStudio();
  const isAylal = currentUser?.clientTier === 'aylal_client';

  const handleSelectPlan = (planId: 'demarrage' | 'boutique' | 'pro') => {
    if (!currentUser) {
      navigateTo('/login');
      return;
    }
    activateSubscription(currentUser.id, planId);
    refresh();
    navigateTo('/dashboard');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0E8C8A]">
          Tarifs AYLAL Studio · MAD
        </p>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
          Hébergement, Tokens & Statut Client AYLAL
        </h1>
        <p className="text-sm text-slate-600">
          Payez depuis votre portefeuille AYLAL par virement bancaire (pro forma), CMI ou PayPal.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {HOSTING_PLANS.map((plan) => {
          const isCurrent =
            currentUser?.subscriptionPlan === plan.id && currentUser.subscriptionStatus === 'active';
          return (
            <Card
              key={plan.id}
              className={`flex flex-col justify-between space-y-6 ${
                plan.id === 'boutique' ? 'border-[#0E8C8A] ring-2 ring-[#0E8C8A]/15' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-bold text-slate-900">{plan.name}</h2>
                  {plan.id === 'boutique' && (
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#E6F4F3] text-[#0A6E6C]">
                      Recommandé
                    </span>
                  )}
                </div>
                <p className="text-3xl font-extrabold tabular-nums text-slate-900 mt-3">
                  {formatMad(plan.priceMad)}
                  <span className="text-sm font-normal text-slate-500"> / mois</span>
                </p>
                <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#0E8C8A] shrink-0" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Button
                variant={isCurrent ? 'secondary' : 'primary'}
                fullWidth
                onClick={() => handleSelectPlan(plan.id)}
              >
                {isCurrent ? 'Formule active ✓' : `Choisir ${plan.name}`}
              </Button>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Packs de Tokens Studio & Vidéo</h2>
            {isAylal && (
              <span className="text-xs font-bold text-[#0E8C8A] bg-[#E6F4F3] px-2.5 py-1 rounded-full">
                -15 % Client AYLAL appliqué
              </span>
            )}
          </div>
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200">
            {TOKEN_PACKS.map((pk) => {
              const price = isAylal ? Math.round(pk.priceMad * 0.85) : pk.priceMad;
              return (
                <div key={pk.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <div>
                    <span className="font-bold tabular-nums text-slate-900">{pk.tokens} tokens</span>
                    {pk.discountLabel && (
                      <span className="ml-2 text-xs font-semibold text-[#0E8C8A]">
                        {pk.discountLabel}
                      </span>
                    )}
                  </div>
                  <span className="font-bold tabular-nums text-slate-900">{formatMad(price)}</span>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-slate-500">
            Remboursement automatique des tokens en cas d’échec technique de génération vidéo.
          </p>
        </Card>

        <Card className="bg-[#073938] text-white border-[#0A5A58] shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-[#E8A33D] text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            <span>Avantages Client AYLAL</span>
          </div>
          <h2 className="text-xl font-extrabold text-white">
            Vous produisez votre collection avec l’usine AYLAL ?
          </h2>
          <ul className="space-y-2.5 text-sm text-teal-50">
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-[#E8A33D] shrink-0" />
              <span>Accès complet à Ads Manager (frais transparents ≤ 5 %)</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-[#E8A33D] shrink-0" />
              <span>Outils Photo Studio gratuits en illimité (vs 3/jour)</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-[#E8A33D] shrink-0" />
              <span>+50 tokens offerts dès réception de votre acompte 50 %</span>
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-[#E8A33D] shrink-0" />
              <span>-15 % permanents sur tous les packs de tokens</span>
            </li>
          </ul>
          <Button
            variant="saffron"
            onClick={() => navigateTo(currentUser ? '/orders' : '/login')}
          >
            Demander un devis avec Sanaa
          </Button>
        </Card>
      </div>
    </div>
  );
}
