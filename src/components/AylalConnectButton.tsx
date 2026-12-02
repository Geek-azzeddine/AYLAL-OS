import React, { useState } from 'react';
import { ArrowLeftRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import {
  connectWithAylalAccount,
  fetchLiveAylalOrdersByEmail,
  importLiveAylalOrdersIntoStudio,
  syncPurchasedProductsFromAylal,
} from '../services';
import { navigateTo } from '../utils/router';
import { AlertBanner, Button, FormField, Modal, TextInput } from './ui';

export function AylalConnectButton({
  mode = 'link',
  label,
  fullWidth = false,
  onConnected,
}: {
  mode?: 'auth' | 'link';
  label?: string;
  fullWidth?: boolean;
  onConnected?: (email: string) => void;
}) {
  const { currentUser, refresh } = useStudio();
  const [open, setOpen] = useState(false);
  const [aylalEmail, setAylalEmail] = useState(
    currentUser?.aylalAccountEmail || currentUser?.email || 'salma@salma-wear.ma'
  );
  const [companyName, setCompanyName] = useState(currentUser?.companyName || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const buttonText =
    label ||
    (mode === 'auth' ? 'Continuer avec mon compte aylal.com' : 'Connecter avec mon compte aylal.com');

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const res = connectWithAylalAccount({
      userId: mode === 'link' ? currentUser?.id : undefined,
      aylalEmail,
      companyName,
    });
    if (!res.ok || !res.data) {
      setSubmitting(false);
      setError(res.error || 'Connexion avec aylal.com impossible.');
      return;
    }

    const liveOrdersRes = await fetchLiveAylalOrdersByEmail(aylalEmail);
    if (liveOrdersRes.live && liveOrdersRes.orders.length > 0) {
      importLiveAylalOrdersIntoStudio(res.data.user.id, liveOrdersRes.orders);
    } else {
      syncPurchasedProductsFromAylal(res.data.user.id);
    }

    setSubmitting(false);
    refresh();
    setOpen(false);
    onConnected?.(res.data.user.aylalAccountEmail || aylalEmail);

    if (mode === 'auth') {
      navigateTo(res.data.user.role === 'admin' ? '/admin' : '/dashboard');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setAylalEmail(currentUser?.aylalAccountEmail || currentUser?.email || 'salma@salma-wear.ma');
          setCompanyName(currentUser?.companyName || '');
          setOpen(true);
        }}
        className={`${fullWidth ? 'w-full' : ''} inline-flex items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-900 shadow-xs hover:bg-slate-50 hover:border-[#0E8C8A] transition-colors cursor-pointer min-h-[44px]`}
      >
        <span className="w-6 h-6 rounded-md bg-[#073938] flex items-center justify-center shrink-0">
          <svg viewBox="0 0 26 26" className="w-4 h-4" aria-hidden="true">
            <path d="M13 4l2.3 6.7L22 13l-6.7 2.3L13 22l-2.3-6.7L4 13l6.7-2.3z" fill="#E8A33D" />
          </svg>
        </span>
        <span>{buttonText}</span>
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E6F4F3] text-[#073938] shrink-0">
          aylal.com
        </span>
      </button>

      <Modal
        open={open}
        title="Connexion sécurisée avec aylal.com"
        onClose={() => setOpen(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleConfirm} className="space-y-4">
          <div className="flex items-center justify-center gap-3 py-2">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <span className="w-6 h-6 rounded-md bg-[#073938] flex items-center justify-center">
                <svg viewBox="0 0 26 26" className="w-4 h-4" aria-hidden="true">
                  <path d="M13 4l2.3 6.7L22 13l-6.7 2.3L13 22l-2.3-6.7L4 13l6.7-2.3z" fill="#E8A33D" />
                </svg>
              </span>
              <span className="text-xs font-extrabold text-slate-900">aylal.com</span>
            </div>
            <ArrowLeftRight className="w-4 h-4 text-[#0E8C8A]" />
            <div className="flex items-center gap-2 rounded-xl border border-[#0E8C8A]/30 bg-[#E6F4F3] px-3 py-2">
              <span className="w-6 h-6 rounded-md bg-[#0E8C8A] flex items-center justify-center">
                <svg viewBox="0 0 26 26" className="w-4 h-4" aria-hidden="true">
                  <path d="M13 4l2.3 6.7L22 13l-6.7 2.3L13 22l-2.3-6.7L4 13l6.7-2.3z" fill="#FFFFFF" />
                </svg>
              </span>
              <span className="text-xs font-extrabold text-[#073938]">studio.aylal.com</span>
            </div>
          </div>

          <p className="text-xs text-slate-600 text-center">
            Autorisez <strong>studio.aylal.com</strong> à accéder à votre compte fabricant{' '}
            <strong>aylal.com</strong> pour récupérer vos commandes terminées & livrées.
          </p>

          {error && <AlertBanner tone="error" message={error} onClose={() => setError(null)} />}

          <FormField label="E-mail de votre compte aylal.com" required>
            <TextInput
              type="email"
              value={aylalEmail}
              onChange={(e) => setAylalEmail(e.target.value)}
              placeholder="vous@votremarque.ma"
            />
          </FormField>

          {mode === 'auth' && (
            <FormField label="Nom de votre marque (si nouveau compte)">
              <TextInput
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="ex. Casablanca Studio"
              />
            </FormField>
          )}

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1.5 text-xs text-slate-700">
            <p className="font-bold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#0E8C8A]" />
              Autorisations demandées :
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Synchroniser vos commandes terminées & livrées depuis aylal.com</span>
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Importer vos fiches articles dans votre boutique WooCommerce</span>
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Activer le statut Client AYLAL (Ads ≤ 5 %, Photo illimité, -15 % tokens)</span>
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={submitting}>
              Annuler
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Synchronisation en cours...' : 'Autoriser et connecter'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
