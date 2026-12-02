import { HOSTING_PLANS, TOKEN_PACKS, createDefaultBrandProject } from '../data/mockData';
import { AylalOrder, ClientTier, ServiceResult, SubscriptionPlanId, User } from '../types';
import { generateId, getInitials, isValidEmail, nowIso } from '../utils/helpers';
import { getDatabase, getSessionUserId, setSessionUserId, updateDatabase } from './storageService';

export function getCurrentUser(): User | null {
  const userId = getSessionUserId();
  if (!userId) return null;
  return getDatabase().users.find((u) => u.id === userId) ?? null;
}

export function getDemoAccounts(): User[] {
  return getDatabase().users.filter((u) =>
    ['salma@salma-wear.ma', 'customer@aylal.com', 'starter@aylal.com', 'admin@aylal.com'].includes(
      u.email
    )
  );
}

export function loginWithEmail(email: string): ServiceResult<User> {
  const normalized = email.trim().toLowerCase();
  if (!isValidEmail(normalized)) {
    return { ok: false, error: 'Veuillez saisir une adresse e-mail valide.' };
  }
  const user = getDatabase().users.find((u) => u.email.toLowerCase() === normalized);
  if (!user) {
    return {
      ok: false,
      error: 'Aucun compte prototype trouvé. Utilisez un compte de démonstration ou créez un compte.',
    };
  }
  setSessionUserId(user.id);
  return { ok: true, data: user };
}

export function registerAccount(input: {
  name: string;
  email: string;
  companyName: string;
  country?: string;
}): ServiceResult<User> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const companyName = input.companyName.trim();

  if (name.length < 2) return { ok: false, error: 'Le nom complet est requis.' };
  if (!isValidEmail(email)) return { ok: false, error: 'Adresse e-mail invalide.' };
  if (companyName.length < 2) return { ok: false, error: 'Le nom de la marque ou société est requis.' };

  const db = getDatabase();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    return { ok: false, error: 'Un compte existe déjà avec cette adresse e-mail.' };
  }

  const ts = nowIso();
  const newUser: User = {
    id: generateId('usr'),
    name,
    email,
    role: 'customer',
    companyName,
    country: input.country?.trim() || 'Maroc',
    avatarInitials: getInitials(name),
    clientTier: 'studio_client',
    subscriptionPlan: 'none',
    subscriptionStatus: 'inactive',
    walletMad: 0,
    tokens: 10,
    freeAiRemaining: 3,
    dailyPhotoQuotaUsed: 0,
    pendingTransfers: [],
    createdAt: ts,
    updatedAt: ts,
  };

  const defaultBrand = {
    ...createDefaultBrandProject(newUser.id, companyName),
    selectedProductIds: [],
  };

  updateDatabase((curr) => ({
    ...curr,
    users: [...curr.users, newUser],
    brandProjects: [...curr.brandProjects, defaultBrand],
  }));

  setSessionUserId(newUser.id);
  return { ok: true, data: newUser };
}

