import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  MessageCircle,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { AylalConnectButton } from '../../components/AylalConnectButton';
import { LiveAylalProductsPanel } from '../../components/LiveAylalProductsPanel';
import { ProductIconSvg } from '../../components/SvgAssets';
import { AlertBanner, Button, Card, FormField, SelectInput, TextArea, TextInput } from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import { GARMENT_COLORS } from '../../data/mockData';
import {
  clientRespondToOrder,
  fetchLiveAylalOrdersByEmail,
  getCatalogProducts,
  getOrdersByUser,
  importLiveAylalOrdersIntoStudio,
  inferShapeFromProduct,
  submitLiveAylalWooOrder,
  submitQuoteRequest,
  syncPurchasedProductsFromAylal,
} from '../../services';
import { AylalOrderStatus, LiveAylalProduct, OrderLineItem } from '../../types';
import { formatDate, formatMad } from '../../utils/helpers';
import { navigateTo, parseRouteFromHash } from '../../utils/router';

const STATUS_LABELS: Record<AylalOrderStatus, string> = {
  request: '1. Demande reçue par Sanaa',
  recap_approved: '2. Récapitulatif direction prêt',
  offer_sent: '3. Offre commerciale Ex-Works envoyée',
  sample_paid: '4. Échantillon / BAT en cours',
  deposit_paid: '5. Acompte 50 % encaissé (+50 tokens)',
  in_production: '6. En production usine',
  balance_due: '7. Solde 50 % avant expédition',
  shipped: '8. Expédiée Door-to-Door',
};

