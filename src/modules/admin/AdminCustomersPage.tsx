import { useState } from 'react';
import { Globe, Plus, Search, ShoppingBag, Sparkles } from 'lucide-react';
import { AlertBanner, Button, Card, SelectInput, TextInput } from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import {
  activateSubscription,
  confirmPendingBankTransfer,
  deactivateSubscription,
  getAllCustomers,
  getBrandProject,
  setClientTier,
  updateCustomerCrm,
} from '../../services';
import { User } from '../../types';
import { formatMad } from '../../utils/helpers';

type CrmFilter = 'all' | 'aylal' | 'saas' | 'prospects';

const CRM_STAGE_LABELS: Record<NonNullable<User['crmStage']>, string> = {
  lead: 'Prospect',
  onboarding: 'Onboarding',
  active_store: 'Boutique active',
  vip_aylal: 'VIP AYLAL',
};

export function AdminCustomersPage() {
  const { refresh } = useStudio();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<CrmFilter>('all');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});

  const allCustomers = getAllCustomers();

  const customers = allCustomers.filter((u) => {
    if (filter === 'aylal' && u.clientTier !== 'aylal_client') return false;
    if (filter === 'saas' && (u.clientTier === 'aylal_client' || u.subscriptionStatus !== 'active')) {
      return false;
    }
    if (filter === 'prospects' && u.subscriptionStatus === 'active') return false;

    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.companyName.toLowerCase().includes(q)
    );
  });

  const handleToggleTier = (userId: string, nextTier: 'studio_client' | 'aylal_client') => {
    setClientTier(userId, nextTier);
    refresh();
    setFeedback(
      nextTier === 'aylal_client'
        ? 'Statut Client AYLAL accordé : 5 % frais Ads et -15 % tokens débloqués.'
        : 'Statut remis sur Client Studio.'
    );
  };

  const handleToggleSub = (userId: string, isActive: boolean) => {
    if (isActive) {
      deactivateSubscription(userId);
    } else {
      activateSubscription(userId, 'boutique');
    }
    refresh();
    setFeedback('Statut d’abonnement mis à jour.');
  };

  const handleConfirmTransfer = (userId: string, transferId: string) => {
    const credited = confirmPendingBankTransfer(userId, transferId);
    refresh();
    setFeedback(`Virement confirmé : +${formatMad(credited)} crédités au client.`);
  };

  const handleStageChange = (userId: string, stage: NonNullable<User['crmStage']>) => {
    updateCustomerCrm(userId, { crmStage: stage });
    refresh();
    setFeedback(`Étape CRM mise à jour : ${CRM_STAGE_LABELS[stage]}.`);
  };

  const handleSaveNotes = (userId: string, fallbackNote: string) => {
    const nextNote = notesDraft[userId] ?? fallbackNote;
    updateCustomerCrm(userId, { crmNotes: nextNote });
    refresh();
    setFeedback('Note CRM enregistrée.');
  };

  const handleGiftTokens = (userId: string, currentTokens: number) => {
    updateCustomerCrm(userId, { tokens: currentTokens + 50 });
    refresh();
    setFeedback('+50 tokens offerts au client.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          CRM Clients, Boutiques & Statut Client AYLAL
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Suivez chaque compte (Clients AYLAL, abonnés Studio SaaS, prospects), leurs domaines/WooCommerce et notes commerciales.
        </p>
      </div>

      {/* Search & Filter toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <TextInput
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher marque, email ou nom..."
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: `Tous (${allCustomers.length})` },
              {
                id: 'aylal',
                label: `Clients AYLAL (${allCustomers.filter((c) => c.clientTier === 'aylal_client').length})`,
              },
              {
                id: 'saas',
                label: `Studio SaaS (${allCustomers.filter((c) => c.clientTier !== 'aylal_client' && c.subscriptionStatus === 'active').length})`,
              },
              {
                id: 'prospects',
                label: `Prospects (${allCustomers.filter((c) => c.subscriptionStatus !== 'active').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                filter === tab.id
                  ? 'border-[#0E8C8A] bg-[#0E8C8A] text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <AlertBanner tone="success" message={feedback} onClose={() => setFeedback(null)} />
      )}

      <div className="space-y-4">
        {customers.length === 0 && (
          <Card className="text-sm text-slate-500">Aucun client ne correspond à ce filtre.</Card>
        )}
        {customers.map((u) => {
          const isAylal = u.clientTier === 'aylal_client';
          const isSubActive = u.subscriptionStatus === 'active';
          const brandProject = getBrandProject(u.id);
          const domains = brandProject.domains || [];
          const syncedProducts = brandProject.syncedProducts || [];
          const pendingTransfers = u.pendingTransfers || [];
          const primaryDomain =
            domains.find((d) => d.isPrimary) || domains[0];
          const stage = u.crmStage || (isAylal ? 'vip_aylal' : isSubActive ? 'active_store' : 'lead');
          const noteValue = notesDraft[u.id] ?? (u.crmNotes || '');

          return (
            <Card key={u.id} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full bg-[#0E8C8A] text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {u.avatarInitials}
                  </span>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900">{u.name}</span>
                      <span className="text-xs font-semibold text-slate-500">· {u.companyName}</span>
                      {isAylal ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#E6F4F3] text-[#073938]">
                          <Sparkles className="w-3 h-3 text-[#E8A33D]" />
                          Client AYLAL
                        </span>
                      ) : (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {isSubActive ? `Studio SaaS (${u.subscriptionPlan})` : 'Prospect'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {u.email} · Portefeuille{' '}
                      <strong className="tabular-nums">{formatMad(u.walletMad)}</strong> ·{' '}
                      <strong className="tabular-nums">{u.tokens} tokens</strong>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleGiftTokens(u.id, u.tokens)}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    50 tokens
                  </Button>
                  <Button
                    size="sm"
                    variant={isAylal ? 'secondary' : 'primary'}
                    onClick={() =>
                      handleToggleTier(u.id, isAylal ? 'studio_client' : 'aylal_client')
                    }
                  >
                    {isAylal ? 'Passer Client Studio' : 'Accorder Client AYLAL'}
                  </Button>
                  <Button
                    size="sm"
                    variant={isSubActive ? 'secondary' : 'saffron'}
                    onClick={() => handleToggleSub(u.id, isSubActive)}
                  >
                    {isSubActive ? `Actif (${u.subscriptionPlan})` : 'Activer abonnement'}
                  </Button>
                </div>
              </div>

              {/* Brand / Domain / WooCommerce + CRM Pipeline & Notes */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-3 border-t border-slate-100 items-end">
                <div className="lg:col-span-5 flex flex-wrap gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
                    <Globe className="w-3.5 h-3.5 text-[#0E8C8A]" />
                    {primaryDomain
                      ? `${primaryDomain.name}${primaryDomain.tld} (${primaryDomain.connectionType === 'connected' ? 'Connecté' : 'Acheté'})`
                      : 'Aucun domaine'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
                    <ShoppingBag className="w-3.5 h-3.5 text-[#0E8C8A]" />
                    Woo : {brandProject.wooConnection?.connected ? 'Connecté' : 'Non lié'} ·{' '}
                    {syncedProducts.length} prod ·{' '}
                    {(brandProject.storeOrders || []).length} cmd
                  </span>
                </div>

                <div className="lg:col-span-3">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Pipeline CRM
                  </label>
                  <SelectInput
                    value={stage}
                    onChange={(e) =>
                      handleStageChange(u.id, e.target.value as NonNullable<User['crmStage']>)
                    }
                  >
                    <option value="lead">Prospect</option>
                    <option value="onboarding">Onboarding</option>
                    <option value="active_store">Boutique active</option>
                    <option value="vip_aylal">VIP AYLAL</option>
                  </SelectInput>
                </div>

                <div className="lg:col-span-4 flex items-end gap-2">
                  <div className="flex-1">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      Note commerciale CRM
                    </label>
                    <TextInput
                      value={noteValue}
                      onChange={(e) =>
                        setNotesDraft((prev) => ({ ...prev, [u.id]: e.target.value }))
                      }
                      placeholder="Suivi compte, besoin WooCommerce / Ads..."
                    />
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleSaveNotes(u.id, u.crmNotes || '')}
                  >
                    Enregistrer
                  </Button>
                </div>
              </div>

              {pendingTransfers.length > 0 && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-2">
                  <p className="text-xs font-bold text-amber-900">
                    Virement(s) bancaire(s) en attente de validation
                  </p>
                  {pendingTransfers.map((t) => (
                    <div
                      key={t.id}
                      className="flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <span>
                        Réf. <strong className="font-mono">{t.ref}</strong> ·{' '}
                        <strong className="tabular-nums">{formatMad(t.amountMad)}</strong>
                      </span>
                      <Button
                        size="sm"
                        onClick={() => handleConfirmTransfer(u.id, t.id)}
                      >
                        Confirmer réception virement
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
