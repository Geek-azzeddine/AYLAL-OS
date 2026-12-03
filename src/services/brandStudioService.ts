import {
  GARMENT_COLORS,
  HOSTING_PLANS,
  PAYMENT_GATEWAY_PRICING,
  STUDIO_THEMES,
  createDefaultBrandProject,
} from '../data/mockData';
import {
  BrandProjectState,
  SavedSimulation,
  ServiceResult,
  SyncedStoreProduct,
} from '../types';
import { generateId, nowIso } from '../utils/helpers';
import { getDatabase, updateDatabase } from './storageService';

const DEFAULT_RETAIL_PRICES: Record<string, number> = {
  tee: 220,
  polo: 290,
  hoodie: 449,
  sweat: 360,
  pants: 340,
  short: 260,
  jacket: 540,
};

export function syncPurchasedProductsFromAylal(userId: string): SyncedStoreProduct[] {
  const db = getDatabase();
  const bp = getBrandProject(userId);
  const userOrders = db.orders.filter((o) => o.userId === userId && o.status !== 'request');
  const existingCustom = (bp.syncedProducts || []).filter((sp) => sp.source === 'custom');
  const existingByKey = new Map(
    (bp.syncedProducts || [])
      .filter((sp) => sp.source !== 'custom')
      .map((sp) => [`${sp.orderId}:${sp.productId}:${sp.colorName}`, sp])
  );

  const nextAylalSynced: SyncedStoreProduct[] = [];
  const nextSelectedIds = new Set<number>(bp.selectedProductIds);

  userOrders.forEach((order) => {
    order.items.forEach((item) => {
      const productMeta = db.products.find((p) => p.id === item.productId);
      const shape = productMeta?.shape || 'tee';
      const colorMatch = GARMENT_COLORS.find(
        (c) => c.name.toLowerCase() === item.colorName.toLowerCase()
      );
      const key = `${order.id}:${item.productId}:${item.colorName}`;
      const prev = existingByKey.get(key);

      nextSelectedIds.add(item.productId);
      nextAylalSynced.push({
        id: prev?.id || generateId('sync'),
        orderId: order.id,
        orderNumber: order.orderNumber,
        productId: item.productId,
        productName: item.productName,
        shape,
        colorName: item.colorName,
        colorHex: colorMatch?.hex || prev?.colorHex || '#0E8C8A',
        totalQty: item.totalQty,
        sizes: item.sizes,
        productionStatus: order.status,
        retailPriceMad: prev?.retailPriceMad ?? (DEFAULT_RETAIL_PRICES[shape] || 280),
        publishedToStore: prev?.publishedToStore ?? true,
        source: 'aylal',
      });
    });
  });

  const combined = [...nextAylalSynced, ...existingCustom];
  const ts = nowIso();
  updateBrandProject(userId, (curr) => ({
    ...curr,
    selectedProductIds: Array.from(nextSelectedIds),
    syncedProducts: combined,
    lastAylalSyncAt: ts,
  }));

  updateDatabase((curr) => ({
    ...curr,
    activityLogs: [
      {
        id: generateId('act'),
        userId,
        summary: `Synchronisation aylal.com → studio.aylal.com (${nextAylalSynced.length} produit(s) usine)`,
        createdAt: ts,
      },
      ...curr.activityLogs,
    ],
  }));

  return combined;
}

export function addCustomStoreProduct(
  userId: string,
  input: {
    productName: string;
    shape: SyncedStoreProduct['shape'];
    colorName: string;
    colorHex: string;
    retailPriceMad: number;
    totalQty: number;
    customImageSrc?: string;
    description?: string;
  }
): SyncedStoreProduct {
  const created: SyncedStoreProduct = {
    id: generateId('cust_prod'),
    orderId: 'custom_upload',
    orderNumber: 'PROPRE',
    productId: 0,
    productName: input.productName.trim(),
    shape: input.shape,
    colorName: input.colorName,
    colorHex: input.colorHex,
    totalQty: Math.max(1, input.totalQty),
    sizes: { Unique: Math.max(1, input.totalQty) },
    productionStatus: 'shipped',
    retailPriceMad: Math.max(20, input.retailPriceMad),
    publishedToStore: true,
    source: 'custom',
    customImageSrc: input.customImageSrc,
    sku: `PERSO-${Math.floor(100 + Math.random() * 899)}`,
    description: input.description?.trim(),
  };

  updateBrandProject(userId, (curr) => ({
    ...curr,
    syncedProducts: [created, ...(curr.syncedProducts || [])],
  }));

  updateDatabase((curr) => ({
    ...curr,
    activityLogs: [
      {
        id: generateId('act'),
        userId,
        summary: `Produit personnel importé en boutique : ${created.productName} (${created.retailPriceMad} MAD)`,
        createdAt: nowIso(),
      },
      ...curr.activityLogs,
    ],
  }));

  return created;
}

