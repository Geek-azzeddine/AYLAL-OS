import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { AylalConnectButton } from '../../components/AylalConnectButton';
import { AlertBanner, Button, Card, FormField, TextInput } from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import { HOSTING_PLANS } from '../../data/mockData';
import { getDemoAccounts, loginWithEmail, registerAccount } from '../../services';
import { SubscriptionPlanId } from '../../types';
import { formatMad } from '../../utils/helpers';
import { navigateTo, parseRouteFromHash } from '../../utils/router';

export function LoginPage() {
  const { refresh } = useStudio();
  const [email, setEmail] = useState('salma@salma-wear.ma');
  const [error, setError] = useState<string | null>(null);

  const demos = getDemoAccounts();

  const handleLogin = (targetEmail: string) => {
    setError(null);
    const res = loginWithEmail(targetEmail);
    if (!res.ok || !res.data) {
      setError(res.error || 'Connexion impossible.');
      return;
    }
    refresh();
    navigateTo(res.data.role === 'admin' ? '/admin' : '/dashboard');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <Card className="lg:col-span-6 space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Connexion AYLAL Studio</h1>
          <p className="text-sm text-slate-600 mt-1">
            Accédez à votre parcours marque, vos simulations ou vos productions en cours.
          </p>
        </div>

        {error && <AlertBanner tone="error" message={error} onClose={() => setError(null)} />}

        <div className="space-y-2.5">
          <AylalConnectButton mode="auth" fullWidth />
          <p className="text-[11px] text-slate-500 text-center">
            Connexion réservée aux clients déjà enregistrés sur <strong>aylal.com</strong>.
          </p>
          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200" />
            <span className="shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              ou compte Studio par e-mail
            </span>
            <div className="flex-grow border-t border-slate-200" />
          </div>
        </div>

        <form
          onSubmit={(e: React.FormEvent) => {
            e.preventDefault();
            handleLogin(email);
          }}
          className="space-y-4"
        >
          <FormField label="Adresse e-mail" htmlFor="login-email" required>
            <TextInput
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="salma@salma-wear.ma"
            />
          </FormField>

          <Button type="submit" fullWidth>
            Se connecter
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>

        <p className="text-xs text-slate-500 text-center">
          Pas encore inscrit sur aylal.com ?{' '}
          <button
            type="button"
            onClick={() => navigateTo('/register')}
            className="font-semibold text-[#0E8C8A] hover:underline cursor-pointer"
          >
            Créer un compte & choisir un abonnement
          </button>
        </p>
      </Card>

      <Card className="lg:col-span-6 space-y-4 bg-[#F9FBFB]">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0E8C8A]">
            Comptes de démonstration (1 clic)
          </p>
          <p className="text-xs text-slate-600 mt-1">
            Identités prototype stockées localement dans votre navigateur.
          </p>
        </div>

        <div className="space-y-2.5">
          {demos.map((u) => {
            const badge =
              u.role === 'admin'
                ? 'Administration & Sanaa'
                : u.subscriptionStatus === 'inactive'
                  ? 'Inactif (test barrière)'
                  : u.clientTier === 'aylal_client'
                    ? '★ Client AYLAL'
                    : 'Client Studio';
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => handleLogin(u.email)}
                className="w-full text-left rounded-xl border border-slate-200 bg-white p-3.5 hover:border-[#0E8C8A] hover:bg-[#E6F4F3]/35 transition-colors cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900 truncate">{u.name}</span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 shrink-0">
                      {badge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {u.email} · {u.companyName}
                  </p>
                </div>
                <Sparkles className="w-4 h-4 text-[#0E8C8A] shrink-0" />
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

export function RegisterPage() {
  const { refresh } = useStudio();
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Casablanca');
  const [country, setCountry] = useState('Maroc');
  const [selectedPlan, setSelectedPlan] = useState<Exclude<SubscriptionPlanId, 'none'>>('boutique');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const { query } = parseRouteFromHash();
    const prefillEmail = query.get('email');
    if (prefillEmail) {
      setEmail(prefillEmail);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = registerAccount({
      name,
      email,
      companyName,
      phone,
      city,
      country,
      subscriptionPlan: selectedPlan,
      billingCycle,
    });
    if (!res.ok) {
      setError(res.error || 'Création impossible.');
      return;
    }
    refresh();
    navigateTo('/brand');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-6">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[#0E8C8A]">
          Inscription SaaS · studio.aylal.com
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Créez votre compte Studio et choisissez votre abonnement
        </h1>
        <p className="text-sm text-slate-600">
          Si vous êtes déjà inscrit sur <strong>aylal.com</strong>, utilisez le bouton dédié ci-dessous. Sinon, renseignez vos informations et démarrez avec la formule adaptée à votre marque.
        </p>
      </div>

      <Card className="bg-[#F9FBFB] border-[#0E8C8A]/25 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-0.5 max-w-xl">
          <p className="text-sm font-bold text-slate-900">Déjà client enregistré sur aylal.com ?</p>
          <p className="text-xs text-slate-600">
            Connectez directement votre compte <strong>aylal.com</strong> pour importer vos commandes usine et activer vos avantages.
          </p>
        </div>
        <AylalConnectButton mode="auth" label="Connecter mon compte aylal.com" />
      </Card>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-5 space-y-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">1. Vos informations</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              10 tokens IA + 3 générations logo offerts dès l’ouverture.
            </p>
          </div>

          {error && <AlertBanner tone="error" message={error} onClose={() => setError(null)} />}

          <FormField label="Nom complet" htmlFor="reg-name" required>
            <TextInput
              id="reg-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ex. Yasmine El Amrani"
            />
          </FormField>

          <FormField label="Nom de votre marque / projet" htmlFor="reg-brand" required>
            <TextInput
              id="reg-brand"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="ex. Medina Club"
            />
          </FormField>

          <FormField label="Adresse e-mail" htmlFor="reg-email" required>
            <TextInput
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@marque.ma"
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Téléphone / WhatsApp" htmlFor="reg-phone">
              <TextInput
                id="reg-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+212 6..."
              />
            </FormField>
            <FormField label="Ville" htmlFor="reg-city">
              <TextInput
                id="reg-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Casablanca"
              />
            </FormField>
          </div>

          <FormField label="Pays" htmlFor="reg-country">
            <TextInput
              id="reg-country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
            />
          </FormField>
        </Card>

        <Card className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">2. Choisissez votre abonnement</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Accès immédiat au parcours 7 étapes, boutique WooCommerce et outils IA.
              </p>
            </div>
            <div className="inline-flex p-1 bg-slate-100 rounded-xl text-xs font-semibold">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                  billingCycle === 'monthly'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Mensuel
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`px-3 py-1.5 rounded-lg cursor-pointer transition-colors ${
                  billingCycle === 'annual'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Annuel (-20 %)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {HOSTING_PLANS.map((plan) => {
              const active = selectedPlan === plan.id;
              const isRec = plan.id === 'boutique';
              const displayPrice =
                billingCycle === 'annual' ? Math.round(plan.priceMad * 0.8) : plan.priceMad;
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => setSelectedPlan(plan.id)}
                  className={`text-left rounded-2xl border p-4 flex flex-col justify-between gap-3 cursor-pointer transition-all ${
                    active
                      ? 'border-[#0E8C8A] ring-2 ring-[#0E8C8A]/20 bg-[#E6F4F3]/35'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-base text-slate-900">{plan.name}</span>
                      {isRec && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#0E8C8A] text-white">
                          Populaire
                        </span>
                      )}
                    </div>
                    <p className="text-2xl font-extrabold tabular-nums text-[#0E8C8A]">
                      {formatMad(displayPrice)}
                      <span className="text-xs font-normal text-slate-500"> / mois</span>
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-700 pt-1">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-1.5">
                          <Check className="w-3.5 h-3.5 text-[#0E8C8A] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div
                    className={`text-center text-xs font-bold py-1.5 rounded-lg ${
                      active
                        ? 'bg-[#0E8C8A] text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {active ? 'Sélectionné ✓' : `Choisir ${plan.name}`}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-3">
            <Button type="submit" size="lg" fullWidth>
              Créer mon compte et démarrer ({HOSTING_PLANS.find((p) => p.id === selectedPlan)?.name})
              <ArrowRight className="w-4 h-4" />
            </Button>
            <p className="text-xs text-slate-500 text-center">
              Déjà inscrit ?{' '}
              <button
                type="button"
                onClick={() => navigateTo('/login')}
                className="font-semibold text-[#0E8C8A] hover:underline cursor-pointer"
              >
                Se connecter
              </button>
            </p>
          </div>
        </Card>
      </form>
    </div>
  );
}
