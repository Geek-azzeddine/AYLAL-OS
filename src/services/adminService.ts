import { AdCampaign, PromoCoupon, StudioDatabase, User } from '../types';
import { generateId, nowIso } from '../utils/helpers';
import { getDatabase, resetDemoDatabase, updateDatabase } from './storageService';

export function getAllCustomers(): User[] {
  return getDatabase()
    .users.filter((u) => u.role === 'customer')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function getAdminStats() {
  const db = getDatabase();
  const customers = db.users.filter((u) => u.role === 'customer');
  const activeCampaigns = db.campaigns.filter((c) => c.status === 'active');
  return {
    totalCustomers: customers.length,
    aylalClients: customers.filter((c) => c.clientTier === 'aylal_client').length,
    activeSubscribers: customers.filter((c) => c.subscriptionStatus === 'active').length,
    totalProducts: db.products.length,
    totalOrders: db.orders.length,
    pendingRequests: db.orders.filter((o) =>
      ['request', 'recap_approved', 'offer_sent'].includes(o.status)
    ).length,
    activeProductions: db.orders.filter((o) =>
      ['deposit_paid', 'in_production'].includes(o.status)
    ).length,
    pendingTransfers: customers.reduce((sum, c) => sum + (c.pendingTransfers || []).length, 0),
    activeCampaigns: activeCampaigns.length,
    activePromos: (db.promos || []).filter((p) => p.active).length,
  };
}

export function updateCustomerCrm(
  userId: string,
  patch: Partial<Pick<User, 'crmStage' | 'crmNotes' | 'tokens'>>
): void {
  const ts = nowIso();
  updateDatabase((curr) => ({
    ...curr,
    users: curr.users.map((u) => (u.id === userId ? { ...u, ...patch, updatedAt: ts } : u)),
  }));
}

export function getAllAdCampaigns(): AdCampaign[] {
  return [...getDatabase().campaigns].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function updateAdCampaignStatus(
  campaignId: string,
  status: AdCampaign['status']
): void {
  updateDatabase((curr) => ({
    ...curr,
    campaigns: curr.campaigns.map((c) => (c.id === campaignId ? { ...c, status } : c)),
    activityLogs: [
      {
        id: generateId('act'),
        userId: 'usr_admin',
        summary: `Statut campagne publicitaire mis à jour : ${status}`,
        createdAt: nowIso(),
      },
      ...curr.activityLogs,
    ],
  }));
}

export function getAllPromos(): PromoCoupon[] {
  return [...(getDatabase().promos || [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createPromoCoupon(input: {
  code: string;
  title: string;
  target: PromoCoupon['target'];
  discountPercent: number;
}): PromoCoupon {
  const promo: PromoCoupon = {
    id: generateId('prm'),
    code: input.code.trim().toUpperCase(),
    title: input.title.trim(),
    target: input.target,
    discountPercent: Math.min(80, Math.max(5, input.discountPercent)),
    active: true,
    redemptions: 0,
    createdAt: nowIso(),
  };

  updateDatabase((curr) => ({
    ...curr,
    promos: [promo, ...(curr.promos || [])],
    activityLogs: [
      {
        id: generateId('act'),
        userId: 'usr_admin',
        summary: `Code promo créé : ${promo.code} (-${promo.discountPercent} %)`,
        createdAt: nowIso(),
      },
      ...curr.activityLogs,
    ],
  }));

  return promo;
}

export function togglePromoCoupon(promoId: string): void {
  updateDatabase((curr) => ({
    ...curr,
    promos: (curr.promos || []).map((p) => (p.id === promoId ? { ...p, active: !p.active } : p)),
  }));
}

export function updateAppSettings(patch: Partial<StudioDatabase['settings']>): void {
  updateDatabase((curr) => ({
    ...curr,
    settings: { ...curr.settings, ...patch },
  }));
}

export function restoreInitialDemoDataset(): void {
  resetDemoDatabase();
}
