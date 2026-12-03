import { ArrowRight, Check, Layers, PackageCheck, Palette, Sparkles, Video } from 'lucide-react';
import { Button, Card } from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import { HOSTING_PLANS } from '../../data/mockData';
import { formatMad } from '../../utils/helpers';
import { navigateTo } from '../../utils/router';

export function StudioIntroPage() {
  const { currentUser } = useStudio();

  const handleGetStarted = () => {
    if (!currentUser) {
      navigateTo('/register');
      return;
    }
    navigateTo(currentUser.role === 'admin' ? '/admin' : '/brand');
  };

  return (
    <div className="space-y-16 pb-16">
      <section className="bg-gradient-to-br from-[#073938] via-[#0A4D4B] to-[#0E8C8A] text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold text-teal-100">
              <Sparkles className="w-3.5 h-3.5 text-[#E8A33D]" />
              De l’idée à la marque textile · studio.aylal.com
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08]">
              Créez votre marque textile, produisez au Maroc et vendez en ligne.
            </h1>
            <p className="text-base sm:text-lg text-teal-100/90 max-w-2xl leading-relaxed">
              AYLAL réunit en un seul espace la création de votre marque en 7 étapes, le simulateur
              sur mannequins IA, le suivi de production Sanaa sans prix publics et vos outils vidéo,
              réseaux sociaux et publicité.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button size="lg" variant="saffron" onClick={handleGetStarted}>
                Lancer le parcours 7 étapes
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button
                size="lg"
                variant="secondary"
                onClick={() => navigateTo('/plans')}
                className="border-white/25 bg-white/10 text-white hover:bg-white/20"
              >
                Voir les formules en MAD
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-white/10 backdrop-blur border border-white/20 p-6 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#E8A33D]">
                Deux statuts · Un seul écosystème
              </p>
              <div className="rounded-xl bg-white text-slate-900 p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm">Client Studio</span>
                  <span className="text-xs font-semibold text-[#0E8C8A]">Dès 79 MAD / mois</span>
                </div>
                <p className="text-xs text-slate-600">
                  Parcours de création en 7 étapes, boutique WooCommerce, outils photo (3 gratuits/jour) et génération vidéo par tokens.
                </p>
              </div>
              <div className="rounded-xl bg-[#073938] border border-[#E8A33D]/50 text-white p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#E8A33D]" />
                    Client AYLAL (qui produit avec AYLAL)
                  </span>
                  <span className="text-xs font-bold text-[#E8A33D]">-15 % tokens</span>
                </div>
                <p className="text-xs text-teal-100/85">
                  Débloque l’Ads Manager (frais ≤ 5 %), outils image gratuits illimités, +50 tokens offerts par commande et suivi usine en direct.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Une plateforme SaaS tout-en-un : Usine → Studio → Boutique
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Lancez une commande textile sur aylal.com vers le fabricant, synchronisez vos produits achetés sur studio.aylal.com, réservez votre domaine, choisissez un template WooCommerce et publiez votre boutique.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <Card className="space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#E6F4F3] text-[#0E8C8A] flex items-center justify-center">
              <PackageCheck className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">1. Commander sur aylal.com</h3>
            <p className="text-sm text-slate-600">
              Choisissez vos vêtements WooCommerce B2B (couleurs, Pantone, tailles) et lancez la fabrication vers l’usine AYLAL via Sanaa.
            </p>
          </Card>

          <Card className="space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#E6F4F3] text-[#0E8C8A] flex items-center justify-center">
              <Palette className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">2. Sync & Simulateur Studio</h3>
            <p className="text-sm text-slate-600">
              Synchronisez vos produits déjà commandés sur aylal.com dans studio.aylal.com et prévisualisez-les avec votre logo sur mannequins IA.
            </p>
          </Card>

          <Card className="space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#E6F4F3] text-[#0E8C8A] flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">3. Registrar.ma, Namecheap & OMPIC</h3>
            <p className="text-sm text-slate-600">
              Vérifiez votre nom sur Namecheap (.com, .shop) ou Registrar.ma (.ma), lancez votre boutique WooCommerce et confiez l’OMPIC à nos partenaires comptables.
            </p>
          </Card>

          <Card className="space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#E6F4F3] text-[#0E8C8A] flex items-center justify-center">
              <Video className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-slate-900">4. Publier & Vendre (IA + Ads)</h3>
            <p className="text-sm text-slate-600">
              Publiez votre boutique en 1 clic et alimentez-la avec le générateur vidéo IA, le calendrier social et Ads Manager.
            </p>
          </Card>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Hébergement boutique WooCommerce</h2>
            <p className="text-sm text-slate-600 mt-1">
              Facturation mensuelle en Dirhams marocains (MAD) directement depuis votre portefeuille.
            </p>
          </div>
          <Button variant="secondary" onClick={() => navigateTo('/plans')}>
            Comparer les formules
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {HOSTING_PLANS.map((plan) => (
            <Card key={plan.id} className="flex flex-col justify-between space-y-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                <p className="text-3xl font-extrabold tabular-nums text-[#0E8C8A] mt-2">
                  {formatMad(plan.priceMad)}
                  <span className="text-sm font-normal text-slate-500"> / mois</span>
                </p>
                <ul className="mt-4 space-y-2 text-sm text-slate-700">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#0E8C8A] shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Button variant="secondary" fullWidth onClick={handleGetStarted}>
                Démarrer avec {plan.name}
              </Button>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