export function connectWithAylalAccount(input: {
  userId?: string;
  aylalEmail: string;
  companyName?: string;
}): ServiceResult<{ user: User; importedDeliveredCount: number }> {
  const email = input.aylalEmail.trim().toLowerCase();
  if (!isValidEmail(email)) {
    return { ok: false, error: 'Entrez l’adresse e-mail de votre compte aylal.com.' };
  }

  const db = getDatabase();
  const ts = nowIso();

  // Case 1: Logged-in Studio user connecting their aylal.com account
  if (input.userId) {
    const existing = db.users.find((u) => u.id === input.userId);
    if (!existing) return { ok: false, error: 'Utilisateur introuvable.' };

    const existingOrders = db.orders.filter((o) => o.userId === existing.id);
    const shouldCreateDeliveredSample = existingOrders.length === 0;
    const deliveredOrder: AylalOrder | null = shouldCreateDeliveredSample
      ? {
          id: generateId('ord'),
          orderNumber: `#AYL-${Math.floor(29100 + Math.random() * 800)}`,
          userId: existing.id,
          requestType: 'customised' as const,
          status: 'shipped' as const,
          items: [
            {
              id: generateId('oli'),
              productId: 6,
              productName: 'Hoodie molleton',
              colorName: 'Noir',
              pantoneRef: 'Pantone Black 6 C',
              sizes: { S: 25, M: 40, L: 35, XL: 20 },
              totalQty: 120,
              notes: `Commande livrée synchronisée depuis le compte aylal.com (${email}).`,
            },
            {
              id: generateId('oli'),
              productId: 1,
              productName: 'T-shirt maille fine',
              colorName: 'Blanc',
              pantoneRef: 'Pantone 11-0601 TCX',
              sizes: { S: 40, M: 60, L: 50 },
              totalQty: 150,
              notes: `Livré et prêt pour publication WooCommerce (${email}).`,
            },
          ],
          notes: 'Commande terminée & livrée importée via Connexion aylal.com.',
          exWorksTotalMad: 32400,
          productionPercent: 100,
          sampleValidated: true,
          deposit50Paid: true,
          balance50Paid: true,
          clientResponse: 'validated' as const,
          adminNotes: 'Livraison confirmée sur aylal.com — articles synchronisables vers votre boutique.',
          createdAt: ts,
          updatedAt: ts,
        }
      : null;

    const updatedUser: User = {
      ...existing,
      clientTier: 'aylal_client',
      aylalAccountConnected: true,
      aylalAccountEmail: email,
      crmStage: 'vip_aylal',
      updatedAt: ts,
    };

    updateDatabase((curr) => ({
      ...curr,
      users: curr.users.map((u) => (u.id === existing.id ? updatedUser : u)),
      orders: deliveredOrder ? [deliveredOrder, ...curr.orders] : curr.orders,
      notifications: [
        {
          id: generateId('ntf'),
          userId: existing.id,
          title: 'Compte aylal.com connecté',
          message: `Votre compte ${email} est lié. Vos commandes livrées sont prêtes à être synchronisées en boutique.`,
          route: '/store',
          isRead: false,
          createdAt: ts,
        },
        ...curr.notifications,
      ],
      activityLogs: [
        {
          id: generateId('act'),
          userId: existing.id,
          summary: `Compte aylal.com connecté (${email}) · Statut Client AYLAL activé`,
          createdAt: ts,
        },
        ...curr.activityLogs,
      ],
    }));

    return {
      ok: true,
      data: {
        user: updatedUser,
        importedDeliveredCount: deliveredOrder ? deliveredOrder.items.length : existingOrders.length,
      },
    };
  }

  // Case 2: New or returning user signing in via "Continuer avec aylal.com"
  const matched = db.users.find((u) => u.email.toLowerCase() === email);
  if (matched) {
    const updatedMatched: User = {
      ...matched,
      aylalAccountConnected: true,
      aylalAccountEmail: email,
      updatedAt: ts,
    };
    updateDatabase((curr) => ({
      ...curr,
      users: curr.users.map((u) => (u.id === matched.id ? updatedMatched : u)),
    }));
    setSessionUserId(matched.id);
    return {
      ok: true,
      data: {
        user: updatedMatched,
        importedDeliveredCount: db.orders.filter((o) => o.userId === matched.id).length,
      },
    };
  }

  const brandGuess =
    input.companyName?.trim() ||
    email
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase()) ||
    'Ma Marque AYLAL';

  const newUser: User = {
    id: generateId('usr'),
    name: brandGuess,
    email,
    role: 'customer',
    companyName: brandGuess,
    country: 'Maroc',
    avatarInitials: getInitials(brandGuess),
    clientTier: 'aylal_client',
    subscriptionPlan: 'boutique',
    subscriptionStatus: 'active',
    walletMad: 1500,
    tokens: 50,
    freeAiRemaining: 3,
    dailyPhotoQuotaUsed: 0,
    pendingTransfers: [],
    crmStage: 'vip_aylal',
    crmNotes: `Inscrit via SSO aylal.com (${email}).`,
    aylalAccountConnected: true,
    aylalAccountEmail: email,
    createdAt: ts,
    updatedAt: ts,
  };

  const defaultBrand = {
    ...createDefaultBrandProject(newUser.id, brandGuess),
    selectedProductIds: [],
  };

  const deliveredOrder: AylalOrder = {
    id: generateId('ord'),
    orderNumber: `#AYL-${Math.floor(29100 + Math.random() * 800)}`,
    userId: newUser.id,
    requestType: 'customised' as const,
    status: 'shipped' as const,
    items: [
      {
        id: generateId('oli'),
        productId: 6,
        productName: 'Hoodie molleton',
        colorName: 'Noir',
        pantoneRef: 'Pantone Black 6 C',
        sizes: { S: 25, M: 40, L: 35, XL: 20 },
        totalQty: 120,
        notes: `Commande livrée aylal.com (${email}).`,
      },
    ],
    notes: 'Commande terminée & livrée depuis aylal.com.',
    exWorksTotalMad: 19800,
    productionPercent: 100,
    sampleValidated: true,
    deposit50Paid: true,
    balance50Paid: true,
    clientResponse: 'validated' as const,
    adminNotes: 'Livré — prêt pour synchronisation WooCommerce.',
    createdAt: ts,
    updatedAt: ts,
  };

  updateDatabase((curr) => ({
    ...curr,
    users: [...curr.users, newUser],
    brandProjects: [...curr.brandProjects, defaultBrand],
    orders: [deliveredOrder, ...curr.orders],
    activityLogs: [
      {
        id: generateId('act'),
        userId: newUser.id,
        summary: `Connexion SSO aylal.com (${email}) · 1 commande livrée importée`,
        createdAt: ts,
      },
      ...curr.activityLogs,
    ],
  }));

  setSessionUserId(newUser.id);
  return { ok: true, data: { user: newUser, importedDeliveredCount: 1 } };
}