export function removeSyncedStoreProduct(userId: string, syncedId: string): void {
  updateBrandProject(userId, (curr) => ({
    ...curr,
    syncedProducts: (curr.syncedProducts || []).filter((sp) => sp.id !== syncedId),
  }));
}

export function connectExistingDomain(
  userId: string,
  rawDomain: string,
  makePrimary = true
): ServiceResult<{ domain: string }> {
  const clean = rawDomain
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0];

  const match = clean.match(/^([a-z0-9-]+)(\.[a-z0-9.-]+)$/);
  if (!match) {
    return { ok: false, error: 'Entrez un nom de domaine valide (ex. maboutique.ma ou monbrand.com).' };
  }

  const [, name, tld] = match;
  updateBrandProject(userId, (curr) => {
    const filtered = curr.domains.filter((d) => !(d.name === name && d.tld === tld));
    const resetPrimary = makePrimary ? filtered.map((d) => ({ ...d, isPrimary: false })) : filtered;
    return {
      ...curr,
      domains: [
        {
          name,
          tld,
          priceMad: 0,
          isPrimary: makePrimary || resetPrimary.length === 0,
          connectionType: 'connected',
          dnsVerified: true,
        },
        ...resetPrimary,
      ],
    };
  });

  updateDatabase((curr) => ({
    ...curr,
    activityLogs: [
      {
        id: generateId('act'),
        userId,
        summary: `Domaine existant connecté (DNS vérifié) : ${clean}`,
        createdAt: nowIso(),
      },
      ...curr.activityLogs,
    ],
  }));

  return { ok: true, data: { domain: clean } };
}

export function connectWooCommerceStore(
  userId: string,
  input: {
    mode: 'aylal_managed' | 'external_woo';
    storeUrl: string;
    consumerKey?: string;
  }
): ServiceResult<BrandProjectState> {
  const cleanUrl = input.storeUrl.trim();
  if (!cleanUrl || !/^https?:\/\//i.test(cleanUrl)) {
    return { ok: false, error: 'Indiquez l’URL complète de la boutique (ex. https://www.maboutique.ma).' };
  }
  if (input.mode === 'external_woo' && (!input.consumerKey || input.consumerKey.trim().length < 6)) {
    return { ok: false, error: 'Entrez votre clé API REST WooCommerce (ck_...).' };
  }

  const masked =
    input.mode === 'aylal_managed'
      ? 'ck_aylal_auto_sync'
      : `${input.consumerKey!.trim().slice(0, 6)}••••${input.consumerKey!.trim().slice(-4)}`;
  const ts = nowIso();

  const updated = updateBrandProject(userId, (curr) => ({
    ...curr,
    wooConnection: {
      mode: input.mode,
      storeUrl: cleanUrl.replace(/\/$/, ''),
      consumerKeyMasked: masked,
      connected: true,
      connectedAt: ts,
      lastOrderSyncAt: ts,
    },
  }));

  updateDatabase((curr) => ({
    ...curr,
    activityLogs: [
      {
        id: generateId('act'),
        userId,
        summary: `WooCommerce connecté (${input.mode === 'external_woo' ? 'Boutique existante' : 'Hébergement AYLAL'}) : ${cleanUrl}`,
        createdAt: ts,
      },
      ...curr.activityLogs,
    ],
  }));

  return { ok: true, data: updated };
}

