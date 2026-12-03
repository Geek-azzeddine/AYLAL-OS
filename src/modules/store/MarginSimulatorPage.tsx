import { ArrowLeft } from 'lucide-react';
import { MarginCalculatorContent } from '../../components/MarginCalculatorModal';
import { Button, Card } from '../../components/ui';
import { navigateTo } from '../../utils/router';

export function MarginSimulatorPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0E8C8A]">
            studio.aylal.com · Rentabilité E-commerce Maroc
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
            Simulateur de marge COD
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Estimez votre bénéfice net par commande en intégrant le taux de livraison COD, les frais de livraison, le CPA Ads et vos coûts de fabrication.
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => navigateTo('/store')}>
          <ArrowLeft className="w-3.5 h-3.5" />
          Retour à Ma boutique
        </Button>
      </div>

      <Card>
        <MarginCalculatorContent />
      </Card>
    </div>
  );
}