export function logoutAccount(): void {
  setSessionUserId(null);
}

export function updateUserProfile(
  userId: string,
  patch: Partial<Pick<User, 'name' | 'companyName' | 'phone' | 'country'>>
): ServiceResult<User> {
  const db = getDatabase();
  const existing = db.users.find((u) => u.id === userId);
  if (!existing) return { ok: false, error: 'Compte introuvable.' };

  const name = patch.name !== undefined ? patch.name.trim() : existing.name;
  const companyName = patch.companyName !== undefined ? patch.companyName.trim() : existing.companyName;
  if (name.length < 2 || companyName.length < 2) {
    return { ok: false, error: 'Nom et marque doivent contenir au moins 2 caractères.' };
  }

  const updated: User = {
    ...existing,
    ...patch,
    name,
    companyName,
    avatarInitials: getInitials(name),
    updatedAt: nowIso(),
  };

  updateDatabase((curr) => ({
    ...curr,
    users: curr.users.map((u) => (u.id === userId ? updated : u)),
  }));

  return { ok: true, data: updated };
}

export function activateSubscription(
  userId: string,
  planId: Exclude<SubscriptionPlanId, 'none'>
): ServiceResult<User> {
  const db = getDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return { ok: false, error: 'Utilisateur introuvable.' };
  const plan = HOSTING_PLANS.find((p) => p.id === planId);

  const updated: User = {
    ...user,
    subscriptionPlan: planId,
    subscriptionStatus: 'active',
    updatedAt: nowIso(),
  };

  updateDatabase((curr) => ({
    ...curr,
    users: curr.users.map((u) => (u.id === userId ? updated : u)),
    notifications: [
      {
        id: generateId('ntf'),
        userId,
        title: `Abonnement ${plan?.name ?? planId} activé`,
        message: 'Votre espace AYLAL Studio est désormais déverrouillé.',
        route: '/dashboard',
        isRead: false,
        createdAt: nowIso(),
      },
      ...curr.notifications,
    ],
  }));

  return { ok: true, data: updated };
}

