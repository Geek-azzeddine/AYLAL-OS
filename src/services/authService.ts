import { HOSTING_PLANS, TOKEN_PACKS, createDefaultBrandProject } from '../data/mockData';
import { ClientTier, ServiceResult, SubscriptionPlanId, User } from '../types';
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
  phone?: string;
  city?: string;
  country?: string;
  subscriptionPlan?: Exclude<SubscriptionPlanId, 'none'>;
  billingCycle?: 'monthly' | 'annual';
}): ServiceResult<User> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const companyName = input.companyName.trim();
  const phone = input.phone?.trim() || '';
  const city = input.city?.trim() || '';

  if (name.length < 2) return { ok: false, error: 'Le nom complet est requis.' };
  if (!isValidEmail(email)) return { ok: false, error: 'Adresse e-mail invalide.' };
  if (companyName.length < 2) return { ok: false, error: 'Le nom de la marque ou société est requis.' };

  const db = getDatabase();
  if (db.users.some((u) => u.email.toLowerCase() === email)) {
    return { ok: false, error: 'Un compte existe déjà avec cette adresse e-mail.' };
  }

  const chosenPlan = input.subscriptionPlan;
  const billingCycle = input.billingCycle || 'monthly';
  const planObj = chosenPlan ? HOSTING_PLANS.find((p) => p.id === chosenPlan) : null;

  const ts = nowIso();
  const newUser: User = {
    id: generateId('usr'),
    name,
    email,
    role: 'customer',
    companyName,
    phone: phone || undefined,
    city: city || undefined,
    country: input.country?.trim() || 'Maroc',
    avatarInitials: getInitials(name),
    clientTier: 'studio_client',
    subscriptionPlan: chosenPlan || 'none',
    subscriptionStatus: chosenPlan ? 'active' : 'inactive',
    billingCycle,
    walletMad: 0,
    tokens: 10,
    freeAiRemaining: 3,
    dailyPhotoQuotaUsed: 0,
    pendingTransfers: [],
    crmStage: chosenPlan ? 'onboarding' : 'lead',
    crmNotes: chosenPlan
      ? `Inscrit en formule ${planObj?.name || chosenPlan} (${billingCycle}).`
      : 'Nouveau compte sans abonnement actif.',
    createdAt: ts,
    updatedAt: ts,
  };

  const defaultBrand = {
    ...createDefaultBrandProject(newUser.id, companyName),
    selectedProductIds: [],
    hostingPlanId: chosenPlan || 'boutique',
  };

  updateDatabase((curr) => ({
    ...curr,
    users: [...curr.users, newUser],
    brandProjects: [...curr.brandProjects, defaultBrand],
    notifications: chosenPlan
      ? [
          {
            id: generateId('ntf'),
            userId: newUser.id,
            title: `Bienvenue sur AYLAL Studio · Formule ${planObj?.name || chosenPlan}`,
            message: 'Votre abonnement est actif. Démarrez votre parcours de marque en 7 étapes.',
            route: '/brand',
            isRead: false,
            createdAt: ts,
          },
          ...curr.notifications,
        ]
      : curr.notifications,
    activityLogs: [
      {
        id: generateId('act'),
        userId: newUser.id,
        summary: `Inscription Studio (${companyName})${chosenPlan ? ` · Abonnement ${planObj?.name || chosenPlan}` : ''}`,
        createdAt: ts,
      },
      ...curr.activityLogs,
    ],
  }));

  setSessionUserId(newUser.id);
  return { ok: true, data: newUser };
}

export function connectWithAylalAccount(input: {
  userId?: string;
  aylalEmail: string;
  customerName?: string;
  companyName?: string;
  phone?: string;
  city?: string;
  verifiedOnWoo?: boolean;
}): ServiceResult<{ user: User; importedDeliveredCount: number }> {
  const email = input.aylalEmail.trim().toLowerCase();
  if (!isValidEmail(email)) {
    return { ok: false, error: 'Entrez l’adresse e-mail de votre compte aylal.com.' };
  }
  if (!input.verifiedOnWoo) {
    return {
      ok: false,
      error: 'Seuls les clients déjà inscrits sur aylal.com peuvent utiliser cette connexion.',
    };
  }

  const db = getDatabase();
  const ts = nowIso();

  // Case 1: Logged-in Studio user linking their verified aylal.com account
  if (input.userId) {
    const existing = db.users.find((u) => u.id === input.userId);
    if (!existing) return { ok: false, error: 'Utilisateur introuvable.' };

    const existingOrders = db.orders.filter((o) => o.userId === existing.id);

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
      notifications: [
        {
          id: generateId('ntf'),
          userId: existing.id,
          title: 'Compte aylal.com vérifié & connecté',
          message: `Votre compte ${email} est lié. Vos commandes livrées sur aylal.com peuvent être synchronisées en boutique.`,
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
          summary: `Compte aylal.com vérifié et connecté (${email}) · Statut Client AYLAL activé`,
          createdAt: ts,
        },
        ...curr.activityLogs,
      ],
    }));

    return {
      ok: true,
      data: {
        user: updatedUser,
        importedDeliveredCount: existingOrders.length,
      },
    };
  }

  // Case 2: Returning user signing in via verified "Connecter avec aylal.com"
  const matched = db.users.find((u) => u.email.toLowerCase() === email);
  if (matched) {
    const updatedMatched: User = {
      ...matched,
      clientTier: 'aylal_client',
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
    input.customerName?.trim() ||
    email
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase()) ||
    'Ma Marque AYLAL';
  const displayName = input.customerName?.trim() || brandGuess;

  const newUser: User = {
    id: generateId('usr'),
    name: displayName,
    email,
    role: 'customer',
    companyName: brandGuess,
    phone: input.phone?.trim() || undefined,
    city: input.city?.trim() || undefined,
    country: 'Maroc',
    avatarInitials: getInitials(displayName),
    clientTier: 'aylal_client',
    subscriptionPlan: 'boutique',
    subscriptionStatus: 'active',
    billingCycle: 'monthly',
    walletMad: 0,
    tokens: 50,
    freeAiRemaining: 3,
    dailyPhotoQuotaUsed: 0,
    pendingTransfers: [],
    crmStage: 'vip_aylal',
    crmNotes: `Client vérifié aylal.com (${email}).`,
    aylalAccountConnected: true,
    aylalAccountEmail: email,
    createdAt: ts,
    updatedAt: ts,
  };

  const defaultBrand = {
    ...createDefaultBrandProject(newUser.id, brandGuess),
    selectedProductIds: [],
  };

  updateDatabase((curr) => ({
    ...curr,
    users: [...curr.users, newUser],
    brandProjects: [...curr.brandProjects, defaultBrand],
    activityLogs: [
      {
        id: generateId('act'),
        userId: newUser.id,
        summary: `Connexion client vérifié aylal.com (${email})`,
        createdAt: ts,
      },
      ...curr.activityLogs,
    ],
  }));

  setSessionUserId(newUser.id);
  return { ok: true, data: { user: newUser, importedDeliveredCount: 0 } };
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
