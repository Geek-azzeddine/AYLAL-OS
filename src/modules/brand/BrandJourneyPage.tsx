import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Building2,
  Check,
  CreditCard,
  ExternalLink,
  Link2,
  MessageSquare,
  PackageCheck,
  PhoneCall,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Wallet,
} from 'lucide-react';
import { AylalConnectButton } from '../../components/AylalConnectButton';
import {
  buildAiLogoPrompt,
  generateAiLogoProposal,
  generateAiVariantFromLogo,
  generateLogoVariantsFromSource,
  ProductIconSvg,
  StorefrontMiniPreview,
} from '../../components/SvgAssets';
import { AlertBanner, Button, Card, Modal, TextInput } from '../../components/ui';
import { WalletModal } from '../../components/WalletModal';
import { useStudio } from '../../context/StudioContext';
import {
  DEMO_LOGO_SRC,
  DOMAIN_TLDS,
  GARMENT_COLORS,
  HOSTING_PLANS,
  LOGO_COLORS,
  PAYMENT_GATEWAY_PRICING,
  STUDIO_THEMES,
} from '../../data/mockData';
import {
  addCustomStoreProduct,
  calculateLaunchTotalMad,
  calculatePaymentSetupMad,
  connectExistingDomain,
  executeStoreLaunch,
  getBrandProject,
  getCatalogProducts,
  getOrdersByUser,
  removeSyncedStoreProduct,
  requestAccountantConsultation,
  requestCustomGatewayQuote,
  spendAiProposalOrVariant,
  syncPurchasedProductsFromAylal,
  updateBrandProject,
  updateSyncedStoreProduct,
} from '../../services';
import { BrandProjectState, ProductShape, StudioTheme } from '../../types';
import { formatDate, formatMad, readFileAsDataUrl, slugBrand } from '../../utils/helpers';
import { navigateTo } from '../../utils/router';

const STEP_META: Array<{ id: number; label: string }> = [
  { id: 1, label: 'Nom & Domaine' },
  { id: 2, label: 'Logo et déclinaisons' },
  { id: 3, label: 'Choisir le thème' },
  { id: 4, label: 'Produits & Catalogue' },
  { id: 5, label: 'Méthodes de paiement' },
  { id: 6, label: 'Hébergement & Lancement' },
  { id: 7, label: 'OMPIC & Comptable' },
];

const RESERVED_NAMES = new Set(['zara', 'nike', 'adidas', 'atlas', 'puma', 'hm', 'defacto', 'lcwaikiki']);

const LAUNCH_TASKS_FULL = [
  'Réserver les noms de domaine et configurer les redirections',
  'Créer l’hébergement',
  'Installer WordPress et WooCommerce',
  'Installer le thème, appliquer logo et couleurs',
  'Importer les produits choisis',
  'Générer les visuels sur mannequins',
  'Rédiger les pages (À propos, CGV, fiches produits)',
  'Relier les moyens de paiement',
  'Tester et mettre en ligne',
];

const LAUNCH_TASKS_STORE_ONLY = [
  'Réserver les noms de domaine et configurer les redirections DNS',
  'Créer l’hébergement managé AYLAL Studio',
  'Installer WordPress, SSL et WooCommerce',
  'Installer le thème, appliquer logo et couleurs de marque',
  'Configurer les pages essentielles (Accueil, À propos, CGV)',
  'Relier les moyens de paiement (CMI / COD)',
  'Mettre la boutique en ligne et préparer la connexion AYLAL Fabric',
];

function hashSlug(s: string): number {
  let x = 7;
  for (let i = 0; i < s.length; i++) {
    x = (x * 31 + s.charCodeAt(i)) >>> 0;
  }
  return x;
}

function isDomainAvailable(name: string, tld: string): boolean {
  if (name === 'ateliernour') return tld !== '.net';
  return !(RESERVED_NAMES.has(name) || hashSlug(name + tld) % (tld === '.com' ? 3 : 5) === 0);
}

