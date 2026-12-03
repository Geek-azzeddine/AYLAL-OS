import React, { useState } from 'react';
import { ArrowLeftRight, ArrowRight, CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import {
  connectWithAylalAccount,
  fetchLiveAylalOrdersByEmail,
  importLiveAylalOrdersIntoStudio,
  syncPurchasedProductsFromAylal,
  verifyAylalCustomerOnWoo,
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
    currentUser?.aylalAccountEmail || currentUser?.email || ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notRegistered, setNotRegistered] = useState(false);

  const buttonText =
    label ||
    (mode === 'auth' ? 'Connecter avec mon compte aylal.com' : 'Connecter mon compte aylal.com');

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotRegistered(false);
    setSubmitting(true);

    const verification = await verifyAylalCustomerOnWoo(aylalEmail);
    if (verification.error) {
      setSubmitting(false);
      setError(verification.error);
      return;
    }

    if (!verification.registered) {
      setSubmitting(false);
      setNotRegistered(true);
      setError(
        verification.message ||
          'Aucun compte client enregistré sur aylal.com avec cet e-mail. Seuls les clients inscrits sur aylal.com peuvent se connecter avec un compte AYLAL.'
      );
      return;
    }

    const res = connectWithAylalAccount({
      userId: mode === 'link' ? currentUser?.id : undefined,
      aylalEmail,
      customerName: verification.customer?.name,
      companyName: verification.customer?.companyName || currentUser?.companyName,
      phone: verification.customer?.phone,
      city: verification.customer?.city,
      verifiedOnWoo: true,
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
          setNotRegistered(false);
          setAylalEmail(currentUser?.aylalAccountEmail || currentUser?.email || '');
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
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#E6F4F3] text-[#073938] shrink-0">
          Clients aylal.com
        </span>
      </button>

      <Modal
        open={open}
        title="Vérification & Connexion client aylal.com"
        onClose={() => setOpen(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleConfirm} className="space-y-4">
          <div className="flex items-center justify-center gap-3 py-1">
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
            Réservé aux clients déjà inscrits sur <strong>aylal.com</strong>. Nous vérifions votre adresse e-mail directement auprès de la base WooCommerce <strong>aylal.com</strong>.
          </p>

          {error && (
            <div className="space-y-2.5">
              <AlertBanner
                tone="error"
                message={error}
                onClose={() => {
                  setError(null);
                  setNotRegistered(false);
                }}
              />
              {notRegistered && mode === 'auth' && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-col gap-2">
                  <p className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                    Pas encore client sur aylal.com ?
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    fullWidth
                    onClick={() => {
                      setOpen(false);
                      navigateTo('/register', aylarEmailParam(aylalEmail));
                    }}
                  >
                    Créer mon compte Studio & choisir un abonnement
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              )}
            </div>
          )}

          <FormField label="E-mail enregistré sur aylal.com" required>
            <TextInput
              type="email"
              value={aylalEmail}
              onChange={(e) => setAylalEmail(e.target.value)}
              placeholder="vous@votremarque.ma"
            />
          </FormField>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1.5 text-xs text-slate-700">
            <p className="font-bold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#0E8C8A]" />
              Vérification WooCommerce aylal.com :
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Contrôle d’existence du compte client sur aylal.com</span>
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Synchronisation de vos commandes livrées vers votre boutique</span>
            </p>
            <p className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Activation des avantages Client Usine AYLAL (Ads ≤ 5 %, Photo illimité)</span>
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)} disabled={submitting}>
              Annuler
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Vérification sur aylal.com...' : 'Vérifier et connecter'}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

function aylarEmailParam(email: string): Record<string, string> | undefined {
  const trimmed = email.trim();
  return trimmed ? { email: trimmed } : undefined;
}
