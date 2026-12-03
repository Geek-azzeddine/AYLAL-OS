import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Link2,
  Lock,
  PackageCheck,
  Plus,
  RefreshCw,
  Server,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { LiveAylalProductsPanel } from '../../components/LiveAylalProductsPanel';
import { ProductIconSvg, StorefrontMiniPreview } from '../../components/SvgAssets';
import { AlertBanner, Button, Card, Modal, TextInput } from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import { GARMENT_COLORS, HOSTING_PLANS, STUDIO_THEMES } from '../../data/mockData';
import {
  addCustomStoreProduct,
  connectExistingDomain,
  connectWooCommerceStore,
  fetchLiveAylalOrdersByEmail,
  getBrandProject,
  getCatalogProducts,
  getOrdersByUser,
  importLiveAylalOrdersIntoStudio,
  removeSyncedStoreProduct,
  syncPurchasedProductsFromAylal,
  syncWooStoreOrders,
  updateSyncedStoreProduct,
  updateWooStoreOrderStatus,
} from '../../services';
import { ProductShape, WooStoreOrder } from '../../types';
import { formatDate, formatMad, readFileAsDataUrl } from '../../utils/helpers';
import { navigateTo } from '../../utils/router';

const WOO_STATUS_LABELS: Record<WooStoreOrder['status'], { label: string; badge: string }> = {
  pending: { label: 'Nouvelle commande', badge: 'bg-amber-50 text-amber-800' },
  processing: { label: 'En préparation', badge: 'bg-sky-50 text-sky-700' },
  shipped: { label: 'Expédiée', badge: 'bg-indigo-50 text-indigo-700' },
  delivered: { label: 'Livrée', badge: 'bg-emerald-50 text-emerald-700' },
};

