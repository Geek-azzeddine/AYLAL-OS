import React, { useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { AylalConnectButton } from '../../components/AylalConnectButton';
import { AlertBanner, Button, Card, FormField, TextInput } from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import { getDemoAccounts, loginWithEmail, registerAccount } from '../../services';
import { navigateTo } from '../../utils/router';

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

        <div className="space-y-3">
          <AylalConnectButton mode="auth" fullWidth />
          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200" />
            <span className="shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              ou par e-mail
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
          Pas encore de compte ?{' '}
          <button
            type="button"
            onClick={() => navigateTo('/register')}
            className="font-semibold text-[#0E8C8A] hover:underline cursor-pointer"
          >
            Créer un espace marque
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
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 shrink-0">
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
  const [country, setCountry] = useState('Maroc');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = registerAccount({ name, email, companyName, country });
    if (!res.ok) {
      setError(res.error || 'Création impossible.');
      return;
    }
    refresh();
    navigateTo('/plans');
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <Card className="space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Créer votre espace AYLAL Studio</h1>
          <p className="text-sm text-slate-600 mt-1">
            Démarrez votre projet textile avec 10 tokens offerts et 3 générations logo IA gratuites.
          </p>
        </div>

        {error && <AlertBanner tone="error" message={error} onClose={() => setError(null)} />}

        <div className="space-y-3">
          <AylalConnectButton
            mode="auth"
            label="S’inscrire avec mon compte aylal.com"
            fullWidth
          />
          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200" />
            <span className="shrink mx-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              ou créer un nouveau compte Studio
            </span>
            <div className="flex-grow border-t border-slate-200" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="Nom complet" htmlFor="reg-name" required>
            <TextInput
              id="reg-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ex. Yasmine El Amrani"
            />
          </FormField>

          <FormField label="Nom de votre marque / société" htmlFor="reg-brand" required>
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

          <FormField label="Pays" htmlFor="reg-country">
            <TextInput
              id="reg-country"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
            />
          </FormField>

          <Button type="submit" fullWidth>
            Créer mon compte prototype
          </Button>
        </form>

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
      </Card>
    </div>
  );
}