export function BrandJourneyPage({
  initialStep,
  initialMannequinId,
}: {
  initialStep?: number;
  initialMannequinId?: number;
}) {
  const { currentUser, refresh } = useStudio();
  const [step, setStep] = useState<number>(initialStep && initialStep >= 1 && initialStep <= 7 ? initialStep : 1);
  const [brandInput, setBrandInput] = useState('');
  const [logoMsg, setLogoMsg] = useState<{ tone: 'info' | 'warning' | 'error'; msg: string } | null>(null);
  const [busyAi, setBusyAi] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [previewTheme, setPreviewTheme] = useState<StudioTheme | null>(null);
  const [themeCategoryFilter, setThemeCategoryFilter] = useState<string>('Tous');
  const [launchProgress, setLaunchProgress] = useState<number | null>(null);
  const [launchError, setLaunchError] = useState<string | null>(null);
  const [domainMode, setDomainMode] = useState<'buy' | 'connect'>('buy');
  const [registrarFilter, setRegistrarFilter] = useState<'all' | 'namecheap' | 'registrarma'>('all');
  const [existingDomainInput, setExistingDomainInput] = useState('');
  const [domainFeedback, setDomainFeedback] = useState<{ tone: 'success' | 'error'; msg: string } | null>(null);
  const [customFormOpen, setCustomFormOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customShape, setCustomShape] = useState<ProductShape>('tee');
  const [customColorName, setCustomColorName] = useState('Noir');
  const [customPrice, setCustomPrice] = useState(280);
  const [customQty, setCustomQty] = useState(50);
  const [customImgSrc, setCustomImgSrc] = useState<string | undefined>(undefined);
  const [customFeedback, setCustomFeedback] = useState<string | null>(null);
  const [consultService, setConsultService] = useState<
    'ompic_only' | 'sarl_ompic' | 'auto_entrepreneur_ompic' | 'full_pack'
  >('sarl_ompic');
  const [consultCity, setConsultCity] = useState('Casablanca');
  const [consultPhone, setConsultPhone] = useState('');
  const [consultNotes, setConsultNotes] = useState('');
  const [consultFeedback, setConsultFeedback] = useState<{ tone: 'success' | 'error'; msg: string } | null>(null);
  const [gwName, setGwName] = useState('');
  const [gwCurrencies, setGwCurrencies] = useState('MAD / EUR / USD');
  const [gwPhone, setGwPhone] = useState('');
  const [gwNotes, setGwNotes] = useState('');
  const [gwFeedback, setGwFeedback] = useState<{ tone: 'success' | 'error'; msg: string } | null>(null);

  const products = getCatalogProducts();
  const project = currentUser ? getBrandProject(currentUser.id) : null;

  useEffect(() => {
    if (project) {
      setBrandInput(project.brandName);
      setConsultCity(project.ompic.consultationCity || currentUser?.city || 'Casablanca');
      setConsultPhone(project.ompic.consultationPhone || currentUser?.phone || '');
      if (project.ompic.consultationService) {
        setConsultService(project.ompic.consultationService);
      }
      if (project.ompic.consultationNotes) {
        setConsultNotes(project.ompic.consultationNotes);
      }
      setGwName(project.moroccoReadiness?.customGateway?.gatewayName || '');
      setGwCurrencies(project.moroccoReadiness?.customGateway?.currencies || 'MAD / EUR / USD');
      setGwPhone(project.moroccoReadiness?.customGateway?.phone || currentUser?.phone || '');
      setGwNotes(project.moroccoReadiness?.customGateway?.notes || '');
    }
  }, [project?.userId]);

  useEffect(() => {
    if (initialStep && initialStep >= 1 && initialStep <= 7) {
      setStep(initialStep);
    }
  }, [initialStep]);

  useEffect(() => {
    if (initialMannequinId && currentUser && project) {
      updateBrandProject(currentUser.id, (curr) => ({
        ...curr,
        sim: { ...curr.sim, manId: initialMannequinId },
      }));
      refresh();
    }
  }, [initialMannequinId]);

  if (!currentUser || !project) return null;

  const userOrders = getOrdersByUser(currentUser.id);
  const hasAylalFabric =
    currentUser.clientTier === 'aylal_client' ||
    userOrders.length > 0 ||
    (project.syncedProducts || []).some((sp) => sp.source !== 'custom');

  const visibleSteps = STEP_META;
  const visibleStepIds = visibleSteps.map((s) => s.id);
  const activeStep = visibleStepIds.includes(step) ? step : visibleStepIds[0];
  const activeStepPos = visibleStepIds.indexOf(activeStep) + 1;
  const totalStepsCount = visibleSteps.length;
  const launchTasks = hasAylalFabric ? LAUNCH_TASKS_FULL : LAUNCH_TASKS_STORE_ONLY;

  const updateProject = (updater: (curr: BrandProjectState) => BrandProjectState) => {
    updateBrandProject(currentUser.id, updater);
    refresh();
  };

  const isStepDone = (n: number): boolean => {
    if (n === 1) return project.domains.length > 0;
    if (n === 2) return project.selectedLogoIndex >= 0 && project.logos.length > 0;
    if (n === 3) return Boolean(project.themeId);
    if (n === 4) {
      return (
        project.selectedProductIds.length > 0 ||
        (project.syncedProducts || []).length > 0 ||
        project.sim.saved.length > 0
      );
    }
    if (n === 5) {
      return Boolean(
        project.moroccoReadiness?.codEnabled ||
          project.moroccoReadiness?.cmiEnabled ||
          project.moroccoReadiness?.stripeEnabled ||
          project.moroccoReadiness?.customGateway?.requested
      );
    }
    if (n === 6) return Boolean(project.launch?.finished);
    if (n === 7) return Boolean(project.ompic.consultationRequested || project.ompic.status === 'done');
    return false;
  };

  const slug = slugBrand(project.brandName);
  const selectedLogo =
    project.selectedLogoIndex >= 0 ? project.logos[project.selectedLogoIndex] : project.logos[0] || null;
  const selectedProducts = project.selectedProductIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const aiCostLabel =
    currentUser.freeAiRemaining > 0
      ? `Offerte (${currentUser.freeAiRemaining} restante${currentUser.freeAiRemaining > 1 ? 's' : ''})`
      : '5 MAD';

  const handleUploadLogo = async (file: File | undefined) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/svg+xml'].includes(file.type)) {
      setLogoMsg({ tone: 'error', msg: 'Format non pris en charge. Utilisez PNG, SVG ou JPG.' });
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setLogoMsg({ tone: 'error', msg: 'Fichier trop lourd (15 Mo maximum).' });
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const { variants, bgCleaned } = await generateLogoVariantsFromSource(dataUrl);
      updateProject((curr) => {
        const genOnly = curr.logos.filter((l) => l.kind === 'gen');
        const combined = [...genOnly, ...variants];
        return {
          ...curr,
          logos: combined,
          selectedLogoIndex: genOnly.length,
          sim: { ...curr.sim, logoSrc: null },
        };
      });
      setLogoMsg({
        tone: file.type === 'image/jpeg' ? 'warning' : 'info',
        msg:
          file.type === 'image/jpeg'
            ? 'JPG converti : fond blanc supprimé automatiquement. Un PNG transparent donne un résultat plus net.'
            : bgCleaned
              ? 'Logo chargé et fond blanc nettoyé automatiquement.'
              : 'Logo chargé avec 6 déclinaisons prêtes pour vos vêtements.',
      });
    } catch {
      setLogoMsg({ tone: 'error', msg: 'Impossible de lire cette image.' });
    }
  };

  const handleGenerateAiVariant = async (kind: 'icon' | 'horiz' | 'emb') => {
    const baseLogo = project.logos.find((l) => l.kind === 'up') || selectedLogo;
    if (!baseLogo || busyAi) return;

    const charge = spendAiProposalOrVariant(currentUser.id);
    if (!charge.ok) {
      setLogoMsg({ tone: 'warning', msg: charge.error || 'Rechargez votre portefeuille.' });
      setWalletOpen(true);
      return;
    }
    refresh();
    setBusyAi(true);
    setTimeout(async () => {
      try {
        const variant = await generateAiVariantFromLogo(
          baseLogo.src,
          project.brandName,
          kind,
          baseLogo.c1 || '#1F2A4D'
        );
        updateProject((curr) => ({
          ...curr,
          logos: [...curr.logos, variant],
          selectedLogoIndex: curr.logos.length,
        }));
        setLogoMsg({ tone: 'info', msg: `Déclinaison IA « ${variant.label} » générée.` });
      } finally {
        setBusyAi(false);
      }
    }, 550);
  };

  const handleGenerateAiLogo = () => {
    if (busyAi) return;
    const charge = spendAiProposalOrVariant(currentUser.id);
    if (!charge.ok) {
      setLogoMsg({ tone: 'warning', msg: charge.error || 'Rechargez votre portefeuille.' });
      setWalletOpen(true);
      return;
    }
    refresh();
    setBusyAi(true);
    setTimeout(() => {
      const genCount = project.logos.filter((l) => l.kind === 'gen').length + 1;
      const proposal = generateAiLogoProposal(
        {
          brandName: project.brandName,
          style: project.logoForm.style,
          symbol: project.logoForm.symbol,
          c1: project.logoForm.c1,
          c2: project.logoForm.c2,
        },
        project.logos.length,
        genCount
      );
      updateProject((curr) => ({
        ...curr,
        logos: [...curr.logos, proposal],
        selectedLogoIndex: curr.logos.length,
        sim: { ...curr.sim, logoSrc: null },
      }));
      setBusyAi(false);
    }, 550);
  };

  const handleLaunchStore = () => {
    setLaunchError(null);
    const res = executeStoreLaunch(currentUser.id);
    if (!res.ok) {
      setLaunchError(res.error || 'Impossible de lancer la boutique.');
      return;
    }
    setLaunchProgress(0);
    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 1;
      setLaunchProgress(idx);
      if (idx >= launchTasks.length) {
        window.clearInterval(timer);
        refresh();
      }
    }, 450);
  };

  const completedStepsCount = visibleSteps.filter((s) => isStepDone(s.id)).length;
  const completionPct = totalStepsCount > 0 ? Math.round((completedStepsCount / totalStepsCount) * 100) : 0;
  const primaryDomainObj = project.domains.find((d) => d.isPrimary) || project.domains[0] || null;
  const chosenThemeObj = STUDIO_THEMES.find((t) => t.id === project.themeId) || null;
  const chosenHostingObj = HOSTING_PLANS.find((p) => p.id === project.hostingPlanId) || null;
  const activeStepMeta = visibleSteps.find((s) => s.id === activeStep) || visibleSteps[0];

  const getStepSummary = (n: number): string => {
    if (n === 1) {
      if (!primaryDomainObj) return 'Namecheap / Registrar.ma';
      return project.domains.length > 1
        ? `${primaryDomainObj.name}${primaryDomainObj.tld} (+${project.domains.length - 1})`
        : `${primaryDomainObj.name}${primaryDomainObj.tld}`;
    }
    if (n === 2) return selectedLogo ? selectedLogo.label : 'Aucun logo sélectionné';
    if (n === 3) return chosenThemeObj ? chosenThemeObj.name : 'À sélectionner';
    if (n === 4) {
      const count = (project.syncedProducts || []).length || project.selectedProductIds.length;
      if (count > 0) return `${count} article${count > 1 ? 's' : ''} prêt${count > 1 ? 's' : ''}`;
      if (project.sim.saved.length > 0) return `${project.sim.saved.length} visuel(s) mannequin`;
      return 'Sync AYLAL ou produits propres';
    }
    if (n === 5) {
      const setup = calculatePaymentSetupMad(project);
      if (setup.isBundle) return `Pack COD + CMI + Stripe · ${formatMad(setup.priceMad)}`;
      if (project.moroccoReadiness?.cmiEnabled) return `COD + CMI · ${formatMad(setup.priceMad)}`;
      if (project.moroccoReadiness?.stripeEnabled) return `COD + Stripe · ${formatMad(setup.priceMad)}`;
      return project.moroccoReadiness?.customGateway?.requested
        ? `COD inclus + Devis ${project.moroccoReadiness.customGateway.gatewayName}`
        : 'COD inclus (0 MAD)';
    }
    if (n === 6) {
      if (project.launch?.finished) return 'Boutique en ligne';
      return chosenHostingObj ? `${chosenHostingObj.name} · ${formatMad(chosenHostingObj.priceMad)}/m` : 'Hébergement & lancement';
    }
    if (n === 7) {
      if (project.ompic.consultationRequested) {
        return `Cabinet · ${project.ompic.consultationRef || 'En cours'}`;
      }
      if (project.ompic.status === 'done') return 'Marque enregistrée';
      return project.ompic.searched ? 'Recherche validée · Consulter' : 'OMPIC & Cabinet comptable';
    }
    return '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3.5">
          {selectedLogo?.src && (
            <div
              className="w-12 h-12 rounded-xl border border-slate-200 p-1.5 flex items-center justify-center shrink-0"
              style={{ backgroundColor: selectedLogo.bg || '#F8FAFC' }}
            >
              <img
                src={selectedLogo.src}
                alt={project.brandName}
                className="max-w-full max-h-full object-contain"
              />
            </div>
          )}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#0E8C8A]">
              {hasAylalFabric
                ? `AYLAL Studio de marque · Parcours ${totalStepsCount} étapes`
                : `AYLAL Studio · Domaine, hébergement & boutique (${totalStepsCount} étapes)`}
            </p>
            <div className="flex flex-wrap items-baseline gap-2.5 mt-0.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {project.brandName}
              </h1>
              {primaryDomainObj && (
                <span className="text-xs font-mono font-semibold text-slate-500">
                  · {primaryDomainObj.name}
                  {primaryDomainObj.tld}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setWalletOpen(true)}>
            <Wallet className="w-3.5 h-3.5 text-[#0E8C8A]" />
            <span className="tabular-nums">{formatMad(currentUser.walletMad)}</span>
          </Button>
          {hasAylalFabric && (
            <Button variant="secondary" size="sm" onClick={() => navigateTo('/models')}>
              Bibliothèque mannequins
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={() => navigateTo('/orders')}>
            {hasAylalFabric ? 'Demander un devis Sanaa' : 'Connecter à aylal.com Fabric'}
          </Button>
        </div>
      </div>

      {/* Studio completion strip */}
      <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-900">
              Progression du lancement
            </span>
            <span className="text-slate-500">
              · Étape {activeStepPos} sur {totalStepsCount} : <strong className="text-slate-800">{activeStepMeta.label}</strong>
            </span>
          </div>
          <span className="font-mono font-bold tabular-nums text-[#0E8C8A]">
            {completedStepsCount}/{totalStepsCount} validées ({completionPct} %)
          </span>
        </div>
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${totalStepsCount}, minmax(0, 1fr))` }}>
          {visibleSteps.map((sMeta, idx) => {
            const done = isStepDone(sMeta.id);
            const active = activeStep === sMeta.id;
            const summary = getStepSummary(sMeta.id);
            return (
              <button
                key={sMeta.id}
                type="button"
                title={`${sMeta.label}${summary ? ` — ${summary}` : ''}`}
                onClick={() => setStep(sMeta.id)}
                className="group text-left cursor-pointer focus:outline-none"
              >
                <div
                  className={`h-2 rounded-sm transition-colors ${
                    active
                      ? 'bg-[#0E8C8A]'
                      : done
                        ? 'bg-emerald-500'
                        : 'bg-slate-200 group-hover:bg-slate-300'
                  }`}
                />
                <span
                  className={`hidden md:block text-[10px] mt-1.5 truncate ${
                    active
                      ? 'font-bold text-[#073938]'
                      : done
                        ? 'font-semibold text-emerald-700'
                        : 'text-slate-500 group-hover:text-slate-800'
                  }`}
                >
                  {idx + 1}. {sMeta.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-5 min-w-0">
          {/* STEP 1 */}
          {activeStep === 1 && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Étape {activeStepPos} sur {totalStepsCount}
                </p>
                <h2 className="text-2xl font-extrabold text-slate-900">
                  Nommer sa marque et réserver ses domaines
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Vérifiez la disponibilité de votre nom et réservez un ou plusieurs domaines ici, sans quitter AYLAL Studio.
                </p>
              </div>

              <Card className="space-y-3">
                <label htmlFor="brand-name-inp" className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Nom de votre marque
                </label>
                <div className="flex flex-wrap gap-2">
                  <TextInput
                    id="brand-name-inp"
                    maxLength={30}
                    value={brandInput}
                    onChange={(e) => setBrandInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && brandInput.trim()) {
                        updateProject((curr) => ({ ...curr, brandName: brandInput.trim() }));
                      }
                    }}
                    className="flex-1 min-w-[200px]"
                  />
                  <Button
                    onClick={() => {
                      if (brandInput.trim()) {
                        updateProject((curr) => ({ ...curr, brandName: brandInput.trim() }));
                      }
                    }}
                  >
                    Vérifier
                  </Button>
                </div>
                <p className="text-xs text-slate-500">
                  Dans l’adresse du site : lettres et chiffres, sans accents ni espaces (ex.{' '}
                  <span className="font-mono font-semibold">{slug || 'marque'}</span>).
                </p>
              </Card>

              {project.domains.length > 0 && (
                <Card className="space-y-3">
                  <h3 className="text-base font-bold text-slate-900">
                    Vos domaines ({project.domains.length})
                  </h3>
                  <div className="space-y-2">
                    {project.domains.map((dom, idx) => (
                      <div
                        key={`${dom.name}${dom.tld}`}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-sm text-slate-900">
                              {dom.name}
                              {dom.tld}
                            </p>
                            {dom.connectionType === 'connected' && (
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-sky-50 text-sky-700">
                                Existant · DNS vérifié
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">
                            {dom.isPrimary
                              ? 'Domaine principal : affiche votre boutique'
                              : `Redirige vers ${
                                  (project.domains.find((d) => d.isPrimary) || project.domains[0]).name
                                }${
                                  (project.domains.find((d) => d.isPrimary) || project.domains[0]).tld
                                }`}
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                          {dom.isPrimary ? (
                            <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700">
                              Principal
                            </span>
                          ) : (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() =>
                                updateProject((curr) => ({
                                  ...curr,
                                  domains: curr.domains.map((d, i) => ({
                                    ...d,
                                    isPrimary: i === idx,
                                  })),
                                }))
                              }
                            >
                              Définir comme principal
                            </Button>
                          )}
                          <span className="text-sm font-bold tabular-nums text-slate-900">
                            {dom.connectionType === 'connected' ? 'Connecté (0 MAD)' : `${formatMad(dom.priceMad)} / an`}
                          </span>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              updateProject((curr) => {
                                const next = curr.domains.filter((_, i) => i !== idx);
                                if (next.length && !next.some((d) => d.isPrimary)) {
                                  next[0] = { ...next[0], isPrimary: true };
                                }
                                return { ...curr, domains: next };
                              })
                            }
                          >
                            Retirer
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              <div className="inline-flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setDomainMode('buy')}
                  className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    domainMode === 'buy'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Rechercher & acheter un nouveau domaine
                </button>
                <button
                  type="button"
                  onClick={() => setDomainMode('connect')}
                  className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 transition-colors ${
                    domainMode === 'connect'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5 text-[#0E8C8A]" />
                  Connecter un domaine existant
                </button>
              </div>

              {domainMode === 'connect' ? (
                <Card className="space-y-3">
                  <h3 className="text-base font-bold text-slate-900">
                    Connecter votre domaine existant
                  </h3>
                  <p className="text-xs text-slate-600">
                    Vous possédez déjà un nom de domaine (.ma, .com, .shop…) ? Reliez-le gratuitement à votre boutique WooCommerce AYLAL Studio.
                  </p>
                  {domainFeedback && (
                    <AlertBanner
                      tone={domainFeedback.tone}
                      message={domainFeedback.msg}
                      onClose={() => setDomainFeedback(null)}
                    />
                  )}
                  <div className="flex flex-wrap gap-2">
                    <TextInput
                      value={existingDomainInput}
                      onChange={(e) => setExistingDomainInput(e.target.value)}
                      placeholder="ex. maboutique.ma"
                      className="flex-1 min-w-[220px]"
                    />
                    <Button
                      onClick={() => {
                        const res = connectExistingDomain(currentUser.id, existingDomainInput, true);
                        if (!res.ok) {
                          setDomainFeedback({ tone: 'error', msg: res.error || 'Domaine invalide.' });
                          return;
                        }
                        refresh();
                        setExistingDomainInput('');
                        setDomainFeedback({
                          tone: 'success',
                          msg: `Domaine ${res.data?.domain} connecté et défini comme domaine principal (DNS A: 185.148.10.24 vérifié).`,
                        });
                      }}
                    >
                      Connecter & vérifier DNS
                    </Button>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600 space-y-1">
                    <p className="font-semibold text-slate-800">Enregistrements DNS à pointer chez votre registrar :</p>
                    <p className="font-mono">Type A · @ → 185.148.10.24 &nbsp;|&nbsp; CNAME · www → edge.studio.aylal.com</p>
                  </div>
                </Card>
              ) : (
                slug && (
                  <Card className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          Disponibilité pour « {slug} » via Namecheap & Registrar.ma
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Extensions internationales via <strong>Namecheap</strong> et extensions marocaines (.ma / .co.ma) via <strong>Registrar.ma</strong>.
                        </p>
                      </div>
                      <div className="inline-flex p-1 bg-slate-100 rounded-xl text-xs font-semibold">
                        {(
                          [
                            ['all', 'Tous'],
                            ['namecheap', 'Namecheap'],
                            ['registrarma', 'Registrar.ma (Maroc)'],
                          ] as const
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setRegistrarFilter(val)}
                            className={`px-3 py-1 rounded-lg cursor-pointer transition-colors ${
                              registrarFilter === val
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-2">
                      {DOMAIN_TLDS.filter(
                        (t) => registrarFilter === 'all' || t.registrar === registrarFilter
                      ).map((t) => {
                        const avail = isDomainAvailable(slug, t.tld);
                        const chosen = project.domains.some((d) => d.name === slug && d.tld === t.tld);
                        const registrarUrl =
                          t.registrar === 'registrarma'
                            ? `https://www.registrar.ma/?domain=${encodeURIComponent(slug + t.tld)}`
                            : `https://www.namecheap.com/domains/registration/results/?domain=${encodeURIComponent(slug + t.tld)}`;

                        return (
                          <div
                            key={t.tld}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3"
                          >
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-bold text-sm text-slate-900">
                                  {slug}
                                  {t.tld}
                                </p>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                    t.registrar === 'registrarma'
                                      ? 'bg-emerald-50 text-emerald-800'
                                      : 'bg-sky-50 text-sky-800'
                                  }`}
                                >
                                  {t.registrarLabel}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500">{t.noteFr}</p>
                            </div>
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span
                                className={`text-xs font-bold px-2.5 py-0.5 rounded-md ${
                                  avail
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-red-50 text-red-700'
                                }`}
                              >
                                {avail ? 'Disponible' : 'Déjà pris'}
                              </span>
                              <span className="text-sm font-bold tabular-nums">
                                {formatMad(t.priceMad)} / an
                              </span>
                              <a
                                href={registrarUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                {t.registrarLabel}
                                <ExternalLink className="w-3 h-3 text-[#0E8C8A]" />
                              </a>
                              <Button
                                size="sm"
                                variant={chosen ? 'primary' : 'secondary'}
                                disabled={!avail}
                                onClick={() =>
                                  updateProject((curr) => {
                                    const exists = curr.domains.some(
                                      (d) => d.name === slug && d.tld === t.tld
                                    );
                                    if (exists) {
                                      const filtered = curr.domains.filter(
                                        (d) => !(d.name === slug && d.tld === t.tld)
                                      );
                                      if (filtered.length && !filtered.some((d) => d.isPrimary)) {
                                        filtered[0] = { ...filtered[0], isPrimary: true };
                                      }
                                      return { ...curr, domains: filtered };
                                    }
                                    return {
                                      ...curr,
                                      domains: [
                                        ...curr.domains,
                                        {
                                          name: slug,
                                          tld: t.tld,
                                          priceMad: t.priceMad,
                                          isPrimary: curr.domains.length === 0,
                                          registrar: t.registrar,
                                        },
                                      ],
                                    };
                                  })
                                }
                              >
                                {chosen ? 'Choisi ✓' : 'Choisir'}
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                )
              )}

              {slug && (
                <Card className="space-y-2.5">
                  <h3 className="text-sm font-bold text-slate-900">Variantes possibles</h3>
                  <div className="flex flex-wrap gap-2">
                    {['studio', 'wear', 'maroc', 'officiel'].map((suffix) => (
                      <button
                        key={suffix}
                        type="button"
                        onClick={() => {
                          const next = `${slug}${suffix}`;
                          setBrandInput(next);
                          updateProject((curr) => ({ ...curr, brandName: next }));
                        }}
                        className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:border-[#0E8C8A] cursor-pointer"
                      >
                        {slug}
                        {suffix}
                      </button>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          )}

          {/* STEP 2 : LOGO */}
          {activeStep === 2 && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Étape {activeStepPos} sur {totalStepsCount}
                </p>
                <h2 className="text-2xl font-extrabold text-slate-900">
                  Votre logo et ses déclinaisons
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Déposez votre logo ou créez-le avec l’IA : ses déclinaisons broderie, étiquette et boutique sont préparées instantanément.
                </p>
              </div>

              <div className="inline-flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => updateProject((curr) => ({ ...curr, logoTab: 'up' }))}
                  className={`min-h-[38px] px-4 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                    project.logoTab === 'up'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  J’ai déjà un logo
                </button>
                <button
                  type="button"
                  onClick={() => updateProject((curr) => ({ ...curr, logoTab: 'gen' }))}
                  className={`min-h-[38px] px-4 rounded-lg text-sm font-semibold cursor-pointer transition-colors ${
                    project.logoTab === 'gen'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Je n’ai pas de logo : le créer avec l’IA
                </button>
              </div>

              {logoMsg && (
                <AlertBanner
                  tone={logoMsg.tone}
                  message={logoMsg.msg}
                  onClose={() => setLogoMsg(null)}
                />
              )}

              {project.logoTab === 'up' ? (
                <>
                  <Card className="space-y-3">
                    <h3 className="text-base font-bold text-slate-900">Déposez votre logo</h3>
                    <label className="block border-2 border-dashed border-[#0E8C8A]/45 bg-[#E6F4F3]/35 hover:bg-[#E6F4F3]/60 rounded-2xl p-6 text-center cursor-pointer transition-colors">
                      <input
                        type="file"
                        accept="image/png,image/svg+xml,image/jpeg"
                        className="sr-only"
                        onChange={(e) => {
                          handleUploadLogo(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                      <Upload className="w-6 h-6 text-[#0E8C8A] mx-auto mb-1.5" />
                      <span className="block font-bold text-slate-900">Déposez votre logo ici</span>
                      <span className="block text-xs text-slate-600 mt-1">
                        PNG ou SVG transparent conseillé. Un JPG est accepté : son fond blanc est supprimé automatiquement.
                      </span>
                    </label>
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          const { variants } = await generateLogoVariantsFromSource(DEMO_LOGO_SRC);
                          updateProject((curr) => ({
                            ...curr,
                            logos: [...curr.logos.filter((l) => l.kind === 'gen'), ...variants],
                            selectedLogoIndex: curr.logos.filter((l) => l.kind === 'gen').length,
                          }));
                          setLogoMsg({
                            tone: 'info',
                            msg: '6 déclinaisons instantanées générées depuis le logo exemple.',
                          });
                        }}
                      >
                        Régénérer les 6 déclinaisons
                      </Button>
                    </div>
                  </Card>

                  <Card className="space-y-3">
                    <h3 className="text-base font-bold text-slate-900">Déclinaisons de votre logo</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {project.logos
                        .map((logo, idx) => ({ logo, idx }))
                        .filter(({ logo }) => logo.kind !== 'gen')
                        .map(({ logo, idx }) => {
                          const selected = project.selectedLogoIndex === idx;
                          return (
                            <div
                              key={logo.id}
                              className={`rounded-xl border p-2.5 text-center space-y-2 ${
                                selected
                                  ? 'border-[#0E8C8A] ring-2 ring-[#0E8C8A]/20 bg-[#E6F4F3]/25'
                                  : 'border-slate-200 bg-white'
                              }`}
                            >
                              <div
                                className="aspect-square rounded-lg flex items-center justify-center p-2"
                                style={{ backgroundColor: logo.bg || '#F4F6F8' }}
                              >
                                <img
                                  src={logo.src}
                                  alt={logo.label}
                                  className="max-w-full max-h-full object-contain"
                                />
                              </div>
                              <p className="text-xs font-bold text-slate-900 truncate">{logo.label}</p>
                              <Button
                                size="sm"
                                fullWidth
                                variant={selected ? 'primary' : 'secondary'}
                                onClick={() =>
                                  updateProject((curr) => ({
                                    ...curr,
                                    selectedLogoIndex: idx,
                                    sim: { ...curr.sim, logoSrc: null },
                                  }))
                                }
                              >
                                {selected ? 'Utilisé ✓' : 'Utiliser'}
                              </Button>
                            </div>
                          );
                        })}
                    </div>
                  </Card>

                  <Card className="space-y-3">
                    <h3 className="text-base font-bold text-slate-900">Déclinaisons par IA</h3>
                    <p className="text-xs text-slate-600">
                      Adaptées à l’étiquette tissée, à la broderie ou au format horizontal. Coût :{' '}
                      <strong>{aiCostLabel}</strong>.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busyAi}
                        onClick={() => handleGenerateAiVariant('icon')}
                      >
                        Icône seule
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busyAi}
                        onClick={() => handleGenerateAiVariant('horiz')}
                      >
                        Version horizontale
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busyAi}
                        onClick={() => handleGenerateAiVariant('emb')}
                      >
                        Broderie simplifiée
                      </Button>
                    </div>
                  </Card>
                </>
              ) : (
                <>
                  <Card className="space-y-4">
                    <h3 className="text-base font-bold text-slate-900">Brief de création IA</h3>

                    <div className="space-y-1.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Univers vestimentaire
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {['Streetwear', 'Sportswear', 'Casual', 'Élégant', 'Enfant', 'Club et équipe'].map(
                          (g) => (
                            <button
                              key={g}
                              type="button"
                              onClick={() =>
                                updateProject((curr) => ({
                                  ...curr,
                                  logoForm: { ...curr.logoForm, garment: g },
                                }))
                              }
                              className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                                project.logoForm.garment === g
                                  ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                                  : 'border-slate-300 bg-white text-slate-700'
                              }`}
                            >
                              {g}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Style du logo
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {(
                          [
                            ['monogramme', 'Monogramme'],
                            ['emblème', 'Emblème'],
                            ['minimaliste', 'Minimaliste'],
                            ['typographique', 'Typographique'],
                            ['géométrique', 'Géométrique'],
                          ] as const
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() =>
                              updateProject((curr) => ({
                                ...curr,
                                logoForm: { ...curr.logoForm, style: val },
                              }))
                            }
                            className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                              project.logoForm.style === val
                                ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                                : 'border-slate-300 bg-white text-slate-700'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Symbole</p>
                      <div className="flex flex-wrap gap-2">
                        {(
                          [
                            ['lettre', 'Initiale'],
                            ['soleil', 'Soleil'],
                            ['montagne', 'Montagne'],
                            ['arche', 'Arche'],
                            ['etoile', 'Étoile'],
                            ['couronne', 'Couronne'],
                          ] as const
                        ).map(([val, label]) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() =>
                              updateProject((curr) => ({
                                ...curr,
                                logoForm: { ...curr.logoForm, symbol: val },
                              }))
                            }
                            className={`px-3.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                              project.logoForm.symbol === val
                                ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                                : 'border-slate-300 bg-white text-slate-700'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Couleur principale
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {LOGO_COLORS.map((c) => (
                            <button
                              key={c.name}
                              type="button"
                              title={c.name}
                              onClick={() =>
                                updateProject((curr) => ({
                                  ...curr,
                                  logoForm: { ...curr.logoForm, c1: c.hex },
                                }))
                              }
                              className={`w-8 h-8 rounded-full border-2 border-white cursor-pointer ${
                                project.logoForm.c1 === c.hex
                                  ? 'ring-2 ring-[#0E8C8A]'
                                  : 'ring-1 ring-slate-300'
                              }`}
                              style={{ backgroundColor: c.hex }}
                            />
                          ))}
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Couleur secondaire
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {LOGO_COLORS.map((c) => (
                            <button
                              key={c.name}
                              type="button"
                              title={c.name}
                              onClick={() =>
                                updateProject((curr) => ({
                                  ...curr,
                                  logoForm: { ...curr.logoForm, c2: c.hex },
                                }))
                              }
                              className={`w-8 h-8 rounded-full border-2 border-white cursor-pointer ${
                                project.logoForm.c2 === c.hex
                                  ? 'ring-2 ring-[#0E8C8A]'
                                  : 'ring-1 ring-slate-300'
                              }`}
                              style={{ backgroundColor: c.hex }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                        Détail facultatif
                      </label>
                      <TextInput
                        value={project.logoForm.extra}
                        onChange={(e) =>
                          updateProject((curr) => ({
                            ...curr,
                            logoForm: { ...curr.logoForm, extra: e.target.value },
                          }))
                        }
                        placeholder="ex. un motif inspiré du zellige"
                      />
                    </div>

                    <details className="text-xs">
                      <summary className="cursor-pointer font-semibold text-[#0E8C8A]">
                        Voir la demande envoyée à l’IA
                      </summary>
                      <p className="mt-2 rounded-xl bg-slate-50 border border-slate-200 p-3 text-slate-600 font-mono">
                        {buildAiLogoPrompt(project.brandName, project.logoForm)}
                      </p>
                    </details>

                    <Button disabled={busyAi} onClick={handleGenerateAiLogo}>
                      <Sparkles className="w-4 h-4" />
                      {busyAi
                        ? 'Génération en cours…'
                        : `Générer une proposition · ${aiCostLabel}`}
                    </Button>
                  </Card>

                  <Card className="space-y-3">
                    <h3 className="text-base font-bold text-slate-900">
                      Vos propositions ({project.logos.filter((l) => l.kind === 'gen').length})
                    </h3>
                    {project.logos.filter((l) => l.kind === 'gen').length === 0 ? (
                      <p className="text-sm text-slate-500">
                        Aucune proposition pour l’instant. Touchez « Générer une proposition ».
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {project.logos
                          .map((logo, idx) => ({ logo, idx }))
                          .filter(({ logo }) => logo.kind === 'gen')
                          .map(({ logo, idx }) => {
                            const selected = project.selectedLogoIndex === idx;
                            return (
                              <div
                                key={logo.id}
                                className={`rounded-xl border p-3 text-center space-y-2 ${
                                  selected ? 'border-[#0E8C8A] ring-2 ring-[#0E8C8A]/20' : 'border-slate-200'
                                }`}
                              >
                                <img
                                  src={logo.src}
                                  alt={logo.label}
                                  className="w-full aspect-square object-contain rounded-lg bg-slate-50 p-2"
                                />
                                <p className="text-xs font-bold text-slate-900">{logo.label}</p>
                                <Button
                                  size="sm"
                                  fullWidth
                                  variant={selected ? 'primary' : 'secondary'}
                                  onClick={() =>
                                    updateProject((curr) => ({
                                      ...curr,
                                      selectedLogoIndex: idx,
                                      sim: { ...curr.sim, logoSrc: null },
                                    }))
                                  }
                                >
                                  {selected ? 'Utilisé ✓' : 'Utiliser'}
                                </Button>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </Card>
                </>
              )}
            </div>
          )}

          {/* STEP 4 : PRODUITS & CATALOGUE (after template selection) */}
          {activeStep === 4 && (() => {
            const synced = project.syncedProducts || [];
            const isAylalClient = currentUser.clientTier === 'aylal_client';
            return (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Étape {activeStepPos} sur {totalStepsCount}
                  </p>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    Synchroniser vos achats aylal.com & Choisir les produits
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Importez vos commandes usine depuis aylal.com ou ajoutez vos propres produits pour lancer votre boutique SaaS, que vous produisiez déjà chez AYLAL ou non.
                  </p>
                </div>

                {/* Pathway A: AYLAL Client Sync OR Discover aylal.com manufacturing CTA */}
                <Card className="border-[#0E8C8A]/35 bg-[#E6F4F3]/35 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-bold text-[#073938]">
                          Produits commandés sur aylal.com ({synced.filter((s) => s.source !== 'custom').length})
                        </h3>
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md ${
                            isAylalClient
                              ? 'bg-[#073938] text-[#E8A33D]'
                              : 'bg-white border border-slate-200 text-slate-700'
                          }`}
                        >
                          {isAylalClient ? 'Client Usine AYLAL · Avantages actifs' : 'Compte Studio SaaS'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {project.lastAylalSyncAt
                          ? `Dernière synchronisation : ${formatDate(project.lastAylalSyncAt)}`
                          : 'Synchronisez vos commandes usine aylal.com ou importez vos propres articles.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {hasAylalFabric ? (
                        <Button
                          size="sm"
                          onClick={() => {
                            syncPurchasedProductsFromAylal(currentUser.id);
                            refresh();
                          }}
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Synchroniser depuis aylal.com
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="saffron"
                          onClick={() => navigateTo('/orders')}
                        >
                          Commander sur AYLAL
                        </Button>
                      )}
                    </div>
                  </div>

                  {/* CTA for non-AYLAL clients to discover textile manufacturing on aylal.com */}
                  {(!isAylalClient || synced.filter((s) => s.source !== 'custom').length === 0) && (
                    <div className="rounded-xl bg-white border border-[#0E8C8A]/25 p-4 flex flex-wrap items-center justify-between gap-4">
                      <div className="space-y-1 max-w-xl">
                        <p className="text-xs font-bold uppercase tracking-wider text-[#0E8C8A]">
                          Vous fabriquez déjà ou cherchez un fabricant ?
                        </p>
                        <p className="text-sm font-bold text-slate-900">
                          Découvrez la fabrication textile sur-mesure sur aylal.com
                        </p>
                        <p className="text-xs text-slate-600">
                          Les clients produisant avec AYLAL débloquent : <strong>commission Ads réduite (5 % au lieu de 12 %)</strong>, <strong>Outils Photo IA illimités</strong>, <strong>-15 % sur les packs tokens</strong> et <strong>+50 tokens offerts</strong>.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <a
                          href="https://aylal.com"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 hover:bg-slate-50"
                        >
                          Découvrir aylal.com
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <Button size="sm" variant="saffron" onClick={() => navigateTo('/orders')}>
                          Commander une production AYLAL
                        </Button>
                      </div>
                    </div>
                  )}

                  {synced.length > 0 && (
                    <div className="space-y-2">
                      {synced.map((sp) => (
                        <div
                          key={sp.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white border border-slate-200 p-3 text-xs"
                        >
                          <div className="flex items-center gap-3">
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
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold text-sm text-slate-900">{sp.productName}</span>
                                <span
                                  className={`font-mono font-bold px-2 py-0.5 rounded-md ${
                                    sp.source === 'custom'
                                      ? 'bg-indigo-50 text-indigo-700'
                                      : 'bg-[#E6F4F3] text-[#073938]'
                                  }`}
                                >
                                  {sp.source === 'custom' ? 'Import perso' : sp.orderNumber}
                                </span>
                              </div>
                              <p className="text-slate-500 mt-0.5">
                                Couleur : <strong>{sp.colorName}</strong> · Stock :{' '}
                                <strong className="tabular-nums">{sp.totalQty} pcs</strong>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 flex-wrap">
                            <label className="flex items-center gap-1.5 text-slate-600 font-semibold">
                              <span>Prix boutique :</span>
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
                              className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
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
                                title="Supprimer ce produit importé"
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

                {/* Pathway B: Own products without AYLAL manufacturing */}
                <Card className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Sans commande usine AYLAL
                      </p>
                      <h3 className="text-base font-bold text-slate-900">
                        Ajouter vos propres produits en boutique
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Pas encore prêt à lancer une production avec notre usine ? Importez vos articles ici, et testez vos visuels dans le menu Casting & Bibliothèque IA.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant={customFormOpen ? 'primary' : 'secondary'}
                        onClick={() => setCustomFormOpen((v) => !v)}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {customFormOpen ? 'Masquer le formulaire' : 'Ajouter un produit'}
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => navigateTo('/models')}
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#0E8C8A]" />
                        Casting & Bibliothèque IA
                      </Button>
                    </div>
                  </div>

                  {customFormOpen && (
                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-slate-900">
                          Ajouter / Importer votre propre produit en boutique
                        </h4>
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
                            placeholder="ex. Veste Sahara Édition Limitée"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-xs font-semibold text-slate-600">Catégorie / Coupe</span>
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
                            <option value="pants">Pantalon / Jogging</option>
                            <option value="short">Short</option>
                          </select>
                        </label>
                        <label className="block space-y-1">
                          <span className="text-xs font-semibold text-slate-600">Couleur principale</span>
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
                          <span className="text-xs font-semibold text-slate-600">Prix de vente (MAD)</span>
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
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer hover:bg-slate-100 w-full justify-center">
                              <Upload className="w-3.5 h-3.5 text-[#0E8C8A]" />
                              {customImgSrc ? 'Photo chargée ✓' : 'Choisir PNG / JPG'}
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
                                  // ignore read failure
                                }
                              }}
                            />
                          </div>
                        </label>
                      </div>

                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            if (!customName.trim()) {
                              setCustomFeedback('Indiquez le nom du produit.');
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
                            setCustomFeedback('Produit personnel ajouté à votre boutique WooCommerce.');
                            setCustomFormOpen(false);
                          }}
                        >
                          Ajouter à ma boutique
                        </Button>
                      </div>
                    </div>
                  )}

                  {customFeedback && (
                    <AlertBanner
                      tone="success"
                      message={customFeedback}
                      onClose={() => setCustomFeedback(null)}
                    />
                  )}
                </Card>
              </div>
            );
          })()}

          {/* STEP 3 : THEME */}
          {activeStep === 3 && (() => {
            const themeCategories = [
              'Tous',
              ...Array.from(new Set(STUDIO_THEMES.map((t) => t.fashionCategory).filter((c): c is string => Boolean(c)))),
            ];
            const filteredThemes =
              themeCategoryFilter === 'Tous'
                ? STUDIO_THEMES
                : STUDIO_THEMES.filter((t) => t.fashionCategory === themeCategoryFilter);

            return (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Étape {activeStepPos} sur {totalStepsCount}
                  </p>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    Choisir le thème de la boutique
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Thèmes WooCommerce professionnels dédiés à la mode, au streetwear et au prêt-à-porter, prêts à installer sur votre boutique.
                  </p>
                </div>

                <Card className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={project.adaptColorsToLogo}
                      onChange={(e) =>
                        updateProject((curr) => ({ ...curr, adaptColorsToLogo: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#0E8C8A]"
                    />
                    <span>Adapter automatiquement les couleurs à mon logo</span>
                  </label>

                  <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
                    {themeCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setThemeCategoryFilter(cat)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                          themeCategoryFilter === cat
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredThemes.map((theme) => {
                    const chosen = project.themeId === theme.id;
                    return (
                      <Card
                        key={theme.id}
                        className={`flex flex-col justify-between space-y-4 ${
                          chosen ? 'border-[#0E8C8A] ring-2 ring-[#0E8C8A]/20' : ''
                        }`}
                      >
                        <div className="space-y-3">
                          <StorefrontMiniPreview
                            theme={theme}
                            brandName={project.brandName}
                            logoSrc={selectedLogo?.src}
                            accentOverride={project.adaptColorsToLogo ? selectedLogo?.c1 : undefined}
                            products={selectedProducts.length ? selectedProducts : products}
                            syncedProducts={project.syncedProducts}
                          />

                          <div className="space-y-1.5">
                            <p className="text-xs text-slate-500">
                              {theme.vendor || 'WooCommerce'} · {theme.builder || 'WordPress'} · {theme.fashionCategory || 'Mode'}
                            </p>
                            <div className="flex items-baseline justify-between gap-2">
                              <h3 className="font-bold text-base text-slate-900">{theme.name}</h3>
                              <span className="font-extrabold tabular-nums text-slate-900 shrink-0">
                                {formatMad(theme.priceMad)}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">{theme.tag}</p>
                            {theme.features && theme.features.length > 0 && (
                              <ul className="pt-1.5 space-y-1 text-xs text-slate-700">
                                {theme.features.map((feat) => (
                                  <li key={feat} className="flex items-center gap-2">
                                    <Check className="w-3.5 h-3.5 text-[#0E8C8A] shrink-0" />
                                    <span>{feat}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>

                        <div className="flex gap-2 pt-1">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setPreviewTheme(theme)}
                          >
                            Aperçu boutique
                          </Button>
                          <Button
                            size="sm"
                            variant={chosen ? 'primary' : 'secondary'}
                            onClick={() =>
                              updateProject((curr) => ({
                                ...curr,
                                themeId: chosen ? null : theme.id,
                              }))
                            }
                          >
                            {chosen ? 'Sélectionné ✓' : 'Choisir ce thème'}
                          </Button>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* STEP 5 : PAYMENT METHODS (COD INCLUDED + CMI / STRIPE EXTRA FEES + BUNDLE + CUSTOM GATEWAY QUOTE) */}
          {activeStep === 5 && (() => {
            const mr = project.moroccoReadiness || {
              codEnabled: true,
              cmiEnabled: false,
              stripeEnabled: false,
              paymentBundleSelected: false,
              whatsappConfirmEnabled: true,
            };
            const cmiOn = Boolean(mr.cmiEnabled);
            const stripeOn = Boolean(mr.stripeEnabled);
            const bundleOn = Boolean(mr.paymentBundleSelected) || (cmiOn && stripeOn);
            const waOn = Boolean(mr.whatsappConfirmEnabled);
            const paymentSummary = calculatePaymentSetupMad(project);
            const customGw = mr.customGateway;

            const toggleCmi = () => {
              const nextCmi = !cmiOn;
              updateProject((curr) => ({
                ...curr,
                moroccoReadiness: {
                  ...mr,
                  codEnabled: true,
                  cmiEnabled: nextCmi,
                  stripeEnabled: Boolean(curr.moroccoReadiness?.stripeEnabled),
                  paymentBundleSelected: nextCmi && Boolean(curr.moroccoReadiness?.stripeEnabled),
                  whatsappConfirmEnabled: curr.moroccoReadiness?.whatsappConfirmEnabled ?? true,
                  customGateway: curr.moroccoReadiness?.customGateway,
                },
              }));
            };

            const toggleStripe = () => {
              const nextStripe = !stripeOn;
              updateProject((curr) => ({
                ...curr,
                moroccoReadiness: {
                  ...mr,
                  codEnabled: true,
                  cmiEnabled: Boolean(curr.moroccoReadiness?.cmiEnabled),
                  stripeEnabled: nextStripe,
                  paymentBundleSelected: Boolean(curr.moroccoReadiness?.cmiEnabled) && nextStripe,
                  whatsappConfirmEnabled: curr.moroccoReadiness?.whatsappConfirmEnabled ?? true,
                  customGateway: curr.moroccoReadiness?.customGateway,
                },
              }));
            };

            const selectFullBundle = () => {
              const nextState = !bundleOn;
              updateProject((curr) => ({
                ...curr,
                moroccoReadiness: {
                  ...mr,
                  codEnabled: true,
                  cmiEnabled: nextState,
                  stripeEnabled: nextState,
                  paymentBundleSelected: nextState,
                  whatsappConfirmEnabled: curr.moroccoReadiness?.whatsappConfirmEnabled ?? true,
                  customGateway: curr.moroccoReadiness?.customGateway,
                },
              }));
            };

            return (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Étape {activeStepPos} sur {totalStepsCount}
                  </p>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    Méthodes de paiement de votre boutique
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Le paiement à la livraison (COD) est inclus gratuitement par défaut. Ajoutez CMI Maroc ou Stripe en option, choisissez le Pack Complet avantageux, ou demandez un devis pour une passerelle sur mesure.
                  </p>
                </div>

                {/* 1. Default Included: COD */}
                <Card className="border-emerald-200 bg-emerald-50/45 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <Banknote className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-bold text-slate-900">
                            Paiement à la livraison (COD)
                          </h3>
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-emerald-600 text-white">
                            Inclus par défaut · 0 MAD
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Activé automatiquement sur toutes les boutiques AYLAL Studio pour encaisser en espèces partout au Maroc.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        updateProject((curr) => ({
                          ...curr,
                          moroccoReadiness: {
                            ...mr,
                            codEnabled: true,
                            whatsappConfirmEnabled: !waOn,
                          },
                        }))
                      }
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                        waOn
                          ? 'border-[#0E8C8A] bg-white text-[#073938]'
                          : 'border-slate-300 bg-white text-slate-600'
                      }`}
                    >
                      Confirmation WhatsApp COD : {waOn ? 'Activée ✓' : 'Désactivée'}
                    </button>
                  </div>
                </Card>

                {/* 2. Paid Gateways + Bundle Package */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {/* CMI Maroc */}
                  <Card
                    className={`flex flex-col justify-between space-y-4 ${
                      cmiOn ? 'border-[#0E8C8A] ring-2 ring-[#0E8C8A]/20' : ''
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center">
                          <CreditCard className="w-4 h-4 text-[#0E8C8A]" />
                        </div>
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700">
                          Option Maroc
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">CMI Maroc (Cartes locales)</h3>
                      <p className="text-2xl font-extrabold tabular-nums text-[#0E8C8A]">
                        +{formatMad(PAYMENT_GATEWAY_PRICING.cmiMad)}{' '}
                        <span className="text-xs font-normal text-slate-500">frais d’intégration</span>
                      </p>
                      <p className="text-xs text-slate-600">
                        Plugin officiel CMI WooCommerce, validation 3D Secure et encaissement direct en dirhams (MAD) sur votre compte bancaire marocain.
                      </p>
                    </div>
                    <Button
                      fullWidth
                      variant={cmiOn ? 'primary' : 'secondary'}
                      onClick={toggleCmi}
                    >
                      {cmiOn ? 'CMI sélectionné ✓' : 'Ajouter CMI'}
                    </Button>
                  </Card>

                  {/* Stripe International */}
                  <Card
                    className={`flex flex-col justify-between space-y-4 ${
                      stripeOn ? 'border-[#0E8C8A] ring-2 ring-[#0E8C8A]/20' : ''
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center">
                          <CreditCard className="w-4 h-4 text-[#1F2A4D]" />
                        </div>
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700">
                          International
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">Stripe (Visa · Apple Pay)</h3>
                      <p className="text-2xl font-extrabold tabular-nums text-[#0E8C8A]">
                        +{formatMad(PAYMENT_GATEWAY_PRICING.stripeMad)}{' '}
                        <span className="text-xs font-normal text-slate-500">frais d’intégration</span>
                      </p>
                      <p className="text-xs text-slate-600">
                        Encaissez vos clients en Europe, Amérique et Golfe par carte internationale, Apple Pay et Google Pay en multi-devises.
                      </p>
                    </div>
                    <Button
                      fullWidth
                      variant={stripeOn ? 'primary' : 'secondary'}
                      onClick={toggleStripe}
                    >
                      {stripeOn ? 'Stripe sélectionné ✓' : 'Ajouter Stripe'}
                    </Button>
                  </Card>

                  {/* All-in-one Pack: COD + CMI + Stripe */}
                  <Card
                    className={`flex flex-col justify-between space-y-4 ${
                      bundleOn
                        ? 'border-[#0E8C8A] ring-2 ring-[#0E8C8A]/25 bg-[#E6F4F3]/40'
                        : 'border-[#E8A33D]/60 bg-[#FFFBF2]'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-9 h-9 rounded-xl bg-[#0E8C8A] text-white flex items-center justify-center">
                          <PackageCheck className="w-4 h-4" />
                        </div>
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-[#E8A33D] text-slate-900">
                          Pack Complet · -230 MAD
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900">
                        Pack COD + CMI + Stripe
                      </h3>
                      <div className="flex items-baseline gap-2">
                        <p className="text-2xl font-extrabold tabular-nums text-[#0E8C8A]">
                          +{formatMad(PAYMENT_GATEWAY_PRICING.bundleMad)}
                        </p>
                        <span className="text-xs text-slate-400 line-through tabular-nums">
                          {formatMad(PAYMENT_GATEWAY_PRICING.cmiMad + PAYMENT_GATEWAY_PRICING.stripeMad)}
                        </span>
                      </div>
                      <ul className="space-y-1 text-xs text-slate-700 pt-1">
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-[#0E8C8A] shrink-0" />
                          <span>COD + Confirmation WhatsApp inclus</span>
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-[#0E8C8A] shrink-0" />
                          <span>Passerelle CMI Maroc configurée</span>
                        </li>
                        <li className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-[#0E8C8A] shrink-0" />
                          <span>Passerelle Stripe internationale configurée</span>
                        </li>
                      </ul>
                      <p className="text-[11px] text-slate-500">
                        Hors passerelles sur mesure (sur devis ci-dessous).
                      </p>
                    </div>
                    <Button
                      fullWidth
                      variant={bundleOn ? 'primary' : 'saffron'}
                      onClick={selectFullBundle}
                    >
                      {bundleOn ? 'Pack Complet activé ✓' : 'Choisir le Pack Complet'}
                    </Button>
                  </Card>
                </div>

                {/* Live summary bar of selected payment fee */}
                <Card className="bg-slate-50 border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Configuration sélectionnée
                    </p>
                    <p className="text-sm font-bold text-slate-900 mt-0.5">{paymentSummary.label}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Frais d’intégration au lancement</p>
                    <p className="text-lg font-extrabold tabular-nums text-[#0E8C8A]">
                      {paymentSummary.priceMad === 0 ? '0 MAD (Gratuit)' : `+${formatMad(paymentSummary.priceMad)}`}
                    </p>
                  </div>
                </Card>

                {/* 3. Custom Gateway (Excluded from Bundle — Quotation & Discussion with Team) */}
                <Card className="space-y-4 border-slate-300">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-bold text-slate-900">
                          Passerelle de paiement sur mesure (Custom Gateway)
                        </h3>
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-amber-100 text-amber-900">
                          Hors Pack · Sur devis
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        Besoin de Payzone, PayPal, Tabby, Tamara, PayExpress ou d’une API bancaire dédiée ? Non inclus dans le Pack Complet : demandez un devis personnalisé pour en discuter avec notre équipe technique.
                      </p>
                    </div>
                    {customGw?.requested && customGw.quoteRef && (
                      <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-[#E6F4F3] text-[#073938]">
                        Devis {customGw.quoteRef} · En attente d’échange
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-600">
                        Passerelle souhaitée *
                      </span>
                      <TextInput
                        value={gwName}
                        onChange={(e) => setGwName(e.target.value)}
                        placeholder="ex. Payzone, PayPal, Tabby, API banque…"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-600">
                        Devises / Marchés cibles
                      </span>
                      <TextInput
                        value={gwCurrencies}
                        onChange={(e) => setGwCurrencies(e.target.value)}
                        placeholder="ex. MAD, EUR, USD, AED"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-slate-600">
                        Téléphone / WhatsApp *
                      </span>
                      <TextInput
                        value={gwPhone}
                        onChange={(e) => setGwPhone(e.target.value)}
                        placeholder="+212 6 XX XX XX XX"
                      />
                    </label>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-600">
                      Détails techniques ou besoins spécifiques (optionnel)
                    </span>
                    <textarea
                      rows={2}
                      value={gwNotes}
                      onChange={(e) => setGwNotes(e.target.value)}
                      placeholder="Ex. Paiement en 3x sans frais, compte marchand déjà ouvert, documentation API disponible…"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0E8C8A]"
                    />
                  </label>

                  {gwFeedback && (
                    <AlertBanner
                      tone={gwFeedback.tone === 'success' ? 'success' : 'error'}
                      message={gwFeedback.msg}
                      onClose={() => setGwFeedback(null)}
                    />
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      variant="secondary"
                      onClick={() => {
                        const res = requestCustomGatewayQuote(currentUser.id, {
                          gatewayName: gwName,
                          currencies: gwCurrencies,
                          phone: gwPhone,
                          notes: gwNotes,
                        });
                        if (!res.ok) {
                          setGwFeedback({
                            tone: 'error',
                            msg: res.error || 'Vérifiez les champs requis.',
                          });
                          return;
                        }
                        refresh();
                        setGwFeedback({
                          tone: 'success',
                          msg: `Demande de devis ${res.data?.ref} enregistrée. L’équipe technique AYLAL vous contactera pour chiffrer et planifier l’intégration.`,
                        });
                      }}
                    >
                      <MessageSquare className="w-4 h-4 text-[#0E8C8A]" />
                      {customGw?.requested
                        ? 'Mettre à jour ma demande de devis'
                        : 'Demander un devis & discuter avec l’équipe'}
                    </Button>

                    <a
                      href={`https://wa.me/212708177717?text=${encodeURIComponent(
                        `Bonjour l'équipe AYLAL Studio, je souhaite un devis pour une passerelle de paiement sur mesure (${gwName || 'Custom Gateway'}) pour ma marque ${project.brandName}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#25D366] text-white text-xs font-bold hover:opacity-95"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      Discuter sur WhatsApp avec l’équipe
                    </a>
                  </div>
                </Card>
              </div>
            );
          })()}

          {/* STEP 6 : HOSTING PLAN & LAUNCH STORE */}
          {activeStep === 6 && (() => {
            const { lines, totalMad } = calculateLaunchTotalMad(project);
            const paymentSetup = calculatePaymentSetupMad(project);
            const missing: string[] = [];
            if (!project.domains.length) missing.push('domaine (étape 1)');
            if (project.selectedLogoIndex < 0) missing.push('logo (étape 2)');
            if (!project.themeId) missing.push('thème (étape 3)');
            if (!project.hostingPlanId) missing.push('hébergement (ci-dessous)');
            const isLaunched = Boolean(project.launch?.finished);

            const summaryRows: Array<{ label: string; value: string; ready: boolean; targetStep: number }> = [
              { label: 'Marque', value: project.brandName, ready: true, targetStep: 1 },
              {
                label: 'Domaines (Namecheap / Registrar.ma)',
                value: project.domains.length
                  ? `${project.domains[0].name}${project.domains[0].tld}`
                  : 'À choisir',
                ready: project.domains.length > 0,
                targetStep: 1,
              },
              {
                label: 'Logo',
                value: selectedLogo ? selectedLogo.label : 'À ajouter',
                ready: project.selectedLogoIndex >= 0,
                targetStep: 2,
              },
              {
                label: 'Thème WooCommerce',
                value: STUDIO_THEMES.find((t) => t.id === project.themeId)?.name || 'À choisir',
                ready: Boolean(project.themeId),
                targetStep: 3,
              },
              {
                label: 'Produits & Visuels IA',
                value:
                  (project.syncedProducts || []).length > 0
                    ? `${(project.syncedProducts || []).filter((s) => s.publishedToStore).length} produit(s) en boutique`
                    : project.sim.saved.length > 0
                      ? 'Visuels mannequin prêts'
                      : 'Optionnel (ajoutable après lancement)',
                ready: true,
                targetStep: 4,
              },
              {
                label: 'Méthodes de paiement',
                value: project.moroccoReadiness?.customGateway?.requested
                  ? `${paymentSetup.label} · Devis ${project.moroccoReadiness.customGateway.quoteRef || 'en cours'}`
                  : paymentSetup.label,
                ready: true,
                targetStep: 5,
              },
              {
                label: 'OMPIC & Cabinet comptable (étape 7)',
                value: project.ompic.consultationRequested
                  ? `Consultation ${project.ompic.consultationRef || 'demandée'}`
                  : 'À planifier à l’étape 7',
                ready: Boolean(project.ompic.consultationRequested || project.ompic.status === 'done'),
                targetStep: 7,
              },
            ];

            return (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Étape {activeStepPos} sur {totalStepsCount}
                  </p>
                  <h2 className="text-2xl font-extrabold text-slate-900">
                    Hébergement WooCommerce & Lancement
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Sélectionnez votre formule d’hébergement managé puis déployez votre boutique avant de passer à l’enregistrement OMPIC (étape 7).
                  </p>
                </div>

                {/* Hosting Plan Picker */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {HOSTING_PLANS.map((plan, idx) => {
                    const chosen = project.hostingPlanId === plan.id;
                    const isRecommended = idx === 1;
                    return (
                      <Card
                        key={plan.id}
                        className={`flex flex-col justify-between space-y-4 ${
                          chosen
                            ? 'border-[#0E8C8A] ring-2 ring-[#0E8C8A]/20'
                            : isRecommended
                              ? 'border-slate-300'
                              : ''
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
                            {isRecommended && (
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#E6F4F3] text-[#073938]">
                                Recommandé
                              </span>
                            )}
                          </div>
                          <p className="text-2xl font-extrabold tabular-nums text-[#0E8C8A] mt-2">
                            {formatMad(plan.priceMad)}{' '}
                            <span className="text-xs font-normal text-slate-500">/ mois</span>
                          </p>
                          <ul className="mt-4 space-y-2 text-xs text-slate-700">
                            {plan.features.map((feat) => (
                              <li key={feat} className="flex items-center gap-2">
                                <Check className="w-3.5 h-3.5 text-[#0E8C8A] shrink-0" />
                                <span>{feat}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <Button
                          fullWidth
                          variant={chosen ? 'primary' : 'secondary'}
                          onClick={() =>
                            updateProject((curr) => ({
                              ...curr,
                              hostingPlanId: chosen ? null : plan.id,
                            }))
                          }
                        >
                          {chosen ? 'Choisi ✓' : 'Choisir'}
                        </Button>
                      </Card>
                    );
                  })}
                </div>

                <Card className="space-y-2">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="text-base font-bold text-slate-900">Récapitulatif du projet</h3>
                    <span className="text-xs text-slate-500">
                      Cliquez sur une étape pour modifier
                    </span>
                  </div>
                  {summaryRows.map((row) => (
                    <button
                      key={row.label}
                      type="button"
                      onClick={() => setStep(row.targetStep)}
                      className="w-full flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-left hover:border-[#0E8C8A]/60 transition-colors cursor-pointer"
                    >
                      <div>
                        <span className="font-bold text-slate-900">{row.label}</span>
                        <p className="text-xs text-slate-500">{row.value}</p>
                      </div>
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-md shrink-0 ${
                          row.ready ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {row.ready ? 'Prêt' : 'Compléter →'}
                      </span>
                    </button>
                  ))}
                </Card>

                <Card className="space-y-3">
                  <h3 className="text-base font-bold text-slate-900">Paiement depuis le portefeuille</h3>
                  <div className="divide-y divide-slate-200 rounded-xl border border-slate-200">
                    {lines.map((l) => (
                      <div key={l.label} className="flex justify-between px-4 py-2.5 text-sm">
                        <span className="text-slate-700">{l.label}</span>
                        <span className="font-bold tabular-nums">{formatMad(l.priceMad)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between px-4 py-3 text-base font-extrabold bg-slate-50">
                      <span>Total</span>
                      <span className="tabular-nums text-[#0E8C8A]">{formatMad(totalMad)}</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">
                    Solde disponible : <strong className="tabular-nums">{formatMad(currentUser.walletMad)}</strong>
                  </p>
                  {currentUser.walletMad < totalMad && !isLaunched && (
                    <div className="space-y-2">
                      <AlertBanner
                        tone="warning"
                        message={`Il manque ${formatMad(totalMad - currentUser.walletMad)} dans votre portefeuille.`}
                      />
                      <Button variant="secondary" onClick={() => setWalletOpen(true)}>
                        Recharger le portefeuille
                      </Button>
                    </div>
                  )}
                </Card>

                {launchError && (
                  <AlertBanner
                    tone="error"
                    message={launchError}
                    onClose={() => setLaunchError(null)}
                  />
                )}

                {launchProgress !== null || isLaunched ? (
                  <Card className="space-y-3">
                    <h3 className="text-base font-bold text-slate-900">
                      {isLaunched
                        ? 'Votre boutique est en ligne (démo)'
                        : 'L’agent IA déploie votre boutique…'}
                    </h3>
                    <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-[#0E8C8A] transition-all duration-300"
                        style={{
                          width: `${Math.round(
                            ((isLaunched ? launchTasks.length : launchProgress || 0) /
                              launchTasks.length) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="space-y-1.5">
                      {launchTasks.map((task, idx) => {
                        const completed = isLaunched || (launchProgress ?? 0) > idx;
                        return (
                          <div
                            key={task}
                            className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-medium ${
                              completed
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                                : 'border-slate-200 bg-white text-slate-600'
                            }`}
                          >
                            <span
                              className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                                completed ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {completed ? '✓' : idx + 1}
                            </span>
                            <span>{task}</span>
                          </div>
                        );
                      })}
                    </div>
                    {isLaunched && project.launch?.url && (
                      <AlertBanner
                        tone="success"
                        title={`Boutique prête : ${project.launch.url}`}
                        message="Passez maintenant à l’étape 7 pour lancer l’enregistrement OMPIC avec nos cabinets comptables partenaires."
                      />
                    )}
                  </Card>
                ) : (
                  <Button
                    size="lg"
                    fullWidth
                    disabled={missing.length > 0 || currentUser.walletMad < totalMad}
                    onClick={handleLaunchStore}
                  >
                    <Sparkles className="w-4 h-4" />
                    Lancer ma boutique (domaine + hébergement)
                  </Button>
                )}

                {!hasAylalFabric && (
                  <Card className="border-[#0E8C8A]/35 bg-[#E6F4F3]/40 flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1 max-w-xl">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#0E8C8A]">
                        Déjà client sur aylal.com ?
                      </p>
                      <h3 className="text-base font-extrabold text-slate-900">
                        Connectez votre compte aylal.com pour importer vos commandes
                      </h3>
                      <p className="text-xs text-slate-600">
                        Si vous possédez déjà un compte client sur <strong>aylal.com</strong>, liez-le ici pour synchroniser vos commandes livrées vers votre boutique.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <AylalConnectButton mode="link" />
                      <a
                        href="https://aylal.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 hover:bg-slate-50 min-h-[44px]"
                      >
                        Catalogue aylal.com
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </Card>
                )}
              </div>
            );
          })()}

          {/* STEP 7 : OMPIC & ACCOUNTANT PARTNER CONSULTATION (LAST STEP) */}
          {activeStep === 7 && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Étape {activeStepPos} sur {totalStepsCount} · Dernière étape
                </p>
                <h2 className="text-2xl font-extrabold text-slate-900">
                  Enregistrement OMPIC & Consultation Cabinet Comptable
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Le dépôt de marque à l’OMPIC et la création juridique nécessitent un accompagnement personnalisé. Vérifiez votre nom et sollicitez nos cabinets comptables partenaires au Maroc.
                </p>
              </div>

              <Card className="space-y-3">
                <h3 className="text-base font-bold text-slate-900">1. Recherche d’antériorité DirectInfo (OMPIC)</h3>
                <p className="text-sm text-slate-600">
                  Vérifiez qu’aucune marque proche n’est déjà déposée pour « {project.brandName} ».
                </p>
                <div className="flex flex-wrap gap-3 items-center">
                  <a
                    href="https://www.directinfo.ma"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0E8C8A] text-white text-sm font-semibold hover:bg-[#0A6E6C]"
                  >
                    Ouvrir DirectInfo (OMPIC)
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      updateProject((curr) => ({
                        ...curr,
                        ompic: { ...curr.ompic, searched: !curr.ompic.searched },
                      }))
                    }
                    className={`min-h-[40px] px-4 rounded-xl border text-sm font-semibold cursor-pointer ${
                      project.ompic.searched
                        ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {project.ompic.searched ? '✓ Recherche effectuée' : 'Marquer la recherche effectuée'}
                  </button>
                </div>
              </Card>

              <Card className="space-y-3">
                <h3 className="text-base font-bold text-slate-900">2. Classes Nice & Statut du dépôt</h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateProject((curr) => ({
                        ...curr,
                        ompic: { ...curr.ompic, class25: !curr.ompic.class25 },
                      }))
                    }
                    className={`min-h-[40px] px-4 rounded-xl border text-sm font-semibold cursor-pointer ${
                      project.ompic.class25
                        ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    Classe 25 · Vêtements & Textile
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateProject((curr) => ({
                        ...curr,
                        ompic: { ...curr.ompic, class35: !curr.ompic.class35 },
                      }))
                    }
                    className={`min-h-[40px] px-4 rounded-xl border text-sm font-semibold cursor-pointer ${
                      project.ompic.class35
                        ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    Classe 35 · Boutique & E-commerce
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                  {(
                    [
                      ['none', 'Pas encore déposé'],
                      ['filed', 'Dépôt effectué'],
                      ['done', 'Marque enregistrée'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        updateProject((curr) => ({
                          ...curr,
                          ompic: { ...curr.ompic, status: val },
                        }))
                      }
                      className={`min-h-[38px] px-3.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                        project.ompic.status === val
                          ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                          : 'border-slate-300 bg-white text-slate-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </Card>

              <Card className="border-[#0E8C8A]/35 bg-[#F9FBFB] space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0E8C8A]">
                      <Building2 className="w-4 h-4" />
                      <span>Consultation Partenaires Comptables AYLAL</span>
                    </div>
                    <h3 className="text-lg font-extrabold text-slate-900 mt-1">
                      Confiez vos démarches OMPIC & création d’entreprise à nos partenaires
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Notre équipe transmet votre dossier « <strong>{project.brandName}</strong> » à notre cabinet comptable partenaire pour la prise en charge complète (certificat négatif, dépôt OMPIC, statuts, RC/ICE).
                    </p>
                  </div>
                  {project.ompic.consultationRequested && (
                    <span className="text-xs font-mono font-bold px-3 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                      Dossier {project.ompic.consultationRef} · Transmis ✓
                    </span>
                  )}
                </div>

                {consultFeedback && (
                  <AlertBanner
                    tone={consultFeedback.tone}
                    message={consultFeedback.msg}
                    onClose={() => setConsultFeedback(null)}
                  />
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block space-y-1 sm:col-span-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Prestation souhaitée
                    </span>
                    <select
                      value={consultService}
                      onChange={(e) =>
                        setConsultService(
                          e.target.value as
                            | 'ompic_only'
                            | 'sarl_ompic'
                            | 'auto_entrepreneur_ompic'
                            | 'full_pack'
                        )
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900"
                    >
                      <option value="ompic_only">Dépôt de marque OMPIC uniquement (Classes 25 & 35)</option>
                      <option value="sarl_ompic">Création SARL / SARL AU + Dépôt OMPIC</option>
                      <option value="auto_entrepreneur_ompic">Statut Auto-entrepreneur + Protection marque OMPIC</option>
                      <option value="full_pack">Pack Complet (Société + Comptabilité annuelle + OMPIC)</option>
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-700">Ville au Maroc *</span>
                    <TextInput
                      value={consultCity}
                      onChange={(e) => setConsultCity(e.target.value)}
                      placeholder="Casablanca, Rabat, Tanger..."
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-700">Téléphone / WhatsApp *</span>
                    <TextInput
                      value={consultPhone}
                      onChange={(e) => setConsultPhone(e.target.value)}
                      placeholder="+212 6 XX XX XX XX"
                    />
                  </label>

                  <label className="block space-y-1 sm:col-span-2">
                    <span className="text-xs font-semibold text-slate-700">
                      Précisions pour le cabinet comptable (optionnel)
                    </span>
                    <TextInput
                      value={consultNotes}
                      onChange={(e) => setConsultNotes(e.target.value)}
                      placeholder="ex. Associer 2 gérants, besoin de conseil fiscal e-commerce..."
                    />
                  </label>
                </div>

                <div className="rounded-xl bg-white border border-slate-200 p-3 text-xs text-slate-600 flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#0E8C8A] shrink-0 mt-0.5" />
                  <span>
                    Un logo généré par IA doit toujours faire l’objet d’une vérification d’antériorité OMPIC avant le dépôt définitif. Le cabinet partenaire valide avec vous les classes avant soumission.
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    onClick={() => {
                      const res = requestAccountantConsultation(currentUser.id, {
                        service: consultService,
                        city: consultCity,
                        phone: consultPhone,
                        notes: consultNotes,
                      });
                      if (!res.ok) {
                        setConsultFeedback({
                          tone: 'error',
                          msg: res.error || 'Vérifiez vos coordonnées.',
                        });
                        return;
                      }
                      refresh();
                      setConsultFeedback({
                        tone: 'success',
                        msg: `Demande ${res.data?.ref} enregistrée. AYLAL met en relation votre marque avec son cabinet comptable partenaire sous 24h ouvrées.`,
                      });
                    }}
                  >
                    <PhoneCall className="w-4 h-4" />
                    {project.ompic.consultationRequested
                      ? 'Mettre à jour ma demande de consultation'
                      : 'Demander une consultation comptable partenaire'}
                  </Button>
                  <a
                    href={`https://wa.me/212708177717?text=${encodeURIComponent(
                      `Bonjour AYLAL, je souhaite une consultation OMPIC & comptable pour ma marque "${project.brandName}" (${consultCity}).`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 hover:bg-slate-50"
                  >
                    Contacter via WhatsApp
                    <ExternalLink className="w-3.5 h-3.5 text-[#0E8C8A]" />
                  </a>
                </div>
              </Card>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
            {activeStepPos > 1 ? (
              <Button
                variant="secondary"
                onClick={() => setStep(visibleStepIds[activeStepPos - 2])}
              >
                <ArrowLeft className="w-4 h-4" />
                Précédent
              </Button>
            ) : (
              <span />
            )}
            <span className="text-xs font-semibold text-slate-500 hidden sm:inline">
              Étape {activeStepPos} / {totalStepsCount} · {activeStepMeta.label}
            </span>
            {activeStepPos < totalStepsCount ? (
              <Button onClick={() => setStep(visibleStepIds[activeStepPos])}>
                Continuer
                <ArrowRight className="w-4 h-4" />
              </Button>
            ) : project.launch?.finished ? (
              <Button onClick={() => navigateTo('/store')}>
                Ouvrir Ma boutique
                <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <span />
            )}
          </div>
      </div>

      <Modal
        open={Boolean(previewTheme)}
        title={previewTheme ? `Aperçu du thème ${previewTheme.name}` : ''}
        onClose={() => setPreviewTheme(null)}
        maxWidth="max-w-2xl"
      >
        {previewTheme && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                {previewTheme.vendor || 'WooCommerce'} · {previewTheme.builder || 'WordPress'} · {previewTheme.fashionCategory || 'Mode'}
              </span>
              <span className="font-bold tabular-nums text-slate-900">
                {formatMad(previewTheme.priceMad)}
              </span>
            </div>
            <StorefrontMiniPreview
              theme={previewTheme}
              brandName={project.brandName}
              logoSrc={selectedLogo?.src}
              accentOverride={project.adaptColorsToLogo ? selectedLogo?.c1 : undefined}
              products={selectedProducts.length ? selectedProducts : products}
              syncedProducts={project.syncedProducts}
              large
            />
            {previewTheme.features && (
              <div className="flex flex-wrap gap-4 text-xs text-slate-700 pt-1">
                {previewTheme.features.map((feat) => (
                  <span key={feat} className="inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-[#0E8C8A]" />
                    {feat}
                  </span>
                ))}
              </div>
            )}
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setPreviewTheme(null)}>
                Fermer
              </Button>
              <Button
                onClick={() => {
                  updateProject((curr) => ({ ...curr, themeId: previewTheme.id }));
                  setPreviewTheme(null);
                }}
              >
                Choisir ce thème
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <WalletModal open={walletOpen} onClose={() => setWalletOpen(false)} />
    </div>
  );
}