export function MyStorePage() {
  const { currentUser, refresh } = useStudio();
  const [syncMessage, setSyncMessage] = useState<{
    tone: 'info' | 'success' | 'error';
    msg: string;
    action?: React.ReactNode;
  } | null>(null);
  const [livePreviewOpen, setLivePreviewOpen] = useState(false);
  const aylalCatalogRef = useRef<HTMLDivElement | null>(null);

  // Custom product upload modal/drawer
  const [customFormOpen, setCustomFormOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customShape, setCustomShape] = useState<ProductShape>('tee');
  const [customColorName, setCustomColorName] = useState('Noir');
  const [customPrice, setCustomPrice] = useState(280);
  const [customQty, setCustomQty] = useState(40);
  const [customImgSrc, setCustomImgSrc] = useState<string | undefined>(undefined);

  // Connect existing domain inline
  const [existingDomainInput, setExistingDomainInput] = useState('');

  if (!currentUser) return null;

  const project = getBrandProject(currentUser.id);
  const products = getCatalogProducts();
  const theme = STUDIO_THEMES.find((t) => t.id === project.themeId) || STUDIO_THEMES[0];
  const hosting = HOSTING_PLANS.find((p) => p.id === project.hostingPlanId) || HOSTING_PLANS[1];
  const selectedLogo =
    project.selectedLogoIndex >= 0 ? project.logos[project.selectedLogoIndex] : project.logos[0];
  const selectedProducts = project.selectedProductIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const isAylalClient = currentUser.clientTier === 'aylal_client';
  const userOrders = getOrdersByUser(currentUser.id);
  const syncedProducts = project.syncedProducts || [];
  const publishedSynced = syncedProducts.filter((sp) => sp.publishedToStore);
  const hasOrderedFromAylal = Boolean(
    currentUser.aylalAccountConnected ||
      isAylalClient ||
      userOrders.length > 0 ||
      syncedProducts.some((sp) => sp.source !== 'custom')
  );
  const primaryDomain = project.domains.find((d) => d.isPrimary) || project.domains[0];
  const storeUrl =
    project.wooConnection?.storeUrl ||
    project.launch?.url ||
    (primaryDomain ? `https://www.${primaryDomain.name}${primaryDomain.tld}` : 'https://www.monshop.ma');

  const [wooMode, setWooMode] = useState<'aylal_managed' | 'external_woo'>(
    project.wooConnection?.mode || 'aylal_managed'
  );
  const [wooUrlInput, setWooUrlInput] = useState(storeUrl);
  const [wooKeyInput, setWooKeyInput] = useState('');
  const storeOrders = project.storeOrders || [];

  const handleSyncAylal = async () => {
    const emailToCheck = currentUser.aylalAccountEmail || currentUser.email;
    const liveOrders = await fetchLiveAylalOrdersByEmail(emailToCheck);
    if (liveOrders.live && liveOrders.orders.length > 0) {
      importLiveAylalOrdersIntoStudio(currentUser.id, liveOrders.orders);
    }
    const res = syncPurchasedProductsFromAylal(currentUser.id);
    const syncedAylalCount = res.filter((s) => s.source !== 'custom').length;
    refresh();
    if (syncedAylalCount === 0) {
      setSyncMessage({
        tone: 'info',
        msg: '0 produit(s) acheté(s)/commandé(s) sur aylal.com synchronisé(s). Commandez directement sur aylal.com ou parcourez le catalogue AYLAL ci-dessous pour demander un devis.',
        action: (
          <>
            <a
              href="https://aylal.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold underline underline-offset-2 text-[#073938] hover:text-[#0E8C8A]"
            >
              Commander sur aylal.com
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={() =>
                aylalCatalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="inline-flex items-center gap-1 text-xs font-bold underline underline-offset-2 text-[#0E8C8A] hover:text-[#073938] cursor-pointer"
            >
              Voir le catalogue ci-dessous & demander un devis ↓
            </button>
          </>
        ),
      });
      return;
    }
    setSyncMessage({
      tone: 'success',
      msg: `${syncedAylalCount} produit(s) acheté(s)/commandé(s) sur aylal.com synchronisé(s).`,
    });
  };

  const handleConnectWoo = () => {
    const res = connectWooCommerceStore(currentUser.id, {
      mode: wooMode,
      storeUrl: wooUrlInput,
      consumerKey: wooKeyInput,
    });
    if (!res.ok) {
      setSyncMessage({ tone: 'error', msg: res.error || 'Connexion WooCommerce impossible.' });
      return;
    }
    refresh();
    setWooKeyInput('');
    setSyncMessage({
      tone: 'success',
      msg:
        wooMode === 'external_woo'
          ? `Boutique WooCommerce externe connectée (${wooUrlInput}). Produits et suivi des commandes synchronisés.`
          : `Boutique WooCommerce gérée par AYLAL activée sur ${wooUrlInput}.`,
    });
  };

  const handleConnectDomain = () => {
    const res = connectExistingDomain(currentUser.id, existingDomainInput, true);
    if (!res.ok) {
      setSyncMessage({ tone: 'error', msg: res.error || 'Nom de domaine invalide.' });
      return;
    }
    refresh();
    setExistingDomainInput('');
    setSyncMessage({
      tone: 'success',
      msg: `Domaine existant ${res.data?.domain} connecté (DNS vérifié) et défini comme principal.`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-[#0E8C8A]">
            studio.aylal.com · Gestion boutique WooCommerce
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">Ma boutique</h1>
          <p className="text-sm text-slate-600 mt-1">
            {project.launch?.finished || project.wooConnection?.connected
              ? 'Votre boutique est active : pilotez votre catalogue, ajustez vos prix de vente et suivez vos commandes clients.'
              : 'Pilotez votre catalogue produits, préparez vos prix de vente et suivez vos futures commandes clients.'}
          </p>
        </div>
        <div className="flex flex-wrap xl:flex-nowrap items-center justify-end gap-2 shrink-0">
          <Button
            size="sm"
            className="whitespace-nowrap"
            onClick={() => setCustomFormOpen((v) => !v)}
          >
            <Plus className="w-3.5 h-3.5" />
            Insérer mes produits
          </Button>
        </div>
      </div>

      {syncMessage && (
        <AlertBanner
          tone={syncMessage.tone}
          message={syncMessage.msg}
          action={syncMessage.action}
          onClose={() => setSyncMessage(null)}
        />
      )}

      {/* Custom product uploader (openable from header or section) */}
      {customFormOpen && (
        <Card className="border-[#0E8C8A]/40 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Importer un produit personnel dans votre boutique WooCommerce
            </h2>
            <button
              type="button"
              onClick={() => setCustomFormOpen(false)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Fermer
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="block space-y-1 sm:col-span-2">
              <span className="text-xs font-semibold text-slate-600">Nom du produit *</span>
              <TextInput
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="ex. Ensemble Lin Marrakech"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600">Catégorie</span>
              <select
                value={customShape}
                onChange={(e) => setCustomShape(e.target.value as ProductShape)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
              >
                <option value="tee">T-shirt</option>
                <option value="hoodie">Hoodie</option>
                <option value="polo">Polo</option>
                <option value="sweat">Sweatshirt</option>
                <option value="jacket">Veste / Blouson</option>
                <option value="pants">Pantalon</option>
                <option value="short">Short</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600">Couleur</span>
              <select
                value={customColorName}
                onChange={(e) => setCustomColorName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800"
              >
                {GARMENT_COLORS.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600">Prix boutique (MAD)</span>
              <TextInput
                type="number"
                min={20}
                value={customPrice}
                onChange={(e) => setCustomPrice(Math.max(20, Number(e.target.value) || 20))}
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-600">Stock disponible</span>
              <TextInput
                type="number"
                min={1}
                value={customQty}
                onChange={(e) => setCustomQty(Math.max(1, Number(e.target.value) || 1))}
              />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-slate-600 mb-1">
                Photo produit (optionnel)
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer hover:bg-slate-100 w-full justify-center">
                <Upload className="w-3.5 h-3.5 text-[#0E8C8A]" />
                {customImgSrc ? 'Photo prête ✓' : 'Importer PNG / JPG'}
              </span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const src = await readFileAsDataUrl(file);
                    setCustomImgSrc(src);
                  } catch {
                    // ignore
                  }
                }}
              />
            </label>
          </div>

          <div className="flex justify-end">
            <Button
              size="sm"
              onClick={() => {
                if (!customName.trim()) {
                  setSyncMessage({ tone: 'error', msg: 'Veuillez saisir un nom de produit.' });
                  return;
                }
                const colorObj =
                  GARMENT_COLORS.find((c) => c.name === customColorName) || GARMENT_COLORS[1];
                addCustomStoreProduct(currentUser.id, {
                  productName: customName,
                  shape: customShape,
                  colorName: colorObj.name,
                  colorHex: colorObj.hex,
                  retailPriceMad: customPrice,
                  totalQty: customQty,
                  customImageSrc: customImgSrc,
                });
                refresh();
                setCustomName('');
                setCustomImgSrc(undefined);
                setCustomFormOpen(false);
                setSyncMessage({
                  tone: 'success',
                  msg: 'Produit personnel ajouté et prêt à être vendu sur votre boutique WooCommerce.',
                });
              }}
            >
              Ajouter à la boutique
            </Button>
          </div>
        </Card>
      )}

      {/* Products in Store (Visible right under header) */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#0E8C8A]" />
              Produits synchronisés en boutique ({syncedProducts.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {hasOrderedFromAylal
                ? project.lastAylalSyncAt
                  ? `Dernière sync aylal.com : ${formatDate(project.lastAylalSyncAt)}`
                  : 'Vos articles aylal.com et vos produits personnels prêts à vendre'
                : 'Importez vos propres articles ou passez votre première commande sur aylal.com'}
            </p>
          </div>
          {!hasOrderedFromAylal && (
            <div className="flex flex-wrap gap-2">
              <a
                href="https://aylal.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                Découvrir aylal.com
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <Button size="sm" variant="saffron" onClick={() => navigateTo('/orders')}>
                Commander chez AYLAL
              </Button>
            </div>
          )}
        </div>

        {syncedProducts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-800">
              Aucun produit encore publié dans votre boutique.
            </p>
            <p className="text-xs text-slate-600 max-w-xl mx-auto">
              {hasOrderedFromAylal
                ? 'Synchronisez vos articles commandés sur aylal.com ou ajoutez vos propres produits.'
                : 'Importez vos propres articles dès maintenant pour les publier sur votre boutique, ou commandez une production personnalisée chez AYLAL.'}
            </p>
            <div className="flex flex-wrap justify-center items-center gap-2.5">
              {hasOrderedFromAylal ? (
                <Button size="sm" onClick={() => void handleSyncAylal()}>
                  <RefreshCw className="w-3.5 h-3.5" />
                  Synchroniser mes produits aylal.com
                </Button>
              ) : (
                <Button size="sm" variant="saffron" onClick={() => navigateTo('/orders')}>
                  <ShoppingBag className="w-3.5 h-3.5" />
                  Commander sur AYLAL
                </Button>
              )}
              <Button size="sm" variant="secondary" onClick={() => setCustomFormOpen(true)}>
                <Plus className="w-3.5 h-3.5" />
                Insérer mes produits
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  aylalCatalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#0E8C8A]" />
                Découvrir le Catalogue AYLAL
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {syncedProducts.map((sp) => (
              <div
                key={sp.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-lg bg-[#F4F6F9] p-1 shrink-0 overflow-hidden flex items-center justify-center">
                    {sp.customImageSrc ? (
                      <img
                        src={sp.customImageSrc}
                        alt={sp.productName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <ProductIconSvg shape={sp.shape} color={sp.colorHex} className="w-full h-full" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-slate-900">{sp.productName}</span>
                      <span
                        className={`font-mono text-xs font-bold px-2 py-0.5 rounded-full ${
                          sp.source === 'custom'
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'bg-[#E6F4F3] text-[#073938]'
                        }`}
                      >
                        {sp.source === 'custom' ? 'Import perso' : sp.orderNumber}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Couleur <strong>{sp.colorName}</strong> · Stock :{' '}
                      <strong className="tabular-nums">{sp.totalQty} pcs</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <span>Prix :</span>
                    <input
                      type="number"
                      min={20}
                      value={sp.retailPriceMad}
                      onChange={(e) => {
                        updateSyncedStoreProduct(currentUser.id, sp.id, {
                          retailPriceMad: Math.max(20, Number(e.target.value) || 20),
                        });
                        refresh();
                      }}
                      className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-right font-mono font-bold text-slate-900"
                    />
                    <span>MAD</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      updateSyncedStoreProduct(currentUser.id, sp.id, {
                        publishedToStore: !sp.publishedToStore,
                      });
                      refresh();
                    }}
                    className={`px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer ${
                      sp.publishedToStore
                        ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                        : 'border-slate-300 bg-white text-slate-500'
                    }`}
                  >
                    {sp.publishedToStore ? 'Publié ✓' : 'Masqué'}
                  </button>

                  {sp.source === 'custom' && (
                    <button
                      type="button"
                      title="Supprimer ce produit"
                      onClick={() => {
                        removeSyncedStoreProduct(currentUser.id, sp.id);
                        refresh();
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Always-visible AYLAL Catalog directly below synced store products */}
      <div ref={aylalCatalogRef}>
        <LiveAylalProductsPanel
          mode="store"
          syncedProductIds={syncedProducts.map((sp) => sp.productId)}
          onRequestQuote={(prod) => {
            navigateTo('/orders', {
              quoteProductId: String(prod.id),
              quoteProductName: prod.name,
              quoteProductSku: prod.sku || '',
              quoteProductImg: prod.imageUrl || '',
            });
          }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <Card className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Aperçu boutique ({theme.name})
                </h2>
                <p className="text-xs font-mono text-[#0E8C8A]">{storeUrl}</p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-bold px-3 py-1 rounded-full ${
                    project.launch?.finished || project.wooConnection?.connected
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {project.launch?.finished || project.wooConnection?.connected
                    ? 'WooCommerce connecté'
                    : 'Brouillon prêt à publier'}
                </span>
                <Button size="sm" variant="secondary" onClick={() => setLivePreviewOpen(true)}>
                  <Sparkles className="w-3.5 h-3.5 text-[#0E8C8A]" />
                  Plein écran
                </Button>
              </div>
            </div>

            <StorefrontMiniPreview
              theme={theme}
              brandName={project.brandName}
              logoSrc={selectedLogo?.src}
              accentOverride={project.adaptColorsToLogo ? selectedLogo?.c1 : undefined}
              products={selectedProducts.length ? selectedProducts : products}
              syncedProducts={syncedProducts}
              large
            />
          </Card>

          {/* WooCommerce Storefront Customer Order Tracking */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <PackageCheck className="w-5 h-5 text-[#0E8C8A]" />
                  Suivi des commandes clients WooCommerce ({storeOrders.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Suivez et mettez à jour en direct les commandes passées par vos acheteurs finaux sur votre boutique.
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  syncWooStoreOrders(currentUser.id);
                  refresh();
                }}
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#0E8C8A]" />
                Actualiser commandes Woo
              </Button>
            </div>

            {storeOrders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-5 text-center space-y-2">
                <p className="text-xs text-slate-600">
                  Aucune commande client WooCommerce reçue pour l’instant.
                </p>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    syncWooStoreOrders(currentUser.id);
                    refresh();
                  }}
                >
                  Simuler la réception d’une commande boutique
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {storeOrders.map((ord) => {
                  const st = WOO_STATUS_LABELS[ord.status];
                  return (
                    <div
                      key={ord.id}
                      className="rounded-xl border border-slate-200 p-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-bold text-slate-900">{ord.orderRef}</span>
                          <span className="font-bold text-slate-900">{ord.customerName}</span>
                          <span className="text-slate-500">· {ord.city}</span>
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                            {ord.paymentMethod}
                          </span>
                        </div>
                        <p className="text-slate-600 mt-0.5">{ord.itemsSummary}</p>
                      </div>

                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-extrabold text-sm tabular-nums text-[#0E8C8A]">
                          {formatMad(ord.totalMad)}
                        </span>
                        <select
                          value={ord.status}
                          onChange={(e) => {
                            updateWooStoreOrderStatus(
                              currentUser.id,
                              ord.id,
                              e.target.value as WooStoreOrder['status']
                            );
                            refresh();
                          }}
                          className={`rounded-full px-3 py-1 font-bold border border-transparent cursor-pointer ${st.badge}`}
                        >
                          <option value="pending">Nouvelle commande</option>
                          <option value="processing">En préparation</option>
                          <option value="shipped">Expédiée</option>
                          <option value="delivered">Livrée</option>
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        <div className="lg:col-span-5 space-y-4">
          {/* Connect Existing or Managed WooCommerce Store */}
          <Card className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Link2 className="w-4 h-4 text-[#0E8C8A]" />
                Connexion WooCommerce
              </h2>
              {project.wooConnection?.connected && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                  Connecté ✓
                </span>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setWooMode('aylal_managed')}
                className={`flex-1 py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                  wooMode === 'aylal_managed'
                    ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                Créer via AYLAL Studio
              </button>
              <button
                type="button"
                onClick={() => setWooMode('external_woo')}
                className={`flex-1 py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                  wooMode === 'external_woo'
                    ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                Boutique Woo existante
              </button>
            </div>

            <div className="space-y-2">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">URL de la boutique</span>
                <TextInput
                  value={wooUrlInput}
                  onChange={(e) => setWooUrlInput(e.target.value)}
                  placeholder="https://www.maboutique.ma"
                />
              </label>

              {wooMode === 'external_woo' && (
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-600">
                    Clé API REST WooCommerce (Consumer Key)
                  </span>
                  <TextInput
                    value={wooKeyInput}
                    onChange={(e) => setWooKeyInput(e.target.value)}
                    placeholder="ck_xxxxxxxxxxxxxxxxxxxxxxxx"
                  />
                </label>
              )}

              <Button fullWidth size="sm" onClick={handleConnectWoo}>
                {wooMode === 'external_woo'
                  ? 'Tester & Connecter WooCommerce'
                  : 'Activer hébergement WooCommerce AYLAL'}
              </Button>
            </div>
          </Card>

          {/* Infrastructure & Connect Existing Domain */}
          <Card className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">Domaine & Infrastructure</h2>
            <div className="divide-y divide-slate-200 text-sm">
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-slate-600">
                  <Globe className="w-4 h-4 text-[#0E8C8A]" />
                  Domaine principal
                </span>
                <span className="font-bold text-slate-900">
                  {primaryDomain ? `${primaryDomain.name}${primaryDomain.tld}` : 'Non défini'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-slate-600">
                  <Server className="w-4 h-4 text-[#0E8C8A]" />
                  Hébergement
                </span>
                <span className="font-bold tabular-nums text-slate-900">
                  {hosting.name} ({formatMad(hosting.priceMad)}/mois)
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-slate-600">
                  <Lock className="w-4 h-4 text-emerald-600" />
                  SSL & Webhook Commandes
                </span>
                <span className="text-xs font-bold text-emerald-700">Actifs</span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-600">
                Connecter un domaine existant ou changer :
              </p>
              <div className="flex gap-2">
                <TextInput
                  value={existingDomainInput}
                  onChange={(e) => setExistingDomainInput(e.target.value)}
                  placeholder="ex. monbrand.ma"
                  className="flex-1"
                />
                <Button size="sm" variant="secondary" onClick={handleConnectDomain}>
                  Connecter
                </Button>
              </div>
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">Checklist publication SaaS</h2>
            <ul className="space-y-2 text-sm text-slate-700">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{publishedSynced.length} produit(s) actifs en boutique</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Template WooCommerce « {theme.name} » appliqué</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    project.launch?.finished || project.wooConnection?.connected
                      ? 'text-emerald-600'
                      : 'text-slate-300'
                  }`}
                />
                <span>
                  Boutique active sur{' '}
                  {primaryDomain ? `${primaryDomain.name}${primaryDomain.tld}` : 'votre domaine'}
                </span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2
                  className={`w-4 h-4 shrink-0 ${
                    project.moroccoReadiness?.codEnabled ||
                    project.moroccoReadiness?.cmiEnabled ||
                    project.moroccoReadiness?.stripeEnabled
                      ? 'text-emerald-600'
                      : 'text-slate-300'
                  }`}
                />
                <span>
                  Paiements :{' '}
                  {[
                    project.moroccoReadiness?.codEnabled ? 'COD (inclus)' : null,
                    project.moroccoReadiness?.cmiEnabled ? 'CMI' : null,
                    project.moroccoReadiness?.stripeEnabled ? 'Stripe' : null,
                    project.moroccoReadiness?.whatsappConfirmEnabled ? 'WhatsApp' : null,
                    project.moroccoReadiness?.customGateway?.requested
                      ? `Sur mesure (${project.moroccoReadiness.customGateway.quoteRef || 'devis'})`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'À configurer (étape 5)'}
                </span>
              </li>
            </ul>
            {!project.launch?.finished && (
              <Button fullWidth onClick={() => navigateTo('/brand', { step: '6' })}>
                Finaliser la publication (étape 6)
              </Button>
            )}
          </Card>
        </div>
      </div>

      <Modal
        open={livePreviewOpen}
        title={`Aperçu boutique publiée · ${project.brandName}`}
        onClose={() => setLivePreviewOpen(false)}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4">
          <p className="text-xs font-mono text-[#0E8C8A]">{storeUrl}</p>
          <StorefrontMiniPreview
            theme={theme}
            brandName={project.brandName}
            logoSrc={selectedLogo?.src}
            accentOverride={project.adaptColorsToLogo ? selectedLogo?.c1 : undefined}
            products={selectedProducts.length ? selectedProducts : products}
            syncedProducts={syncedProducts}
            large
          />
          {publishedSynced.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {publishedSynced.map((sp) => (
                <div
                  key={sp.id}
                  className="rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="font-bold text-slate-900">{sp.productName}</p>
                    <p className="text-xs text-slate-500">
                      {sp.colorName} · Stock {sp.totalQty} pcs
                    </p>
                  </div>
                  <span className="font-extrabold tabular-nums text-[#0E8C8A]">
                    {formatMad(sp.retailPriceMad)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