export function syncWooStoreOrders(userId: string): void {
  const bp = getBrandProject(userId);
  const existing = bp.storeOrders || [];
  const sampleProduct = (bp.syncedProducts || []).find((p) => p.publishedToStore) || bp.syncedProducts?.[0];
  const cities = ['Casablanca', 'Rabat', 'Marrakech', 'Tanger', 'Agadir'];
  const names = ['Yasmine Kabbaj', 'Othmane Idrissi', 'Sara Chraibi', 'Mehdi Alaoui'];

  const newOrder = {
    id: generateId('woo'),
    orderRef: `#WC-${Math.floor(1050 + Math.random() * 890)}`,
    customerName: names[existing.length % names.length],
    city: cities[existing.length % cities.length],
    itemsSummary: sampleProduct
      ? `1 × ${sampleProduct.productName} (${sampleProduct.colorName})`
      : '1 × Article Boutique',
    totalMad: sampleProduct?.retailPriceMad || 290,
    paymentMethod: (existing.length % 2 === 0 ? 'CMI' : 'COD') as 'CMI' | 'COD',
    status: 'pending' as const,
    createdAt: nowIso(),
  };

  const ts = nowIso();
  updateBrandProject(userId, (curr) => ({
    ...curr,
    storeOrders: [newOrder, ...(curr.storeOrders || [])],
    wooConnection: curr.wooConnection
      ? { ...curr.wooConnection, lastOrderSyncAt: ts }
      : {
          mode: 'aylal_managed',
          storeUrl: curr.launch?.url || 'https://studio.aylal.com',
          consumerKeyMasked: 'ck_aylal_auto_sync',
          connected: true,
          lastOrderSyncAt: ts,
        },
  }));
}

export function updateWooStoreOrderStatus(
  userId: string,
  orderId: string,
  status: 'pending' | 'processing' | 'shipped' | 'delivered'
): void {
  updateBrandProject(userId, (curr) => ({
    ...curr,
    storeOrders: (curr.storeOrders || []).map((o) => (o.id === orderId ? { ...o, status } : o)),
  }));
}

export function updateSyncedStoreProduct(
  userId: string,
  syncedId: string,
  patch: Partial<Pick<SyncedStoreProduct, 'retailPriceMad' | 'publishedToStore' | 'customImageSrc'>>
): void {
  updateBrandProject(userId, (curr) => ({
    ...curr,
    syncedProducts: (curr.syncedProducts || []).map((sp) =>
      sp.id === syncedId ? { ...sp, ...patch } : sp
    ),
  }));
}

export function getBrandProject(userId: string): BrandProjectState {
  const db = getDatabase();
  const found = db.brandProjects.find((bp) => bp.userId === userId);
  if (found) return found;

  const user = db.users.find((u) => u.id === userId);
  return createDefaultBrandProject(userId, user?.companyName || 'Atelier Nour');
}

export function updateBrandProject(
  userId: string,
  updater: (curr: BrandProjectState) => BrandProjectState
): BrandProjectState {
  const existing = getBrandProject(userId);
  const next = {
    ...updater(existing),
    updatedAt: nowIso(),
  };

  updateDatabase((db) => ({
    ...db,
    brandProjects: db.brandProjects.some((b) => b.userId === userId)
      ? db.brandProjects.map((b) => (b.userId === userId ? next : b))
      : [...db.brandProjects, next],
  }));

  return next;
}

export function spendAiProposalOrVariant(userId: string): ServiceResult<{ costMad: number }> {
  const db = getDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return { ok: false, error: 'Utilisateur introuvable.' };

  if (user.freeAiRemaining > 0) {
    updateDatabase((curr) => ({
      ...curr,
      users: curr.users.map((u) =>
        u.id === userId
          ? { ...u, freeAiRemaining: Math.max(0, u.freeAiRemaining - 1), updatedAt: nowIso() }
          : u
      ),
    }));
    return { ok: true, data: { costMad: 0 } };
  }

  const costMad = 5;
  if (user.walletMad < costMad) {
    return {
      ok: false,
      error: 'Portefeuille insuffisant : rechargez pour continuer (5 MAD requis).',
    };
  }

  updateDatabase((curr) => ({
    ...curr,
    users: curr.users.map((u) =>
      u.id === userId ? { ...u, walletMad: u.walletMad - costMad, updatedAt: nowIso() } : u
    ),
  }));
  return { ok: true, data: { costMad } };
}

export function saveSimulationSnapshot(
  userId: string,
  sim: Omit<SavedSimulation, 'id' | 'createdAt'>
): SavedSimulation {
  const entry: SavedSimulation = {
    ...sim,
    id: generateId('sim'),
    createdAt: nowIso(),
  };

  updateBrandProject(userId, (bp) => ({
    ...bp,
    sim: {
      ...bp.sim,
      saved: [entry, ...bp.sim.saved],
    },
  }));

  updateDatabase((curr) => ({
    ...curr,
    activityLogs: [
      {
        id: generateId('act'),
        userId,
        summary: `Simulation enregistrée : ${sim.productName}`,
        createdAt: nowIso(),
      },
      ...curr.activityLogs,
    ],
  }));

  return entry;
}

