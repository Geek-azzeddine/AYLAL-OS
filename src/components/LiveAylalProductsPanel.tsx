import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  KeyRound,
  Package,
  RefreshCw,
  Search,
  ShoppingBag,
} from 'lucide-react';
import { fetchLiveAylalProducts, getCatalogProducts, inferShapeFromProduct } from '../services';
import { LiveAylalProduct, LiveAylalProductsResponse } from '../types';
import { ProductIconSvg } from './SvgAssets';
import { AlertBanner, Button, Card, TextInput } from './ui';

export function LiveAylalProductsPanel({
  mode = 'orders',
  syncedProductIds = [],
  onSelectForOrder,
  onRequestQuote,
}: {
  mode?: 'orders' | 'store' | 'admin';
  syncedProductIds?: number[];
  onSelectForOrder?: (product: LiveAylalProduct) => void;
  onRequestQuote?: (product: LiveAylalProduct) => void;
}) {
  const [search, setSearch] = useState('');
  const [queryTerm, setQueryTerm] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<LiveAylalProductsResponse | null>(null);

  const loadProducts = useCallback(async (targetPage: number, term: string) => {
    setLoading(true);
    const res = await fetchLiveAylalProducts({
      page: targetPage,
      perPage: 8,
      search: term,
    });
    setData(res);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadProducts(page, queryTerm);
  }, [page, queryTerm, loadProducts]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setQueryTerm(search.trim());
  };

  // Fallback to AYLAL factory catalog when live WooCommerce keys are not yet connected
  const studioCatalogFallback = useMemo(() => {
    const all = getCatalogProducts();
    const term = queryTerm.toLowerCase();
    const filtered = term
      ? all.filter(
          (p) =>
            p.name.toLowerCase().includes(term) ||
            p.category.toLowerCase().includes(term) ||
            p.sku.toLowerCase().includes(term) ||
            p.style.toLowerCase().includes(term)
        )
      : all;
    const perPage = 8;
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    const safePage = Math.min(page, totalPages);
    const slice = filtered.slice((safePage - 1) * perPage, safePage * perPage);
    const mapped: LiveAylalProduct[] = slice.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.sku.toLowerCase(),
      sku: p.sku,
      permalink: 'https://aylal.com',
      status: 'publish',
      price: '',
      regularPrice: '',
      stockStatus: p.mode === 'sublimation' ? 'instock' : 'onbackorder',
      stockQuantity: null,
      categories: [p.category],
      imageUrl: null,
      images: [],
      shortDescription:
        p.mode === 'sublimation'
          ? 'Sublimation dès 10 pcs · Coupe personnalisable'
          : p.moq > 0
            ? `Fabrication usine AYLAL · MOQ ${p.moq} pcs`
            : 'Sur devis usine AYLAL',
      attributes: [{ name: 'Tailles', options: p.sizes }],
    }));
    return { products: mapped, total, totalPages, safePage };
  }, [queryTerm, page]);

  const usingLiveWoo = Boolean(data?.live && data.products.length > 0);
  const usingFallbackCatalog = !loading && mode !== 'admin' && !data?.live;
  const displayedProducts = usingLiveWoo
    ? data?.products || []
    : usingFallbackCatalog
      ? studioCatalogFallback.products
      : [];
  const totalCount = usingLiveWoo ? data?.total || 0 : studioCatalogFallback.total;
  const totalPages = usingLiveWoo ? data?.totalPages || 1 : studioCatalogFallback.totalPages;
  const currentPage = usingLiveWoo ? page : studioCatalogFallback.safePage;

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#0E8C8A]" />
              Catalogue AYLAL (aylal.com)
            </h2>
            {data?.live ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="w-3 h-3" />
                Connecté en direct ({data.total} produits)
              </span>
            ) : (
              mode !== 'admin' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#E6F4F3] text-[#073938]">
                  {studioCatalogFallback.total} références usine
                </span>
              )
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {mode === 'admin'
              ? 'Catalogue synchronisé en temps réel depuis la boutique WooCommerce officielle aylal.com.'
              : 'Choisissez vos modèles textiles AYLAL ci-dessous et demandez un devis personnalisé pour lancer votre fabrication.'}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <TextInput
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher sur aylal.com..."
                className="pl-8 py-1.5 text-xs w-48 sm:w-56"
              />
            </div>
            <Button type="submit" size="sm" variant="secondary">
              Chercher
            </Button>
          </form>

          <Button
            size="sm"
            variant="secondary"
            onClick={() => void loadProducts(page, queryTerm)}
            disabled={loading}
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#0E8C8A] ${loading ? 'animate-spin' : ''}`} />
            Actualiser
          </Button>
        </div>
      </div>

      {data?.error && mode === 'admin' && (
        <AlertBanner
          tone="error"
          message={data.error}
          onClose={() => setData((prev) => (prev ? { ...prev, error: undefined } : prev))}
        />
      )}

      {!loading && data && !data.configured && mode === 'admin' && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3 max-w-2xl">
            <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-900">
                Passerelle REST API WooCommerce prête (clés serveur requises)
              </p>
              <p className="text-xs text-slate-700 leading-relaxed">
                Ajoutez vos clés <code className="font-mono font-semibold">AYLAL_WC_CONSUMER_KEY</code> et{' '}
                <code className="font-mono font-semibold">AYLAL_WC_CONSUMER_SECRET</code> dans{' '}
                <strong>AI Studio → Settings → Secrets</strong> pour afficher ici les vrais produits et photos de{' '}
                <strong>aylal.com</strong> en toute sécurité côté serveur.
              </p>
            </div>
          </div>
          <a
            href="https://aylal.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 hover:bg-slate-50"
          >
            Ouvrir aylal.com
            <ExternalLink className="w-3.5 h-3.5 text-[#0E8C8A]" />
          </a>
        </div>
      )}

      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200 p-3 space-y-2.5"
            >
              <div className="h-36 rounded-lg bg-slate-100" />
              <div className="h-4 bg-slate-100 rounded w-3/4" />
              <div className="h-3 bg-slate-100 rounded w-1/2" />
            </div>
          ))}
        </div>
      )}

      {!loading && displayedProducts.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-600">
          Aucun produit trouvé sur aylal.com{queryTerm ? ` pour « ${queryTerm} »` : ''}.
        </div>
      )}

      {!loading && displayedProducts.length > 0 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {displayedProducts.map((prod) => {
              const isAlreadySynced = syncedProductIds.includes(prod.id);
              const fallbackShape = inferShapeFromProduct(prod.name, prod.categories);
              return (
                <div
                  key={prod.id}
                  className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between hover:border-[#0E8C8A]/60 transition-colors"
                >
                  <div>
                    <div className="h-40 bg-[#F4F6F9] flex items-center justify-center overflow-hidden relative p-3">
                      {prod.imageUrl ? (
                        <img
                          src={prod.imageUrl}
                          alt={prod.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : usingFallbackCatalog ? (
                        <ProductIconSvg shape={fallbackShape} color="#1F2A4D" className="w-28 h-28" />
                      ) : (
                        <Package className="w-10 h-10 text-slate-300" />
                      )}
                      {prod.categories[0] && (
                        <span className="absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/95 text-[#073938] shadow-xs">
                          {prod.categories[0]}
                        </span>
                      )}
                    </div>

                    <div className="p-3 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono text-slate-400 truncate">
                          {prod.sku || `#${prod.id}`}
                        </span>
                        <span
                          className={`font-bold px-2 py-0.5 rounded-full ${
                            prod.stockStatus === 'instock'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-[#E6F4F3] text-[#073938]'
                          }`}
                        >
                          {prod.stockStatus === 'instock' ? 'Disponible' : 'Sur commande'}
                        </span>
                      </div>
                      <h3 className="font-bold text-sm text-slate-900 line-clamp-2 leading-snug">
                        {prod.name}
                      </h3>
                      {prod.shortDescription && (
                        <p className="text-[11px] text-slate-500 line-clamp-2">
                          {prod.shortDescription}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="p-3 pt-0 flex flex-col gap-1.5">
                    {mode === 'orders' && onSelectForOrder && (
                      <Button
                        size="sm"
                        fullWidth
                        onClick={() => onSelectForOrder(prod)}
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Demander un devis
                      </Button>
                    )}

                    {mode === 'store' && (
                      isAlreadySynced ? (
                        <span className="inline-flex items-center justify-center gap-1.5 w-full rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Déjà synchronisé en boutique
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          fullWidth
                          onClick={() => {
                            if (onRequestQuote) {
                              onRequestQuote(prod);
                            } else {
                              onSelectForOrder?.(prod);
                            }
                          }}
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Demander un devis
                        </Button>
                      )
                    )}

                    <a
                      href={prod.permalink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
                    >
                      Voir sur aylal.com
                      <ExternalLink className="w-3 h-3 text-[#0E8C8A]" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-600">
              <span>
                Page {currentPage} sur {totalPages} · {totalCount} articles aylal.com
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Précédent
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Suivant
                  <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
