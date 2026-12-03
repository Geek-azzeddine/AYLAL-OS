import { useMemo, useState } from 'react';
import { Calculator, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import { Button, Modal, TextInput } from './ui';
import { useStudio } from '../context/StudioContext';
import { formatMad } from '../utils/helpers';
import { navigateTo } from '../utils/router';

export function MarginCalculatorContent({
  inModal = false,
  onClose,
}: {
  inModal?: boolean;
  onClose?: () => void;
}) {
  const { currentUser } = useStudio();
  const isAylalClient = currentUser?.clientTier === 'aylal_client';

  const [garmentPreset, setGarmentPreset] = useState<'tee' | 'hoodie' | 'ensemble' | 'custom'>('hoodie');
  const [unitCostMad, setUnitCostMad] = useState<number>(115);
  const [sellingPriceMad, setSellingPriceMad] = useState<number>(349);
  const [shippingCodMad, setShippingCodMad] = useState<number>(35);
  const [cpaAdsMad, setCpaAdsMad] = useState<number>(42);
  const [codReturnRatePct, setCodReturnRatePct] = useState<number>(18);
  const [monthlyVolume, setMonthlyVolume] = useState<number>(120);

  const applyPreset = (preset: 'tee' | 'hoodie' | 'ensemble' | 'custom') => {
    setGarmentPreset(preset);
    if (preset === 'tee') {
      setUnitCostMad(62);
      setSellingPriceMad(219);
      setShippingCodMad(35);
      setCpaAdsMad(30);
    } else if (preset === 'hoodie') {
      setUnitCostMad(115);
      setSellingPriceMad(349);
      setShippingCodMad(35);
      setCpaAdsMad(42);
    } else if (preset === 'ensemble') {
      setUnitCostMad(165);
      setSellingPriceMad(479);
      setShippingCodMad(40);
      setCpaAdsMad(55);
    }
  };

  const metrics = useMemo(() => {
    const safePrice = Math.max(1, sellingPriceMad);
    const deliveryRate = Math.max(0.05, 1 - Math.min(90, Math.max(0, codReturnRatePct)) / 100);
    const effectiveRevenuePerOrder = sellingPriceMad * deliveryRate;
    const packagingMad = 7;
    const adsPlatformFeePct = isAylalClient ? 0.05 : 0.12;
    const adsTotalCost = cpaAdsMad * (1 + adsPlatformFeePct);
    const totalCostPerDispatched = unitCostMad * deliveryRate + shippingCodMad + packagingMad + adsTotalCost;
    const netProfitPerOrder = effectiveRevenuePerOrder - totalCostPerDispatched;
    const netMarginPct = (netProfitPerOrder / safePrice) * 100;
    const deliveredUnits = Math.round(monthlyVolume * deliveryRate);
    const monthlyRevenue = Math.round(deliveredUnits * sellingPriceMad);
    const monthlyNetProfit = Math.round(monthlyVolume * netProfitPerOrder);
    const breakEvenCpa = Math.max(
      0,
      Math.round((effectiveRevenuePerOrder - unitCostMad * deliveryRate - shippingCodMad - packagingMad) / (1 + adsPlatformFeePct))
    );

    return {
      deliveryRatePct: Math.round(deliveryRate * 100),
      adsPlatformFeePct: Math.round(adsPlatformFeePct * 100),
      adsTotalCost: Math.round(adsTotalCost),
      netProfitPerOrder: Math.round(netProfitPerOrder),
      netMarginPct: Math.round(netMarginPct * 10) / 10,
      deliveredUnits,
      monthlyRevenue,
      monthlyNetProfit,
      breakEvenCpa,
    };
  }, [unitCostMad, sellingPriceMad, shippingCodMad, cpaAdsMad, codReturnRatePct, monthlyVolume, isAylalClient]);

  return (
    <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#E6F4F3]/70 border border-[#0E8C8A]/25 px-3.5 py-2.5 text-xs">
          <span className="flex items-center gap-2 text-[#073938] font-semibold">
            <Calculator className="w-4 h-4 text-[#0E8C8A] shrink-0" />
            Calculez votre bénéfice net réel en intégrant le taux de retour COD Maroc, la livraison et le CPA Ads.
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-md font-bold shrink-0 ${
              isAylalClient ? 'bg-[#073938] text-[#E8A33D]' : 'bg-white text-slate-700 border border-slate-200'
            }`}
          >
            Frais Ads : {metrics.adsPlatformFeePct} % {isAylalClient ? '(Client AYLAL)' : '(Standard Studio)'}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              ['tee', 'T-shirt Heavyweight'],
              ['hoodie', 'Hoodie Oversize'],
              ['ensemble', 'Ensemble Jogging'],
              ['custom', 'Personnalisé'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => applyPreset(key)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                garmentPreset === key
                  ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Coût produit / fabrication (MAD)</span>
            <TextInput
              type="number"
              min={10}
              value={unitCostMad}
              onChange={(e) => {
                setGarmentPreset('custom');
                setUnitCostMad(Math.max(10, Number(e.target.value) || 0));
              }}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Prix de vente boutique (MAD)</span>
            <TextInput
              type="number"
              min={30}
              value={sellingPriceMad}
              onChange={(e) => {
                setGarmentPreset('custom');
                setSellingPriceMad(Math.max(30, Number(e.target.value) || 0));
              }}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Livraison COD moyenne (MAD)</span>
            <TextInput
              type="number"
              min={0}
              value={shippingCodMad}
              onChange={(e) => setShippingCodMad(Math.max(0, Number(e.target.value) || 0))}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Coût pub par commande / CPA (MAD)</span>
            <TextInput
              type="number"
              min={0}
              value={cpaAdsMad}
              onChange={(e) => setCpaAdsMad(Math.max(0, Number(e.target.value) || 0))}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Taux de retour COD estimé (%)</span>
            <TextInput
              type="number"
              min={0}
              max={80}
              value={codReturnRatePct}
              onChange={(e) => setCodReturnRatePct(Math.min(80, Math.max(0, Number(e.target.value) || 0)))}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">Commandes visées / mois</span>
            <TextInput
              type="number"
              min={1}
              value={monthlyVolume}
              onChange={(e) => setMonthlyVolume(Math.max(1, Number(e.target.value) || 1))}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-[11px] font-bold uppercase text-slate-500">Bénéfice net / cmd</p>
            <p
              className={`text-xl font-extrabold tabular-nums mt-1 ${
                metrics.netProfitPerOrder >= 0 ? 'text-[#0E8C8A]' : 'text-red-600'
              }`}
            >
              {formatMad(metrics.netProfitPerOrder)}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Marge nette : <strong>{metrics.netMarginPct} %</strong>
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-[11px] font-bold uppercase text-slate-500">Taux de livraison</p>
            <p className="text-xl font-extrabold tabular-nums text-slate-900 mt-1">
              {metrics.deliveryRatePct} %
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {metrics.deliveredUnits} colis livrés / mois
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="text-[11px] font-bold uppercase text-slate-500">CPA max (seuil 0)</p>
            <p className="text-xl font-extrabold tabular-nums text-slate-900 mt-1">
              {formatMad(metrics.breakEvenCpa)}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Coût pub actuel : {formatMad(metrics.adsTotalCost)}
            </p>
          </div>

          <div className="rounded-xl border border-[#0E8C8A]/35 bg-[#E6F4F3]/60 p-3">
            <p className="text-[11px] font-bold uppercase text-[#073938]">Résultat net / mois</p>
            <p
              className={`text-xl font-extrabold tabular-nums mt-1 ${
                metrics.monthlyNetProfit >= 0 ? 'text-[#073938]' : 'text-red-600'
              }`}
            >
              {formatMad(metrics.monthlyNetProfit)}
            </p>
            <p className="text-[11px] text-slate-600 mt-0.5">
              CA encaissé : <strong>{formatMad(metrics.monthlyRevenue)}</strong>
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2 max-w-lg">
            <ShieldCheck className="w-4 h-4 text-[#0E8C8A] shrink-0 mt-0.5" />
            <span>
              Astuce Maroc : activez la confirmation WhatsApp automatique (étape 5) pour réduire le retour COD de 18 % à ~10 % et augmenter votre bénéfice net.
            </span>
          </div>
          <div className="flex items-center gap-2">
            {!isAylalClient && (
              <Button
                size="sm"
                variant="saffron"
                onClick={() => {
                  onClose?.();
                  navigateTo('/orders');
                }}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Produire chez AYLAL (5 % Ads)
              </Button>
            )}
            {inModal && onClose && (
              <Button size="sm" variant="secondary" onClick={onClose}>
                <TrendingUp className="w-3.5 h-3.5 text-[#0E8C8A]" />
                Fermer
              </Button>
            )}
          </div>
        </div>
      </div>
  );
}

export function MarginCalculatorModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Simulateur de marge & rentabilité E-commerce Maroc (COD)"
      maxWidth="max-w-3xl"
    >
      <MarginCalculatorContent inModal onClose={onClose} />
    </Modal>
  );
}