export function calculatePaymentSetupMad(bp: BrandProjectState): {
  label: string;
  priceMad: number;
  isBundle: boolean;
} {
  const mr = bp.moroccoReadiness;
  const cmi = Boolean(mr?.cmiEnabled);
  const stripe = Boolean(mr?.stripeEnabled);
  const bundle = Boolean(mr?.paymentBundleSelected) || (cmi && stripe);

  if (bundle) {
    return {
      label: 'Pack Paiement Complet (COD inclus + CMI + Stripe)',
      priceMad: PAYMENT_GATEWAY_PRICING.bundleMad,
      isBundle: true,
    };
  }
  if (cmi) {
    return {
      label: 'Passerelle carte bancaire CMI Maroc (COD inclus)',
      priceMad: PAYMENT_GATEWAY_PRICING.cmiMad,
      isBundle: false,
    };
  }
  if (stripe) {
    return {
      label: 'Passerelle internationale Stripe (COD inclus)',
      priceMad: PAYMENT_GATEWAY_PRICING.stripeMad,
      isBundle: false,
    };
  }
  return {
    label: 'Paiement à la livraison (COD) — Inclus par défaut',
    priceMad: 0,
    isBundle: false,
  };
}

export function calculateLaunchTotalMad(bp: BrandProjectState): {
  lines: Array<{ label: string; priceMad: number }>;
  totalMad: number;
} {
  const lines: Array<{ label: string; priceMad: number }> = [];
  bp.domains.forEach((d) => {
    lines.push({
      label: `Domaine ${d.name}${d.tld}${d.isPrimary ? ' (principal, 1 an)' : ' (1 an)'}`,
      priceMad: d.priceMad,
    });
  });

  const plan = HOSTING_PLANS.find((p) => p.id === bp.hostingPlanId);
  if (plan) {
    lines.push({ label: `Hébergement ${plan.name} (1er mois)`, priceMad: plan.priceMad });
  }

  const theme = STUDIO_THEMES.find((t) => t.id === bp.themeId);
  if (theme) {
    lines.push({ label: `Thème ${theme.name}`, priceMad: theme.priceMad });
  }

  const paymentSetup = calculatePaymentSetupMad(bp);
  lines.push({ label: paymentSetup.label, priceMad: paymentSetup.priceMad });

  return {
    lines,
    totalMad: lines.reduce((sum, l) => sum + l.priceMad, 0),
  };
}

export function executeStoreLaunch(userId: string): ServiceResult<{ url: string; totalPaidMad: number }> {
  const db = getDatabase();
  const user = db.users.find((u) => u.id === userId);
  const bp = getBrandProject(userId);
  if (!user) return { ok: false, error: 'Utilisateur introuvable.' };

  if (!bp.domains.length || bp.selectedLogoIndex < 0 || !bp.themeId || !bp.hostingPlanId) {
    return {
      ok: false,
      error: 'Complétez domaine, logo, thème et hébergement avant de lancer.',
    };
  }

  const { totalMad } = calculateLaunchTotalMad(bp);
  if (user.walletMad < totalMad) {
    return {
      ok: false,
      error: `Portefeuille insuffisant (${totalMad - user.walletMad} MAD manquants).`,
    };
  }

  const primary = bp.domains.find((d) => d.isPrimary) || bp.domains[0];
  const url = `https://www.${primary.name}${primary.tld}`;
  const ts = nowIso();

  updateDatabase((curr) => ({
    ...curr,
    users: curr.users.map((u) =>
      u.id === userId
        ? {
            ...u,
            walletMad: u.walletMad - totalMad,
            subscriptionPlan: bp.hostingPlanId as typeof u.subscriptionPlan,
            subscriptionStatus: 'active',
            updatedAt: ts,
          }
        : u
    ),
    brandProjects: curr.brandProjects.map((b) =>
      b.userId === userId
        ? {
            ...b,
            launch: { finished: true, url, totalPaidMad: totalMad, launchedAt: ts },
            updatedAt: ts,
          }
        : b
    ),
    notifications: [
      {
        id: generateId('ntf'),
        userId,
        title: `Boutique ${bp.brandName} en ligne (démo)`,
        message: `Votre boutique est accessible sur ${url}.`,
        route: '/store',
        isRead: false,
        createdAt: ts,
      },
      ...curr.notifications,
    ],
    activityLogs: [
      {
        id: generateId('act'),
        userId,
        summary: `Boutique lancée (${url}) · ${totalMad} MAD débités`,
        createdAt: ts,
      },
      ...curr.activityLogs,
    ],
  }));

  return { ok: true, data: { url, totalPaidMad: totalMad } };
}

