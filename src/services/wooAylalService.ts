import {
  AylalOrder,
  LiveAylalOrder,
  LiveAylalOrdersResponse,
  LiveAylalProductsResponse,
  ProductShape,
  SyncedStoreProduct,
  VerifyAylalCustomerResponse,
} from '../types';
import { generateId, nowIso } from '../utils/helpers';
import { getBrandProject, updateBrandProject } from './brandStudioService';
import { getDatabase, updateDatabase } from './storageService';

export async function verifyAylalCustomerOnWoo(email: string): Promise<VerifyAylalCustomerResponse> {
  try {
    const res = await fetch('/api/aylal/verify-customer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email: email.trim() }),
    });
    return (await res.json()) as VerifyAylalCustomerResponse;
  } catch {
    return {
      configured: false,
      registered: false,
      customer: null,
      ordersCount: 0,
      deliveredCount: 0,
      error: 'Serveur indisponible pour vérifier votre compte sur aylal.com.',
    };
  }
}

export function inferShapeFromProduct(name: string, categories: string[] = []): ProductShape {
  const haystack = `${name} ${categories.join(' ')}`.toLowerCase();
  if (haystack.includes('hoodie') || haystack.includes('capuche')) return 'hoodie';
  if (haystack.includes('polo')) return 'polo';
  if (haystack.includes('sweat') || haystack.includes('molleton')) return 'sweat';
  if (haystack.includes('jogging') || haystack.includes('pantalon') || haystack.includes('pant')) return 'pants';
  if (haystack.includes('short') || haystack.includes('mma')) return 'short';
  if (haystack.includes('veste') || haystack.includes('jacket') || haystack.includes('blouson')) return 'jacket';
  return 'tee';
}

export async function fetchLiveAylalProducts(params?: {
  page?: number;
  perPage?: number;
  search?: string;
}): Promise<LiveAylalProductsResponse> {
  try {
    const query = new URLSearchParams();
    if (params?.page) query.set('page', String(params.page));
    if (params?.perPage) query.set('per_page', String(params.perPage));
    if (params?.search?.trim()) query.set('search', params.search.trim());

    const res = await fetch(`/api/aylal/products?${query.toString()}`, {
      headers: { Accept: 'application/json' },
    });
    const data = (await res.json()) as LiveAylalProductsResponse;
    return data;
  } catch {
    return {
      configured: false,
      live: false,
      storeUrl: 'https://aylal.com',
      total: 0,
      totalPages: 0,
      products: [],
      error: 'Serveur backend indisponible pour contacter aylal.com.',
    };
  }
}

export async function fetchLiveAylalOrdersByEmail(email: string): Promise<LiveAylalOrdersResponse> {
  try {
    const res = await fetch(`/api/aylal/orders?email=${encodeURIComponent(email.trim())}`, {
      headers: { Accept: 'application/json' },
    });
    return (await res.json()) as LiveAylalOrdersResponse;
  } catch {
    return {
      configured: false,
      live: false,
      orders: [],
      error: 'Impossible de joindre le serveur pour lire vos commandes aylal.com.',
    };
  }
}

export async function submitLiveAylalWooOrder(input: {
  customerEmail: string;
  customerName: string;
  customerNote?: string;
  items: Array<{ productId: number; quantity: number }>;
}): Promise<{ ok: boolean; order?: LiveAylalOrder; error?: string }> {
  try {
    const res = await fetch('/api/aylal/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(input),
    });
    const data = (await res.json()) as { ok?: boolean; order?: LiveAylalOrder; error?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Création commande WooCommerce impossible.' };
    }
    return { ok: true, order: data.order };
  } catch {
    return { ok: false, error: 'Erreur réseau lors de la création de commande aylal.com.' };
  }
}

export function importLiveAylalOrdersIntoStudio(
  userId: string,
  liveOrders: LiveAylalOrder[]
): { importedOrders: number; syncedCount: number } {
  if (!liveOrders.length) return { importedOrders: 0, syncedCount: 0 };

  const db = getDatabase();
  const bp = getBrandProject(userId);
  const existingOrderNumbers = new Set(
    db.orders.filter((o) => o.userId === userId).map((o) => o.orderNumber)
  );
  const ts = nowIso();

  const newStudioOrders: AylalOrder[] = [];
  const newSyncedProducts: SyncedStoreProduct[] = [];
  const existingSynced = [...(bp.syncedProducts || [])];

  liveOrders.forEach((wo) => {
    const isDone = wo.isDelivered || wo.status === 'completed';
    if (!existingOrderNumbers.has(wo.orderNumber)) {
      newStudioOrders.push({
        id: generateId('ord'),
        orderNumber: wo.orderNumber,
        userId,
        requestType: 'customised',
        status: isDone ? 'shipped' : 'in_production',
        items: wo.items.map((it) => ({
          id: generateId('oli'),
          productId: it.productId,
          productName: it.name,
          colorName: 'Standard AYLAL',
          pantoneRef: it.sku || 'Woo aylal.com',
          sizes: { Standard: it.quantity },
          totalQty: it.quantity,
          notes: `Importé via REST API WooCommerce aylal.com (${wo.status})`,
        })),
        notes: `Commande réelle aylal.com (${wo.orderNumber})`,
        exWorksTotalMad: Math.round(Number(wo.total) || 0) || undefined,
        productionPercent: isDone ? 100 : 65,
        sampleValidated: true,
        deposit50Paid: true,
        balance50Paid: isDone,
        clientResponse: 'validated',
        adminNotes: `Synchronisé en direct depuis aylal.com (${wo.status}).`,
        createdAt: wo.dateCreated || ts,
        updatedAt: ts,
      });
    }

    if (isDone) {
      wo.items.forEach((it) => {
        const already = existingSynced.some(
          (sp) => sp.orderNumber === wo.orderNumber && sp.productName === it.name
        );
        if (!already) {
          const shape = inferShapeFromProduct(it.name);
          const unitNumeric =
            it.quantity > 0 && Number(it.subtotal) > 0
              ? Math.max(80, Math.round((Number(it.subtotal) / it.quantity) * 1.6))
              : 290;
          newSyncedProducts.push({
            id: generateId('sync'),
            orderId: `wc_${wo.id}`,
            orderNumber: wo.orderNumber,
            productId: it.productId,
            productName: it.name,
            shape,
            colorName: 'AYLAL Officiel',
            colorHex: '#0E8C8A',
            totalQty: it.quantity,
            sizes: { Standard: it.quantity },
            productionStatus: 'shipped',
            retailPriceMad: unitNumeric,
            publishedToStore: true,
            source: 'aylal',
            customImageSrc: it.imageUrl || undefined,
            sku: it.sku || undefined,
          });
        }
      });
    }
  });

  if (newStudioOrders.length) {
    updateDatabase((curr) => ({
      ...curr,
      orders: [...newStudioOrders, ...curr.orders],
      activityLogs: [
        {
          id: generateId('act'),
          userId,
          summary: `${newStudioOrders.length} commande(s) réelle(s) importée(s) depuis aylal.com`,
          createdAt: ts,
        },
        ...curr.activityLogs,
      ],
    }));
  }

  if (newSyncedProducts.length) {
    updateBrandProject(userId, (curr) => ({
      ...curr,
      syncedProducts: [...newSyncedProducts, ...(curr.syncedProducts || [])],
      lastAylalSyncAt: ts,
    }));
  }

  return { importedOrders: newStudioOrders.length, syncedCount: newSyncedProducts.length };
}
