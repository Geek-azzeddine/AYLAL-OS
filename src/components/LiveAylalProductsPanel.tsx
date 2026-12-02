import React, { useCallback, useEffect, useState } from 'react';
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
import { fetchLiveAylalProducts } from '../services';
import { LiveAylalProduct, LiveAylalProductsResponse } from '../types';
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

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#0E8C8A]" />
              Produits réels aylal.com (REST API WooCommerce)
            </h2>
            {data?.live && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="w-3 h-3" />
                Connecté en direct ({data.total} produits)
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {mode === 'admin'
              ? 'Catalogue synchronisé en temps réel depuis la boutique WooCommerce officielle aylal.com.'
              : 'Consultez les articles aylal.com et demandez un devis. L’ajout en boutique n’est activé qu’après commande et validation.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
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

      {data?.error && (
        <AlertBanner
          tone="error"
          message={data.error}
          onClose={() => setData((prev) => (prev ? { ...prev, error: undefined } : prev))}
        />
      )}

      {!loading && data && !data.configured && (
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
              className="rounded-xl border border-slate-200 p-3 space-y-2.5 animate-pulse"
            >
              <div className="h-36 rounded-lg bg-slate-100" />
              <div className="h-4 bg-slate-100 rounded w-3/4" />
              <div className="h-3 bg-slate-100 rounded w-1/2" />
            </div>
          ))}
        </div>
      )}

      {!loading && data?.live && data.products.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-600">
          Aucun produit trouvé sur aylal.com{queryTerm ? ` pour « ${queryTerm} »` : ''}.
        </div>
      )}

      {!loading && data?.live && data.products.length > 0 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {data.products.map((prod) => {
              const isAlreadySynced = syncedProductIds.includes(prod.id);
              return (
                <div
                  key={prod.id}
                  className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between hover:border-[#0E8C8A]/60 transition-colors"
                >
                  <div>
                    <div className="h-40 bg-[#F4F6F9] flex items-center justify-center overflow-hidden relative">
                      {prod.imageUrl ? (
                        <img
                          src={prod.imageUrl}
                          alt={prod.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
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
                              : 'bg-amber-50 text-amber-800'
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
                          Demander un devis / Commander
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

          {data.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-600">
              <span>
                Page {page} sur {data.totalPages} · {data.total} articles aylal.com
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Précédent
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page >= data.totalPages}
                  onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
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