export function requestAccountantConsultation(
  userId: string,
  input: {
    service: 'ompic_only' | 'sarl_ompic' | 'auto_entrepreneur_ompic' | 'full_pack';
    city: string;
    phone: string;
    notes?: string;
  }
): ServiceResult<{ ref: string }> {
  const phone = input.phone.trim();
  const city = input.city.trim();
  if (phone.length < 8) {
    return { ok: false, error: 'Entrez un numéro WhatsApp / téléphone valide pour le cabinet partenaire.' };
  }
  if (city.length < 2) {
    return { ok: false, error: 'Indiquez votre ville au Maroc.' };
  }

  const ref = `CPT-${Math.floor(2100 + Math.random() * 7800)}`;
  const ts = nowIso();
  const bp = getBrandProject(userId);

  updateBrandProject(userId, (curr) => ({
    ...curr,
    ompic: {
      ...curr.ompic,
      consultationRequested: true,
      consultationRef: ref,
      consultationService: input.service,
      consultationCity: city,
      consultationPhone: phone,
      consultationNotes: input.notes?.trim() || '',
      consultationRequestedAt: ts,
      consultationStatus: 'pending',
    },
  }));

  updateDatabase((curr) => ({
    ...curr,
    notifications: [
      {
        id: generateId('ntf'),
        userId,
        title: `Consultation OMPIC & Comptable · ${ref}`,
        message: `Votre demande pour « ${bp.brandName} » a été transmise à notre cabinet comptable partenaire (${city}).`,
        route: '/brand?step=7',
        isRead: false,
        createdAt: ts,
      },
      ...curr.notifications,
    ],
    activityLogs: [
      {
        id: generateId('act'),
        userId,
        summary: `Demande consultation OMPIC & Comptable (${ref}) · ${input.service} · ${city}`,
        createdAt: ts,
      },
      ...curr.activityLogs,
    ],
  }));

  return { ok: true, data: { ref } };
}

export function requestCustomGatewayQuote(
  userId: string,
  input: {
    gatewayName: string;
    currencies: string;
    phone: string;
    notes?: string;
  }
): ServiceResult<{ ref: string }> {
  const gatewayName = input.gatewayName.trim();
  const phone = input.phone.trim();
  if (gatewayName.length < 2) {
    return { ok: false, error: 'Indiquez le nom de la passerelle souhaitée (ex. Payzone, PayPal, Tabby…).' };
  }
  if (phone.length < 8) {
    return { ok: false, error: 'Indiquez un numéro WhatsApp / téléphone valide pour l’équipe AYLAL.' };
  }

  const ref = `GW-${Math.floor(1100 + Math.random() * 8800)}`;
  const ts = nowIso();
  const bp = getBrandProject(userId);

  updateBrandProject(userId, (curr) => ({
    ...curr,
    moroccoReadiness: {
      codEnabled: curr.moroccoReadiness?.codEnabled ?? true,
      cmiEnabled: curr.moroccoReadiness?.cmiEnabled ?? false,
      stripeEnabled: curr.moroccoReadiness?.stripeEnabled ?? false,
      paymentBundleSelected: curr.moroccoReadiness?.paymentBundleSelected ?? false,
      whatsappConfirmEnabled: curr.moroccoReadiness?.whatsappConfirmEnabled ?? true,
      customGateway: {
        requested: true,
        gatewayName,
        currencies: input.currencies.trim() || 'MAD / EUR',
        phone,
        notes: input.notes?.trim() || '',
        quoteRef: ref,
        status: 'pending',
        requestedAt: ts,
      },
    },
  }));

  updateDatabase((curr) => ({
    ...curr,
    notifications: [
      {
        id: generateId('ntf'),
        userId,
        title: `Devis passerelle sur mesure · ${ref}`,
        message: `Demande d’intégration « ${gatewayName} » reçue pour ${bp.brandName}. Notre équipe technique vous contactera sur ${phone}.`,
        route: '/brand?step=5',
        isRead: false,
        createdAt: ts,
      },
      ...curr.notifications,
    ],
    activityLogs: [
      {
        id: generateId('act'),
        userId,
        summary: `Demande devis passerelle sur mesure (${ref}) : ${gatewayName}`,
        createdAt: ts,
      },
      ...curr.activityLogs,
    ],
  }));

  return { ok: true, data: { ref } };
}
