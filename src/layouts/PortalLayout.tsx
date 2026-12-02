import React from 'react';
import { Globe } from 'lucide-react';
import { Button } from '../components/ui';
import { useStudio } from '../context/StudioContext';
import { Language } from '../types';
import { AppRoute, navigateTo } from '../utils/router';

export function PortalLayout({
  activeRoute,
  children,
}: {
  activeRoute: AppRoute;
  children: React.ReactNode;
}) {
  const { currentUser, lang, setLang } = useStudio();

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7F7] text-slate-900">
      <header className="bg-[#083F3E] text-white sticky top-0 z-30 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-16 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-6 min-w-0">
            <button
              type="button"
              onClick={() => navigateTo('/')}
              className="flex items-center gap-2.5 cursor-pointer shrink-0"
            >
              <span className="w-8 h-8 rounded-lg bg-[#0E8C8A] flex items-center justify-center shadow-sm">
                <svg viewBox="0 0 26 26" className="w-5 h-5" aria-hidden="true">
                  <path
                    d="M13 4l2.3 6.7L22 13l-6.7 2.3L13 22l-2.3-6.7L4 13l6.7-2.3z"
                    fill="#fff"
                  />
                </svg>
              </span>
              <span className="font-bold tracking-tight text-lg whitespace-nowrap">
                AYLAL <span className="font-normal text-teal-200/80">Studio</span>
              </span>
            </button>

            <nav className="hidden md:flex items-center gap-1">
              <button
                type="button"
                onClick={() => navigateTo('/')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  activeRoute === '/'
                    ? 'bg-white/15 text-white'
                    : 'text-teal-100/80 hover:text-white hover:bg-white/10'
                }`}
              >
                Présentation
              </button>
              <button
                type="button"
                onClick={() => navigateTo('/plans')}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  activeRoute === '/plans'
                    ? 'bg-white/15 text-white'
                    : 'text-teal-100/80 hover:text-white hover:bg-white/10'
                }`}
              >
                Formules & tarifs
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 h-9">
              <Globe className="w-3.5 h-3.5 text-teal-200 shrink-0" />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as Language)}
                aria-label="Langue"
                className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
              >
                <option value="fr" className="text-slate-900">Français</option>
                <option value="en" className="text-slate-900">English</option>
                <option value="ar" className="text-slate-900">العربية</option>
              </select>
            </div>

            {currentUser ? (
              <Button
                size="sm"
                variant="saffron"
                onClick={() =>
                  navigateTo(currentUser.role === 'admin' ? '/admin' : '/dashboard')
                }
              >
                Mon espace
              </Button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigateTo('/login')}
                  className="px-3 h-9 rounded-lg text-sm font-medium text-teal-100 hover:text-white hover:bg-white/10 cursor-pointer whitespace-nowrap"
                >
                  Connexion
                </button>
                <Button size="sm" variant="primary" onClick={() => navigateTo('/register')}>
                  Créer ma marque
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-white border-t border-slate-200 py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>AYLAL FABRIC · studio.aylal.com — De l’idée à la marque, production au Maroc</p>
          <p>Prototype MVP · Persistance locale navigateur · Aucun paiement réel</p>
        </div>
      </footer>
    </div>
  );
}
