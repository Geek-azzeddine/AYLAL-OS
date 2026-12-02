import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { AlertBanner, Button, Card, ConfirmDialog, FormField, TextInput } from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import { restoreInitialDemoDataset, updateAppSettings } from '../../services';

export function AdminSettingsPage() {
  const { db, refresh } = useStudio();
  const [platformName, setPlatformName] = useState(db.settings.platformName);
  const [whatsappNumber, setWhatsappNumber] = useState(db.settings.whatsappNumber);
  const [salesEmail, setSalesEmail] = useState(db.settings.salesEmail);
  const [dailyQuota, setDailyQuota] = useState(db.settings.dailyPublicPhotoQuota);
  const [adsFeePercent, setAdsFeePercent] = useState(db.settings.adsFeePercent);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateAppSettings({
      platformName: platformName.trim() || 'AYLAL Studio',
      whatsappNumber: whatsappNumber.trim(),
      salesEmail: salesEmail.trim(),
      dailyPublicPhotoQuota: Math.max(1, Number(dailyQuota) || 3),
      adsFeePercent: Math.min(5, Math.max(0, Number(adsFeePercent) || 5)),
    });
    refresh();
    setFeedback('Paramètres AYLAL mis à jour.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">Paramètres AYLAL</h1>
        <p className="text-sm text-slate-600 mt-1">
          Coordonnées officielles, quotas journaliers photo et plafond de commission Ads Manager.
        </p>
      </div>

      {feedback && (
        <AlertBanner tone="success" message={feedback} onClose={() => setFeedback(null)} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-7">
          <form onSubmit={handleSave} className="space-y-4">
            <FormField label="Nom de la plateforme">
              <TextInput value={platformName} onChange={(e) => setPlatformName(e.target.value)} />
            </FormField>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="WhatsApp Sanaa / Support">
                <TextInput
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                />
              </FormField>
              <FormField label="E-mail commercial">
                <TextInput value={salesEmail} onChange={(e) => setSalesEmail(e.target.value)} />
              </FormField>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Quota photo gratuit / jour (Client Studio)">
                <TextInput
                  type="number"
                  min={1}
                  value={dailyQuota}
                  onChange={(e) => setDailyQuota(Number(e.target.value) || 3)}
                />
              </FormField>
              <FormField label="Frais Ads Manager (≤ 5 %)">
                <TextInput
                  type="number"
                  min={0}
                  max={5}
                  value={adsFeePercent}
                  onChange={(e) => setAdsFeePercent(Number(e.target.value) || 5)}
                />
              </FormField>
            </div>
            <Button type="submit">Enregistrer les paramètres</Button>
          </form>
        </Card>

        <Card className="lg:col-span-5 space-y-4 border-red-200 bg-red-50/40">
          <h2 className="text-base font-bold text-slate-900">Réinitialisation démonstration</h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Restaure la base locale initiale (Salma Wear #28800 à 60 %, Atelier Nour #28814, catalogue 12 produits et portefeuilles de test).
          </p>
          <Button variant="danger" size="sm" onClick={() => setConfirmReset(true)}>
            <RotateCcw className="w-4 h-4" />
            Réinitialiser les données démo
          </Button>
        </Card>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Réinitialiser la base locale ?"
        message="Toutes vos modifications de test (portefeuille, simulations, devis créés) seront remises aux valeurs initiales AYLAL."
        danger
        confirmLabel="Réinitialiser"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          restoreInitialDemoDataset();
          refresh();
          setConfirmReset(false);
          setFeedback('Données de démonstration restaurées.');
        }}
      />
    </div>
  );
}