export function deactivateSubscription(userId: string): ServiceResult<User> {
  const db = getDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return { ok: false, error: 'Utilisateur introuvable.' };

  const updated: User = { ...user, subscriptionStatus: 'inactive', updatedAt: nowIso() };
  updateDatabase((curr) => ({
    ...curr,
    users: curr.users.map((u) => (u.id === userId ? updated : u)),
  }));
  return { ok: true, data: updated };
}

export function setClientTier(userId: string, clientTier: ClientTier): void {
  updateDatabase((curr) => ({
    ...curr,
    users: curr.users.map((u) =>
      u.id === userId ? { ...u, clientTier, updatedAt: nowIso() } : u
    ),
    notifications: [
      {
        id: generateId('ntf'),
        userId,
        title: clientTier === 'aylal_client' ? 'Statut Client AYLAL activé' : 'Statut Client Studio',
        message:
          clientTier === 'aylal_client'
            ? 'Accès débloqué : Ads Manager, SEO avancé, outils image illimités et tarifs préférentiels.'
            : 'Votre compte est en formule Client Studio standard.',
        route: '/billing',
        isRead: false,
        createdAt: nowIso(),
      },
      ...curr.notifications,
    ],
  }));
}

export function topUpWalletInstant(userId: string, amountMad: number, method: string): void {
  updateDatabase((curr) => ({
    ...curr,
    users: curr.users.map((u) =>
      u.id === userId ? { ...u, walletMad: u.walletMad + amountMad, updatedAt: nowIso() } : u
    ),
    activityLogs: [
      {
        id: generateId('act'),
        userId,
        summary: `Portefeuille rechargé de ${amountMad} MAD (${method})`,
        createdAt: nowIso(),
      },
      ...curr.activityLogs,
    ],
  }));
}

export function createPendingBankTransfer(userId: string, amountMad: number): string {
  const ref = `AYL-${Math.floor(10000 + Math.random() * 90000)}`;
  updateDatabase((curr) => ({
    ...curr,
    users: curr.users.map((u) =>
      u.id === userId
        ? {
            ...u,
            pendingTransfers: [
              ...u.pendingTransfers,
              { id: generateId('trf'), ref, amountMad, createdAt: nowIso() },
            ],
            updatedAt: nowIso(),
          }
        : u
    ),
  }));
  return ref;
}

export function confirmPendingBankTransfer(userId: string, transferId: string): number {
  let credited = 0;
  updateDatabase((curr) => ({
    ...curr,
    users: curr.users.map((u) => {
      if (u.id !== userId) return u;
      const target = u.pendingTransfers.find((t) => t.id === transferId);
      if (!target) return u;
      credited = target.amountMad;
      return {
        ...u,
        walletMad: u.walletMad + target.amountMad,
        pendingTransfers: u.pendingTransfers.filter((t) => t.id !== transferId),
        updatedAt: nowIso(),
      };
    }),
  }));
  return credited;
}

export function purchaseTokenPack(userId: string, packId: string): ServiceResult<{ tokens: number }> {
  const pack = TOKEN_PACKS.find((p) => p.id === packId);
  if (!pack) return { ok: false, error: 'Pack introuvable.' };

  const db = getDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return { ok: false, error: 'Utilisateur introuvable.' };

  const price = user.clientTier === 'aylal_client' ? Math.round(pack.priceMad * 0.85) : pack.priceMad;
  if (user.walletMad < price) {
    return {
      ok: false,
      error: `Portefeuille insuffisant (${price} MAD requis, ${user.walletMad} MAD disponible). Rechargez votre portefeuille.`,
    };
  }

  updateDatabase((curr) => ({
    ...curr,
    users: curr.users.map((u) =>
      u.id === userId
        ? {
            ...u,
            walletMad: u.walletMad - price,
            tokens: u.tokens + pack.tokens,
            updatedAt: nowIso(),
          }
        : u
    ),
    activityLogs: [
      {
        id: generateId('act'),
        userId,
        summary: `Achat de ${pack.tokens} tokens (${price} MAD)`,
        createdAt: nowIso(),
      },
      ...curr.activityLogs,
    ],
  }));

  return { ok: true, data: { tokens: pack.tokens } };
}
