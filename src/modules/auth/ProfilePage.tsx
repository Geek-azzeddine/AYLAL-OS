import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { AlertBanner, Button, Card, FormField, TextInput } from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import { updateUserProfile } from '../../services';
import { formatDate, formatMad } from '../../utils/helpers';

export function ProfilePage() {
  const { currentUser, refresh } = useStudio();
  const [name, setName] = useState(currentUser?.name || '');
  const [companyName, setCompanyName] = useState(currentUser?.companyName || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [country, setCountry] = useState(currentUser?.country || 'Maroc');
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; msg: string } | null>(null);

  if (!currentUser) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateUserProfile(currentUser.id, { name, companyName, phone, country });
    if (!res.ok) {
      setFeedback({ tone: 'error', msg: res.error || 'Mise à jour impossible.' });
      return;
    }
    refresh();
    setFeedback({ tone: 'success', msg: 'Informations du compte enregistrées.' });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Mon compte</h1>
        <p className="text-sm text-slate-600 mt-1">
          Coordonnées de votre marque et statut d’accès sur AYLAL Studio.
        </p>
      </div>

      {feedback && (
        <AlertBanner
          tone={feedback.tone}
          message={feedback.msg}
          onClose={() => setFeedback(null)}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <form onSubmit={handleSave} className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Profil & entreprise</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Nom complet" required>
                <TextInput value={name} onChange={(e) => setName(e.target.value)} />
              </FormField>
              <FormField label="Marque / Société" required>
                <TextInput value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
              </FormField>
              <FormField label="Téléphone WhatsApp">
                <TextInput
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+212 6 ..."
                />
              </FormField>
              <FormField label="Pays">
                <TextInput value={country} onChange={(e) => setCountry(e.target.value)} />
              </FormField>
            </div>
            <FormField label="E-mail du compte">
              <TextInput value={currentUser.email} disabled className="bg-slate-50 text-slate-500" />
            </FormField>
            <Button type="submit">Enregistrer les modifications</Button>
          </form>
        </Card>

        <Card className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Statut AYLAL</h2>
          <div className="rounded-xl bg-[#073938] text-white p-4 space-y-2">
            <div className="flex items-center gap-2 text-[#E8A33D] font-bold text-sm">
              <Sparkles className="w-4 h-4" />
              <span>
                {currentUser.clientTier === 'aylal_client' ? 'Client AYLAL' : 'Client Studio'}
              </span>
            </div>
            <p className="text-xs text-teal-100/85">
              {currentUser.clientTier === 'aylal_client'
                ? 'Production active avec AYLAL : Ads Manager débloqué, -15 % tokens et outils photo illimités.'
                : 'Passez une première production textile avec Sanaa pour débloquer le statut Client AYLAL.'}
            </p>
          </div>

          <div className="divide-y divide-slate-200 text-sm">
            <div className="flex justify-between py-2.5">
              <span className="text-slate-500">Portefeuille</span>
              <span className="font-bold tabular-nums">{formatMad(currentUser.walletMad)}</span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-slate-500">Tokens vidéo</span>
              <span className="font-bold tabular-nums">{currentUser.tokens}</span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-slate-500">Générations IA offertes</span>
              <span className="font-bold tabular-nums">{currentUser.freeAiRemaining} / 3</span>
            </div>
            <div className="flex justify-between py-2.5">
              <span className="text-slate-500">Membre depuis</span>
              <span>{formatDate(currentUser.createdAt)}</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