export function OrdersPage() {
  const { currentUser, db, refresh } = useStudio();
  const products = getCatalogProducts();
  const [requestType, setRequestType] = useState<'blank' | 'brand_creation' | 'customised'>('customised');
  const [selectedProdId, setSelectedProdId] = useState<number>(products[0]?.id || 1);
  const [colorName, setColorName] = useState('Noir');
  const [pantoneRef, setPantoneRef] = useState('Pantone Black 6 C');
  const [sizes, setSizes] = useState<Record<string, number>>({ S: 50, M: 80, L: 70, XL: 40 });
  const [itemNotes, setItemNotes] = useState('');
  const [items, setItems] = useState<Array<Omit<OrderLineItem, 'id' | 'totalQty'>>>([]);
  const [selectedLiveProduct, setSelectedLiveProduct] = useState<LiveAylalProduct | null>(null);
  const [globalNotes, setGlobalNotes] = useState('');
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; msg: string } | null>(null);
  const quoteFormRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const syncFromHash = () => {
      const { query } = parseRouteFromHash();
      const qId = Number(query.get('quoteProductId'));
      const qName = query.get('quoteProductName');
      if (qId > 0 && qName) {
        const qImg = query.get('quoteProductImg') || null;
        if (products.some((p) => p.id === qId)) {
          setSelectedProdId(qId);
        }
        setSelectedLiveProduct({
          id: qId,
          name: qName,
          slug: '',
          sku: query.get('quoteProductSku') || '',
          permalink: 'https://aylal.com',
          status: 'publish',
          price: '',
          regularPrice: '',
          stockStatus: 'instock',
          stockQuantity: null,
          categories: [],
          imageUrl: qImg,
          images: qImg ? [qImg] : [],
          shortDescription: '',
          attributes: [],
        });
        setFeedback({
          tone: 'success',
          msg: `Produit AYLAL sélectionné pour devis : ${qName}. Précisez vos quantités ci-dessous puis envoyez la demande.`,
        });
        setTimeout(() => {
          quoteFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, []);

  if (!currentUser) return null;

  const orders = getOrdersByUser(currentUser.id);
  const selectedProd = products.find((p) => p.id === selectedProdId) || products[0];
  const selectedColorHex =
    GARMENT_COLORS.find((c) => c.name.toLowerCase() === colorName.toLowerCase())?.hex || '#1B1B1F';

  const handleAddLine = () => {
    const prodId = selectedLiveProduct ? selectedLiveProduct.id : selectedProd?.id;
    const prodName = selectedLiveProduct ? selectedLiveProduct.name : selectedProd?.name;
    if (!prodId || !prodName) return;
    setItems((prev) => [
      ...prev,
      {
        productId: prodId,
        productName: prodName,
        colorName,
        pantoneRef,
        sizes: { ...sizes },
        notes: itemNotes.trim() || 'Finition standard AYLAL',
      },
    ]);
    setItemNotes('');
  };

  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const activeProdId = selectedLiveProduct ? selectedLiveProduct.id : selectedProd?.id;
    const activeProdName = selectedLiveProduct ? selectedLiveProduct.name : selectedProd?.name;
    const linesToSend = items.length
      ? items
      : activeProdId && activeProdName
        ? [
            {
              productId: activeProdId,
              productName: activeProdName,
              colorName,
              pantoneRef,
              sizes: { ...sizes },
              notes: itemNotes.trim() || 'Demande initiale',
            },
          ]
        : [];

    const res = submitQuoteRequest(currentUser.id, {
      requestType,
      notes: globalNotes,
      items: linesToSend,
    });

    if (!res.ok || !res.data) {
      setFeedback({ tone: 'error', msg: res.error || 'Envoi impossible.' });
      return;
    }

    if (selectedLiveProduct) {
      const totalLineQty = linesToSend.reduce(
        (sum, li) => sum + Object.values(li.sizes).reduce((s, q) => s + Math.max(0, q), 0),
        0
      );
      await submitLiveAylalWooOrder({
        customerEmail: currentUser.aylalAccountEmail || currentUser.email,
        customerName: currentUser.name,
        customerNote: globalNotes || `Demande Studio ${res.data.orderNumber}`,
        items: [{ productId: selectedLiveProduct.id, quantity: Math.max(1, totalLineQty) }],
      });
    }

    refresh();
    setItems([]);
    setGlobalNotes('');
    setSelectedLiveProduct(null);
    setFeedback({
      tone: 'success',
      msg: `Demande de devis ${res.data.orderNumber} transmise à Sanaa (aylal.com). Une fois validée et produite/livrée, vous pourrez synchroniser cet article vers votre boutique.`,
    });
  };

  const handleSyncToStudio = async (goToStore = false) => {
    const emailToCheck = currentUser.aylalAccountEmail || currentUser.email;
    const liveRes = await fetchLiveAylalOrdersByEmail(emailToCheck);
    let liveImported = 0;
    if (liveRes.live && liveRes.orders.length > 0) {
      const imported = importLiveAylalOrdersIntoStudio(currentUser.id, liveRes.orders);
      liveImported = imported.importedOrders;
    }
    const synced = syncPurchasedProductsFromAylal(currentUser.id);
    refresh();
    setFeedback({
      tone: 'success',
      msg:
        liveImported > 0
          ? `${liveImported} commande(s) réelle(s) importée(s) depuis aylal.com et ${synced.length} produit(s) synchronisé(s) vers votre boutique.`
          : `${synced.length} produit(s) commandé(s) sur aylal.com synchronisé(s) avec votre boutique studio.aylal.com.`,
    });
    if (goToStore) {
      navigateTo('/store');
    }
  };

  const handleClientAction = (
    orderId: string,
    action: 'validated' | 'edit_requested' | 'sample_requested' | 'whatsapp'
  ) => {
    clientRespondToOrder(orderId, action);
    refresh();
    const labelMap = {
      validated: 'Validation transmise à Sanaa.',
      edit_requested: 'Demande de modification envoyée à Sanaa.',
      sample_requested: 'Demande d’échantillon BAT enregistrée.',
      whatsapp: `Conversation WhatsApp prête (${db.settings.whatsappNumber}).`,
    };
    setFeedback({ tone: 'success', msg: labelMap[action] });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0E8C8A]">
            aylal.com (Catalogue Usine) → studio.aylal.com (Boutique)
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
            Commandes aylal.com & Synchronisation livraisons
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Passez votre commande directement sur le catalogue aylal.com. Une fois produite et livrée, connectez votre compte aylal.com pour synchroniser vos produits dans votre boutique.
          </p>
        </div>
        <Button variant="secondary" onClick={() => handleSyncToStudio(true)}>
          <RefreshCw className="w-4 h-4 text-[#0E8C8A]" />
          Synchroniser vers Ma boutique
        </Button>
      </div>

      {feedback && (
        <AlertBanner
          tone={feedback.tone}
          message={feedback.msg}
          onClose={() => setFeedback(null)}
        />
      )}

      {/* Connect aylal.com account (SSO-style) + External aylal.com catalog CTA */}
      <Card className="border-[#0E8C8A]/35 bg-[#E6F4F3]/40 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-xl">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0E8C8A]">
              Passerelle aylal.com ↔ studio.aylal.com
            </p>
            {currentUser.aylalAccountConnected && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                <CheckCircle2 className="w-3 h-3" />
                Connecté ({currentUser.aylalAccountEmail || currentUser.email})
              </span>
            )}
          </div>
          <h2 className="text-lg font-extrabold text-slate-900">
            {currentUser.aylalAccountConnected
              ? 'Votre compte aylal.com est connecté pour synchroniser vos commandes livrées'
              : 'Commandez sur aylal.com, puis connectez votre compte AYLAL'}
          </h2>
          <p className="text-xs text-slate-600">
            Consultez les fiches articles et lancez votre commande sur <strong>aylal.com</strong>. Dès que la fabrication est terminée et livrée, synchronisez vos articles en un clic dans votre boutique WooCommerce.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="https://aylal.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-800 hover:bg-slate-50 min-h-[44px]"
          >
            Voir le catalogue sur aylal.com
            <ExternalLink className="w-4 h-4 text-[#0E8C8A]" />
          </a>

          {currentUser.aylalAccountConnected ? (
            <Button onClick={() => handleSyncToStudio(false)}>
              <RefreshCw className="w-4 h-4" />
              Synchroniser mes commandes livrées
            </Button>
          ) : (
            <AylalConnectButton
              mode="link"
              onConnected={(linkedEmail) =>
                setFeedback({
                  tone: 'success',
                  msg: `Compte aylal.com (${linkedEmail}) connecté ! Vos commandes livrées ont été synchronisées.`,
                })
              }
            />
          )}
        </div>
      </Card>

      {/* Live WooCommerce Products from aylal.com */}
      <LiveAylalProductsPanel
        mode="orders"
        onSelectForOrder={(liveProd) => {
          setSelectedLiveProduct(liveProd);
          setFeedback({
            tone: 'success',
            msg: `Produit réel aylal.com sélectionné : ${liveProd.name}. Complétez les quantités ci-dessous ou commandez sur aylal.com.`,
          });
        }}
      />

      <div ref={quoteFormRef} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#0E8C8A]" />
              Lancer une commande aylal.com
            </h2>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#E6F4F3] text-[#073938]">
              B2B Usine
            </span>
          </div>

          {selectedLiveProduct ? (
            <div className="flex items-center justify-between gap-3 rounded-xl bg-[#E6F4F3]/60 border border-[#0E8C8A]/40 p-3">
              <div className="flex items-center gap-3 min-w-0">
                {selectedLiveProduct.imageUrl ? (
                  <img
                    src={selectedLiveProduct.imageUrl}
                    alt={selectedLiveProduct.name}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-lg bg-white p-1.5 border border-slate-200 shrink-0">
                    <ProductIconSvg
                      shape={inferShapeFromProduct(
                        selectedLiveProduct.name,
                        selectedLiveProduct.categories
                      )}
                      color={selectedColorHex}
                      className="w-full h-full"
                    />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#0E8C8A]">
                    Produit sélectionné (aylal.com)
                  </p>
                  <p className="font-bold text-sm text-slate-900 truncate">{selectedLiveProduct.name}</p>
                  <p className="text-xs text-slate-500">
                    SKU {selectedLiveProduct.sku || `#${selectedLiveProduct.id}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLiveProduct(null)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer shrink-0"
              >
                Changer
              </button>
            </div>
          ) : (
            selectedProd && (
              <div className="flex items-center gap-3 rounded-xl bg-[#F4F7F7] border border-slate-200 p-3">
                <div className="w-16 h-16 rounded-lg bg-white p-1.5 border border-slate-200 shrink-0">
                  <ProductIconSvg
                    shape={selectedProd.shape}
                    color={selectedColorHex}
                    className="w-full h-full"
                  />
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-sm text-slate-900 truncate">{selectedProd.name}</p>
                  <p className="text-xs text-slate-500">
                    {selectedProd.category} · {colorName} ·{' '}
                    {selectedProd.mode === 'sublimation'
                      ? 'Sublimation dès 10 pcs'
                      : `MOQ ${selectedProd.moq} pcs`}
                  </p>
                </div>
              </div>
            )
          )}

          <form onSubmit={handleSubmitQuote} className="space-y-4">
            <FormField label="Type de fabrication">
              <SelectInput
                value={requestType}
                onChange={(e) => setRequestType(e.target.value as typeof requestType)}
              >
                <option value="blank">Vêtements vierges (Blank)</option>
                <option value="brand_creation">Création de marque sur mesure</option>
                <option value="customised">Personnalisé (Sérigraphie / Broderie / Sublimation)</option>
              </SelectInput>
            </FormField>

            <FormField label="Produit WooCommerce aylal.com (sans prix public)">
              <SelectInput
                value={selectedProdId}
                onChange={(e) => setSelectedProdId(Number(e.target.value))}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.mode === 'sublimation' ? 'Sublimation dès 10 pcs' : `MOQ ${p.moq}`})
                  </option>
                ))}
              </SelectInput>
            </FormField>

            <div className="space-y-1.5">
              <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Couleur tissu
              </span>
              <div className="flex flex-wrap gap-2">
                {GARMENT_COLORS.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    title={c.name}
                    onClick={() => {
                      setColorName(c.name);
                      setPantoneRef(`Pantone · ${c.name}`);
                    }}
                    className={`w-7 h-7 rounded-full border-2 border-white cursor-pointer ${
                      colorName.toLowerCase() === c.name.toLowerCase()
                        ? 'ring-2 ring-[#0E8C8A]'
                        : 'ring-1 ring-slate-300'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <FormField label="Couleur">
                <TextInput value={colorName} onChange={(e) => setColorName(e.target.value)} />
              </FormField>
              <FormField label="Réf. Pantone / Tissu">
                <TextInput value={pantoneRef} onChange={(e) => setPantoneRef(e.target.value)} />
              </FormField>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Quantités par taille
              </p>
              <div className="grid grid-cols-4 gap-2">
                {(['S', 'M', 'L', 'XL'] as const).map((sz) => (
                  <div key={sz} className="space-y-1">
                    <span className="block text-[11px] font-bold text-slate-600 text-center">{sz}</span>
                    <TextInput
                      type="number"
                      min={0}
                      value={sizes[sz] || 0}
                      onChange={(e) =>
                        setSizes((prev) => ({
                          ...prev,
                          [sz]: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="text-center tabular-nums px-2"
                    />
                  </div>
                ))}
              </div>
            </div>

            <FormField label="Précisions marquage / étiquette">
              <TextInput
                value={itemNotes}
                onChange={(e) => setItemNotes(e.target.value)}
                placeholder="ex. Broderie poitrine + étiquette tissée"
              />
            </FormField>

            <Button type="button" variant="secondary" size="sm" fullWidth onClick={handleAddLine}>
              <Plus className="w-4 h-4" />
              Ajouter cette ligne à la commande
            </Button>

            {items.length > 0 && (
              <div className="space-y-1.5 rounded-xl bg-slate-50 border border-slate-200 p-3">
                <p className="text-xs font-bold text-slate-700">Lignes préparées ({items.length})</p>
                {items.map((it, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs">
                    <span>
                      {it.productName} ({it.colorName}) ·{' '}
                      <strong className="tabular-nums">
                        {Object.values(it.sizes).reduce((s, v) => s + v, 0)} pcs
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-red-600 hover:text-red-800 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <FormField label="Notes globales de livraison">
              <TextArea
                rows={2}
                value={globalNotes}
                onChange={(e) => setGlobalNotes(e.target.value)}
                placeholder="Délai souhaité, ville de livraison..."
              />
            </FormField>

            <Button type="submit" fullWidth>
              <FileText className="w-4 h-4" />
              Lancer la commande vers le fabricant AYLAL
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-7 space-y-4">
          {orders.length === 0 && (
            <Card className="border-dashed border-slate-300 space-y-2 text-center py-8">
              <p className="font-bold text-slate-900">
                Aucune commande synchronisée pour le moment
              </p>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Passez votre commande sur le catalogue aylal.com ou envoyez une demande de fabrication ci-contre. Une fois livrée, connectez votre compte aylal.com pour importer vos produits dans votre boutique WooCommerce.
              </p>
            </Card>
          )}
          {orders.map((ord) => {
            const totalUnits = ord.items.reduce((s, i) => s + i.totalQty, 0);
            return (
              <Card key={ord.id} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-extrabold text-base text-slate-900">
                        {ord.orderNumber}
                      </span>
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#E6F4F3] text-[#073938]">
                        {STATUS_LABELS[ord.status]}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Commandé sur aylal.com le {formatDate(ord.createdAt)} · {totalUnits} pièces
                    </p>
                  </div>

                  {ord.exWorksTotalMad ? (
                    <div className="text-right">
                      <p className="text-[11px] text-slate-500">Offre Ex-Works validée</p>
                      <p className="text-lg font-extrabold tabular-nums text-[#0E8C8A]">
                        {formatMad(ord.exWorksTotalMad)}
                      </p>
                    </div>
                  ) : (
                    <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-full">
                      Chiffrage Sanaa en cours
                    </span>
                  )}
                </div>

                <div className="space-y-2 rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs">
                  {ord.items.map((it) => (
                    <div key={it.id} className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-slate-900">{it.productName}</span>
                        <span className="text-slate-500 ml-2">
                          {it.colorName} ({it.pantoneRef})
                        </span>
                      </div>
                      <span className="font-mono font-bold tabular-nums text-slate-800">
                        {it.totalQty} pcs
                      </span>
                    </div>
                  ))}
                  {ord.adminNotes && (
                    <p className="text-slate-700 pt-2 border-t border-slate-200">
                      <strong>Direction AYLAL :</strong> {ord.adminNotes}
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-slate-600">
                    <span>Avancement production usine</span>
                    <span className="tabular-nums text-[#0E8C8A]">{ord.productionPercent} %</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-[#0E8C8A]"
                      style={{ width: `${ord.productionPercent}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {ord.status !== 'request' ? (
                    <Button
                      size="sm"
                      onClick={() => handleSyncToStudio(true)}
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Synchroniser & Publier en boutique
                    </Button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-amber-200 bg-amber-50 text-xs font-semibold text-amber-800">
                      Devis en attente (ajout boutique après validation)
                    </span>
                  )}
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleClientAction(ord.id, 'validated')}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Valider récapitulatif
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleClientAction(ord.id, 'sample_requested')}
                  >
                    Échantillon BAT
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleClientAction(ord.id, 'whatsapp')}
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-700" />
                    WhatsApp Sanaa
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
