import { Check, Lock } from 'lucide-react';
import { Button, Card } from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import { HOSTING_PLANS } from '../../data/mockData';
import { activateSubscription } from '../../services';
import { formatMad } from '../../utils/helpers';
import { navigateTo } from '../../utils/router';

export function SubscriptionGatePage() {
  const { currentUser, refresh } = useStudio();

  if (!currentUser) return null;

  const handleActivate = (planId: 'demarrage' | 'boutique' | 'pro') => {
    activateSubscription(currentUser.id, planId);
    refresh();
    navigateTo('/dashboard');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 space-y-8">
      <Card className="border-amber-200 bg-amber-50/70 space-y-2">
        <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
          <Lock className="w-4 h-4" />
          <span>Abonnement AYLAL Studio requis</span>
        </div>
        <p className="text-sm text-amber-900/90">
          Bonjour <strong>{currentUser.name}</strong> ({currentUser.companyName}). Votre compte est
          actuellement inactif. Sélectionnez une formule ci-dessous pour débloquer l’espace client
          (parcours 7 étapes, boutique, studio vidéo et devis Sanaa).
        </p>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {HOSTING_PLANS.map((plan) => (
          <Card key={plan.id} className="flex flex-col justify-between space-y-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{plan.name}</h2>
              <p className="text-2xl font-extrabold tabular-nums text-[#0E8C8A] mt-2">
                {formatMad(plan.priceMad)}
                <span className="text-xs font-normal text-slate-500"> / mois</span>
              </p>
              <ul className="mt-4 space-y-2 text-xs text-slate-700">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#0E8C8A] shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Button fullWidth onClick={() => handleActivate(plan.id)}>
              Activer {plan.name} (démo)
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
