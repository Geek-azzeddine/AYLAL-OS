export type Language = 'fr' | 'en' | 'ar';
export type UserRole = 'customer' | 'admin';
export type ClientTier = 'studio_client' | 'aylal_client';
export type SubscriptionPlanId = 'none' | 'demarrage' | 'boutique' | 'pro';
export type SubscriptionStatus = 'inactive' | 'active';

export interface PendingTransfer {
  id: string;
  ref: string;
  amountMad: number;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  companyName: string;
  phone?: string;
  city?: string;
  country?: string;
  avatarInitials: string;
  clientTier: ClientTier;
  subscriptionPlan: SubscriptionPlanId;
  subscriptionStatus: SubscriptionStatus;
  billingCycle?: 'monthly' | 'annual';
  walletMad: number;
  tokens: number;
  freeAiRemaining: number;
  dailyPhotoQuotaUsed: number;
  pendingTransfers: PendingTransfer[];
  crmStage?: 'lead' | 'onboarding' | 'active_store' | 'vip_aylal';
  crmNotes?: string;
  aylalAccountConnected?: boolean;
  aylalAccountEmail?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BrandDomain {
  name: string;
  tld: string;
  priceMad: number;
  isPrimary: boolean;
  registrar?: 'namecheap' | 'registrarma' | 'custom';
  connectionType?: 'purchased' | 'connected';
  dnsVerified?: boolean;
}

export interface BrandLogoVariant {
  id: string;
  kind: 'up' | 'var' | 'gen';
  label: string;
  src: string;
  w: number;
  h: number;
  c1: string;
  c2: string;
  bg?: string | null;
}

export interface SavedSimulation {
  id: string;
  productId: number;
  productName: string;
  mode: 'marking' | 'sublimation';
  colorName?: string | null;
  colorHex?: string;
  zone?: 'centre' | 'coeur';
  mannequinId: number;
  createdAt: string;
}

export interface SyncedStoreProduct {
  id: string;
  orderId: string;
  orderNumber: string;
  productId: number;
  productName: string;
  shape: ProductShape;
  colorName: string;
  colorHex: string;
  totalQty: number;
  sizes: Record<string, number>;
  productionStatus: AylalOrderStatus;
  retailPriceMad: number;
  publishedToStore: boolean;
  source?: 'aylal' | 'custom';
  customImageSrc?: string;
  sku?: string;
  description?: string;
}

export interface WooStoreConnection {
  mode: 'aylal_managed' | 'external_woo';
  storeUrl: string;
  consumerKeyMasked: string;
  connected: boolean;
  connectedAt?: string;
  lastOrderSyncAt?: string;
}

export interface WooStoreOrder {
  id: string;
  orderRef: string;
  customerName: string;
  city: string;
  itemsSummary: string;
  totalMad: number;
  paymentMethod: 'COD' | 'CMI';
  status: 'pending' | 'processing' | 'shipped' | 'delivered';
  createdAt: string;
}

export type AiModelAgeGroup = '18-25' | '26-40' | '41-55' | '55+';
export type AiModelSkinTone = 'Clair' | 'Olivâtre' | 'Doré' | 'Médium' | 'Mat' | 'Foncé';

export interface AiModelProfile {
  id: number;
  name: string;
  g: 'h' | 'f';
  sexLabel: 'Homme' | 'Femme';
  age: number;
  ageGroup: AiModelAgeGroup;
  skin: string;
  skinToneLabel: AiModelSkinTone;
  morph: string;
  hair: string;
  style: string;
  pose: string;
  imageSrc: string;
  isCustom?: boolean;
}

export interface BrandProjectState {
  userId: string;
  currentStep: number; // 1..8
  brandName: string;
  domains: BrandDomain[];
  ompic: {
    searched: boolean;
    class25: boolean;
    class35: boolean;
    status: 'none' | 'filed' | 'done';
    consultationRequested?: boolean;
    consultationRef?: string;
    consultationService?: 'ompic_only' | 'sarl_ompic' | 'auto_entrepreneur_ompic' | 'full_pack';
    consultationCity?: string;
    consultationPhone?: string;
    consultationNotes?: string;
    consultationRequestedAt?: string;
    consultationStatus?: 'pending' | 'contacted' | 'in_progress' | 'completed';
  };
  moroccoReadiness?: {
    codEnabled: boolean;
    cmiEnabled: boolean;
    stripeEnabled?: boolean;
    paymentBundleSelected?: boolean;
    whatsappConfirmEnabled: boolean;
    customGateway?: {
      requested: boolean;
      gatewayName: string;
      currencies?: string;
      phone?: string;
      notes?: string;
      quoteRef?: string;
      status?: 'pending' | 'discussing' | 'quoted';
      requestedAt?: string;
    };
  };
  logoTab: 'up' | 'gen';
  logoForm: {
    style: 'monogramme' | 'emblème' | 'minimaliste' | 'typographique' | 'géométrique';
    symbol: 'lettre' | 'soleil' | 'montagne' | 'arche' | 'etoile' | 'couronne';
    garment: string;
    mood: string;
    c1: string;
    c2: string;
    extra: string;
  };
  logos: BrandLogoVariant[];
  selectedLogoIndex: number;
  selectedProductIds: number[];
  syncedProducts: SyncedStoreProduct[];
  lastAylalSyncAt?: string;
  wooConnection?: WooStoreConnection;
  storeOrders?: WooStoreOrder[];
  modelCasting?: {
    preferredSex: 'all' | 'f' | 'h';
    preferredAgeGroup: 'all' | AiModelAgeGroup;
    preferredMorph: string;
    preferredSkinTone: string;
    preferredStyle: string;
    customNotes?: string;
  };
  customModels?: AiModelProfile[];
  sim: {
    pid: number | null;
    colorName: string;
    colorHex: string;
    zone: 'centre' | 'coeur';
    logoSrc: string | null;
    logoW: number;
    logoH: number;
    x: number;
    y: number;
    size: number;
    rot: number;
    designSrc: string | null;
    designW: number;
    designH: number;
    scale: number;
    tab: 'flat' | 'man';
    manId: number;
    saved: SavedSimulation[];
  };
  themeId: string | null;
  adaptColorsToLogo: boolean;
  hostingPlanId: string | null;
  launch: {
    finished: boolean;
    url?: string;
    totalPaidMad?: number;
    launchedAt?: string;
  } | null;
  updatedAt: string;
}

export type ProductShape = 'tee' | 'polo' | 'hoodie' | 'sweat' | 'pants' | 'short' | 'jacket';
export type ProductGender = 'homme' | 'femme' | 'enfant' | 'unisexe';
export type ProductMode = 'marking' | 'sublimation';

export interface CatalogProduct {
  id: number;
  sku: string;
  name: string;
  nameEn: string;
  category: string;
  shape: ProductShape;
  gender: ProductGender;
  style: string;
  mode: ProductMode;
  moq: number;
  sizes: string[];
  isActive: boolean;
}

export interface StudioTheme {
  id: string;
  name: string;
  tag: string;
  priceMad: number;
  bg: string;
  ink: string;
  ac: string;
  btn: string;
  card: string;
  font: string;
  r: string;
  vendor?: string;
  builder?: string;
  fashionCategory?: string;
  features?: string[];
  heroImageSrc?: string;
}

export interface HostingPlan {
  id: Exclude<SubscriptionPlanId, 'none'>;
  name: string;
  priceMad: number;
  features: string[];
}

export type AylalOrderStatus =
  | 'request'
  | 'recap_approved'
  | 'offer_sent'
  | 'sample_paid'
  | 'deposit_paid'
  | 'in_production'
  | 'balance_due'
  | 'shipped';

export interface OrderLineItem {
  id: string;
  productId: number;
  productName: string;
  colorName: string;
  pantoneRef: string;
  sizes: Record<string, number>;
  totalQty: number;
  notes: string;
  attachmentName?: string;
  attachmentDataUrl?: string;
}

export interface AylalOrder {
  id: string;
  orderNumber: string;
  userId: string;
  requestType: 'blank' | 'brand_creation' | 'customised';
  status: AylalOrderStatus;
  items: OrderLineItem[];
  notes: string;
  exWorksTotalMad?: number;
  productionPercent: number;
  sampleValidated: boolean;
  deposit50Paid: boolean;
  balance50Paid: boolean;
  clientResponse?: 'validated' | 'edit_requested' | 'sample_requested' | 'whatsapp';
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdCampaign {
  id: string;
  userId: string;
  channel: 'Instagram' | 'Facebook' | 'Google' | 'TikTok' | 'WhatsApp';
  productIds: number[];
  locations: string;
  ageRange: string;
  interests: string;
  dailyBudgetMad: number;
  durationDays: number;
  aylalFeePercent: number;
  metaConnected: boolean;
  headline: string;
  status: 'active' | 'paused' | 'draft';
  createdAt: string;
}

export interface SocialPost {
  id: string;
  userId: string;
  network: 'Instagram' | 'Facebook' | 'TikTok' | 'LinkedIn';
  dayLabel: string;
  title: string;
  caption: string;
  colorHex: string;
  status: 'scheduled' | 'published' | 'draft';
}

export interface AiVideoJob {
  id: string;
  userId: string;
  startImageTitle: string;
  startImageSrc: string;
  durationSec: 5 | 10 | 20 | 30;
  aspectRatio: '9:16' | '1:1' | '4:5' | '16:9';
  quality: '720p' | '1080p' | '4K';
  options: {
    music: boolean;
    logo: boolean;
    endText: boolean;
    aiLabel: boolean;
  };
  tokenCost: number;
  status: 'completed' | 'refunded';
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  route?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  summary: string;
  createdAt: string;
}

export interface PromoCoupon {
  id: string;
  code: string;
  title: string;
  target: 'all' | 'aylal_client' | 'studio_client';
  discountPercent: number;
  active: boolean;
  redemptions: number;
  createdAt: string;
}

export interface StudioDatabase {
  version: number;
  users: User[];
  brandProjects: BrandProjectState[];
  products: CatalogProduct[];
  orders: AylalOrder[];
  campaigns: AdCampaign[];
  socialPosts: SocialPost[];
  videoJobs: AiVideoJob[];
  notifications: Notification[];
  activityLogs: ActivityLog[];
  promos?: PromoCoupon[];
  settings: {
    platformName: string;
    whatsappNumber: string;
    salesEmail: string;
    customerServiceHours: string;
    workshopHours: string;
    dailyPublicPhotoQuota: number;
    adsFeePercent: number;
  };
}

export interface ServiceResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface LiveAylalProduct {
  id: number;
  name: string;
  slug: string;
  sku: string;
  permalink: string;
  status: string;
  price: string;
  regularPrice: string;
  stockStatus: string;
  stockQuantity: number | null;
  categories: string[];
  imageUrl: string | null;
  images: string[];
  shortDescription: string;
  attributes: Array<{ name: string; options: string[] }>;
}

export interface LiveAylalProductsResponse {
  configured: boolean;
  live: boolean;
  storeUrl: string;
  total: number;
  totalPages: number;
  products: LiveAylalProduct[];
  message?: string;
  error?: string;
}

export interface LiveAylalOrderItem {
  productId: number;
  name: string;
  sku: string;
  quantity: number;
  subtotal: string;
  imageUrl: string | null;
}

export interface LiveAylalOrder {
  id: number;
  orderNumber: string;
  status: string;
  isDelivered: boolean;
  dateCreated: string;
  total: string;
  currency: string;
  items: LiveAylalOrderItem[];
}

export interface LiveAylalOrdersResponse {
  configured: boolean;
  live: boolean;
  orders: LiveAylalOrder[];
  message?: string;
  error?: string;
}

export interface VerifyAylalCustomerResponse {
  configured: boolean;
  registered: boolean;
  demoFallback?: boolean;
  customer: {
    email: string;
    name: string;
    companyName: string;
    city?: string;
    phone?: string;
  } | null;
  ordersCount: number;
  deliveredCount: number;
  message?: string;
  error?: string;
}


