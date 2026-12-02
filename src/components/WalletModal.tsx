import { useState } from 'react';
import { Building2, CheckCircle2, CreditCard, Landmark, Sparkles } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import {
  confirmPendingBankTransfer,
  createPendingBankTransfer,
  topUpWalletInstant,
} from '../services';
import { formatMad } from '../utils/helpers';
import { AlertBanner, Button, Modal } from './ui';

const PRESET_AMOUNTS = [500, 1000, 2000, 5000, 10000];

export function WalletModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { currentUser, refresh } = useStudio();
  const [amount, setAmount] = useState(1000);
  const [method, setMethod] = useState<'virement' | 'cmi' | 'paypal'>('virement');
  const [bankRef, setBankRef] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!currentUser) return null;

  const handleClose = () => {
    setBankRef(null);
    setFeedback(null);
    onClose();
  };

  const handleSubmit = () => {
    setFeedback(null);
    if (method === 'virement') {
      const ref = createPendingBankTransfer(currentUser.id, amount);
      setBankRef(ref);
      refresh();
      return;
    }
    const methodLabel = method === 'cmi' ? 'Carte bancaire (CMI)' : 'PayPal';
    topUpWalletInstant(currentUser.id, amount, methodLabel);
    refresh();
    setFeedback(`Démo : ${formatMad(amount)} crédités immédiatement sur votre portefeuille via ${methodLabel}.`);
  };

  const handleSimulateReceipt = (transferId: string) => {
    const credited = confirmPendingBankTransfer(currentUser.id, transferId);
    refresh();
    setFeedback(`Démo : virement reçu, ${formatMad(credited)} ajoutés au portefeuille.`);
  };

  return (
    <Modal open={open} title="Portefeuille AYLAL Studio" onClose={handleClose} maxWidth="max-w-xl">
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-4 rounded-xl bg-[#073938] px-4 py-3 text-white">
          <div>
            <p className="text-xs uppercase tracking-wider text-teal-200/80">Solde disponible</p>
            <p className="text-2xl font-extrabold tabular-nums text-[#E8A33D]">
              {formatMad(currentUser.walletMad)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wider text-teal-200/80">Tokens vidéo & studio</p>
            <p className="text-lg font-bold tabular-nums text-white">{currentUser.tokens} tokens</p>
          </div>
        </div>

        {feedback && (
          <AlertBanner tone="success" message={feedback} onClose={() => setFeedback(null)} />
        )}

        {bankRef ? (
          <div className="space-y-4">
            <AlertBanner
              tone="info"
              title="Facture pro forma générée"
              message="Effectuez le virement avec la référence ci-dessous. En production, votre portefeuille est crédité sous 1 à 3 jours ouvrés après réception."
            />
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 text-sm">
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-500">Bénéficiaire</span>
                <span className="font-semibold text-slate-900">AYLAL FABRIC SARL (démo)</span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-500">RIB</span>
                <span className="font-mono text-xs sm:text-sm text-slate-900">
                  000 000 0000000000000000 00 (exemple)
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-500">Montant</span>
                <span className="font-bold tabular-nums text-slate-900">{formatMad(amount)}</span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-500">Référence à indiquer</span>
                <span className="font-mono font-bold text-[#0E8C8A]">{bankRef}</span>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3">
              <Button variant="secondary" onClick={() => setBankRef(null)}>
                Retour
              </Button>
              <Button onClick={() => setBankRef(null)}>
                <CheckCircle2 className="w-4 h-4" />
                J’ai noté la référence
              </Button>
            </div>
          </div>
        ) : (
          <>
            {currentUser.pendingTransfers.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Virements en attente de réception
                </p>
                <div className="space-y-2">
                  {currentUser.pendingTransfers.map((trf) => (
                    <div
                      key={trf.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-sm"
                    >
                      <div>
                        <span className="font-mono font-bold text-slate-900">{trf.ref}</span>
                        <span className="mx-2 text-slate-400">·</span>
                        <span className="font-semibold tabular-nums text-slate-800">
                          {formatMad(trf.amountMad)}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleSimulateReceipt(trf.id)}
                      >
                        Simuler la réception (démo)
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Montant</p>
              <div className="flex flex-wrap gap-2">
                {PRESET_AMOUNTS.map((val) => {
                  const active = amount === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAmount(val)}
                      className={`min-h-[40px] px-3.5 rounded-full border text-sm font-semibold tabular-nums cursor-pointer transition-colors ${
                        active
                          ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {formatMad(val)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Moyen de paiement
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setMethod('virement')}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold cursor-pointer transition-colors ${
                    method === 'virement'
                      ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Landmark className="w-4 h-4 shrink-0" />
                  <span>Virement bancaire (recommandé)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMethod('cmi')}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold cursor-pointer transition-colors ${
                    method === 'cmi'
                      ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <CreditCard className="w-4 h-4 shrink-0" />
                  <span>Carte bancaire (CMI)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMethod('paypal')}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-semibold cursor-pointer transition-colors ${
                    method === 'paypal'
                      ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Building2 className="w-4 h-4 shrink-0" />
                  <span>PayPal</span>
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-600 flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-[#0E8C8A] shrink-0 mt-0.5" />
              <span>
                {method === 'virement'
                  ? 'Pour les professionnels : une facture pro forma est générée puis votre portefeuille est crédité à réception.'
                  : 'Paiement instantané simulé : votre portefeuille est crédité immédiatement pour vos tests.'}
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-1">
              <Button variant="secondary" onClick={handleClose}>
                Fermer
              </Button>
              <Button onClick={handleSubmit}>
                {method === 'virement' ? 'Générer la facture pro forma' : `Payer ${formatMad(amount)}`}
              </Button>
            </div>
          </>
        )}

        <p className="text-[11px] text-slate-400">
          Démonstration : aucune transaction bancaire réelle n’est exécutée.
        </p>
      </div>
    </Modal>
  );
}
