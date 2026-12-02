import {
  AylalOrder,
  AylalOrderStatus,
  CatalogProduct,
  OrderLineItem,
  ServiceResult,
} from '../types';
import { generateId, nowIso } from '../utils/helpers';
import { getDatabase, updateDatabase } from './storageService';

export function getCatalogProducts(includeInactive = false): CatalogProduct[] {
  const db = getDatabase();
  return db.products.filter((p) => includeInactive || p.isActive);
}

export function saveCatalogProduct(
  product: Omit<CatalogProduct, 'id'> & { id?: number }
): ServiceResult<CatalogProduct> {
  if (product.name.trim().length < 2) {
    return { ok: false, error: 'Le nom du produit est requis.' };
  }

  let saved!: CatalogProduct;
  updateDatabase((curr) => {
    if (product.id !== undefined) {
      saved = { ...product, id: product.id } as CatalogProduct;
      return {
        ...curr,
        products: curr.products.map((p) => (p.id === product.id ? saved : p)),
      };
    }
    const nextId = curr.products.reduce((m, p) => Math.max(m, p.id), 0) + 1;
    saved = { ...product, id: nextId } as CatalogProduct;
    return {
      ...curr,
      products: [saved, ...curr.products],
    };
  });

  return { ok: true, data: saved };
}

export function deleteCatalogProduct(productId: number): void {
  updateDatabase((curr) => ({
    ...curr,
    products: curr.products.filter((p) => p.id !== productId),
  }));
}

export function getOrdersByUser(userId: string): AylalOrder[] {
  return getDatabase()
    .orders.filter((o) => o.userId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getAllOrders(): AylalOrder[] {
  return [...getDatabase().orders].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function submitQuoteRequest(
  userId: string,
  input: {
    requestType: 'blank' | 'brand_creation' | 'customised';
    notes: string;
    items: Array<Omit<OrderLineItem, 'id' | 'totalQty'>>;
  }
): ServiceResult<AylalOrder> {
  if (!input.items.length) {
    return { ok: false, error: 'Ajoutez au moins un produit à votre demande de devis.' };
  }

  const items: OrderLineItem[] = input.items.map((item) => {
    const totalQty = Object.values(item.sizes).reduce((s, q) => s + Math.max(0, q), 0);
    return {
      ...item,
      id: generateId('oli'),
      totalQty,
    };
  });

  if (items.some((i) => i.totalQty < 1)) {
    return { ok: false, error: 'Indiquez au moins 1 pièce par ligne de produit.' };
  }

  const ts = nowIso();
  const orderNumber = `#${Math.floor(28820 + Math.random() * 900)}`;
  const order: AylalOrder = {
    id: generateId('ord'),
    orderNumber,
    userId,
    requestType: input.requestType,
    status: 'request',
    items,
    notes: input.notes.trim(),
    productionPercent: 0,
    sampleValidated: false,
    deposit50Paid: false,
    balance50Paid: false,
    createdAt: ts,
    updatedAt: ts,
  };

  updateDatabase((curr) => ({
    ...curr,
    orders: [order, ...curr.orders],
    notifications: [
      {
        id: generateId('ntf'),
        userId,
        title: `Demande de devis ${orderNumber} transmise`,
        message: 'Sanaa prépare votre récapitulatif pour validation par la direction.',
        route: '/orders',
        isRead: false,
        createdAt: ts,
      },
      ...curr.notifications,
    ],
    activityLogs: [
      {
        id: generateId('act'),
        userId,
        summary: `Demande de devis ${orderNumber} envoyée (sans prix public)`,
        createdAt: ts,
      },
      ...curr.activityLogs,
    ],
  }));

  return { ok: true, data: order };
}

export function clientRespondToOrder(
  orderId: string,
  response: 'validated' | 'edit_requested' | 'sample_requested' | 'whatsapp'
): void {
  const ts = nowIso();
  updateDatabase((curr) => {
    const target = curr.orders.find((o) => o.id === orderId);
    if (!target) return curr;
    const nextStatus: AylalOrderStatus =
      response === 'sample_requested'
        ? 'sample_paid'
        : response === 'validated' && target.status === 'recap_approved'
          ? 'offer_sent'
          : target.status;

    return {
      ...curr,
      orders: curr.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              clientResponse: response,
              status: nextStatus,
              updatedAt: ts,
            }
          : o
      ),
      activityLogs: [
        {
          id: generateId('act'),
          userId: target.userId,
          summary: `Réponse client sur ${target.orderNumber} : ${response}`,
          createdAt: ts,
        },
        ...curr.activityLogs,
      ],
    };
  });
}

export function adminUpdateOrder(
  orderId: string,
  patch: Partial<
    Pick<
      AylalOrder,
      | 'status'
      | 'exWorksTotalMad'
      | 'productionPercent'
      | 'sampleValidated'
      | 'deposit50Paid'
      | 'balance50Paid'
      | 'adminNotes'
    >
  >
): void {
  const ts = nowIso();
  updateDatabase((curr) => {
    const existing = curr.orders.find((o) => o.id === orderId);
    if (!existing) return curr;

    const bonusTokens =
      !existing.deposit50Paid && patch.deposit50Paid ? 50 : 0;

    return {
      ...curr,
      users: bonusTokens
        ? curr.users.map((u) =>
            u.id === existing.userId
              ? { ...u, tokens: u.tokens + bonusTokens, clientTier: 'aylal_client' }
              : u
          )
        : curr.users,
      orders: curr.orders.map((o) =>
        o.id === orderId ? { ...o, ...patch, updatedAt: ts } : o
      ),
      notifications: [
        {
          id: generateId('ntf'),
          userId: existing.userId,
          title: `Commande ${existing.orderNumber} mise à jour`,
          message:
            patch.adminNotes ||
            `Statut actualisé (${patch.status || existing.status})${
              bonusTokens ? ' · +50 tokens bonus Client AYLAL offerts !' : ''
            }`,
          route: '/orders',
          isRead: false,
          createdAt: ts,
        },
        ...curr.notifications,
      ],
    };
  });
}
