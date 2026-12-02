import { DEMO_SUBLIMATION_SRC } from '../data/mockData';
import { AdCampaign, AiVideoJob, ServiceResult, SocialPost } from '../types';
import { calculateVideoTokenCost, generateId, nowIso } from '../utils/helpers';
import { getDatabase, updateDatabase } from './storageService';

export function getVideoJobsByUser(userId: string): AiVideoJob[] {
  return getDatabase()
    .videoJobs.filter((v) => v.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function generateAiVideo(
  userId: string,
  input: {
    startImageTitle: string;
    startImageSrc: string;
    durationSec: 5 | 10 | 20 | 30;
    aspectRatio: '9:16' | '1:1' | '4:5' | '16:9';
    quality: '720p' | '1080p' | '4K';
    options: { music: boolean; logo: boolean; endText: boolean; aiLabel: boolean };
    simulateFailure?: boolean;
  }
): ServiceResult<AiVideoJob> {
  const db = getDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return { ok: false, error: 'Utilisateur introuvable.' };

  const tokenCost = calculateVideoTokenCost(input.durationSec, input.quality);
  if (user.tokens < tokenCost) {
    return {
      ok: false,
      error: `Tokens insuffisants (${tokenCost} tokens requis, ${user.tokens} disponibles).`,
    };
  }

  const job: AiVideoJob = {
    id: generateId('vid'),
    userId,
    startImageTitle: input.startImageTitle,
    startImageSrc: input.startImageSrc || DEMO_SUBLIMATION_SRC,
    durationSec: input.durationSec,
    aspectRatio: input.aspectRatio,
    quality: input.quality,
    options: input.options,
    tokenCost,
    status: input.simulateFailure ? 'refunded' : 'completed',
    createdAt: nowIso(),
  };

  // Automatic refund on failed generation (PDF Page 10 rule!)
  const netTokenDelta = input.simulateFailure ? 0 : -tokenCost;

  updateDatabase((curr) => ({
    ...curr,
    users: curr.users.map((u) =>
      u.id === userId ? { ...u, tokens: u.tokens + netTokenDelta, updatedAt: nowIso() } : u
    ),
    videoJobs: [job, ...curr.videoJobs],
    activityLogs: [
      {
        id: generateId('act'),
        userId,
        summary: input.simulateFailure
          ? `Génération vidéo échouée — ${tokenCost} tokens remboursés automatiquement`
          : `Vidéo IA ${input.durationSec} s (${input.aspectRatio} · ${input.quality}) générée (${tokenCost} tokens)`,
        createdAt: nowIso(),
      },
      ...curr.activityLogs,
    ],
  }));

  return { ok: true, data: job };
}

export function usePublicPhotoTool(userId: string, toolName: string): ServiceResult<{ usedTokens: boolean }> {
  const db = getDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return { ok: false, error: 'Utilisateur introuvable.' };

  const isAylalClient = user.clientTier === 'aylal_client';
  const freeLeft = Math.max(0, db.settings.dailyPublicPhotoQuota - user.dailyPhotoQuotaUsed);

  if (isAylalClient || freeLeft > 0) {
    updateDatabase((curr) => ({
      ...curr,
      users: curr.users.map((u) =>
        u.id === userId
          ? {
              ...u,
              dailyPhotoQuotaUsed: isAylalClient ? u.dailyPhotoQuotaUsed : u.dailyPhotoQuotaUsed + 1,
            }
          : u
      ),
      activityLogs: [
        {
          id: generateId('act'),
          userId,
          summary: `Studio photo · ${toolName} (${isAylalClient ? 'Client AYLAL illimité' : 'Quota gratuit'})`,
          createdAt: nowIso(),
        },
        ...curr.activityLogs,
      ],
    }));
    return { ok: true, data: { usedTokens: false } };
  }

  if (user.tokens < 1) {
    return {
      ok: false,
      error: 'Quota journalier atteint (3/jour) et 0 token disponible. Achetez un pack ou devenez Client AYLAL.',
    };
  }

  updateDatabase((curr) => ({
    ...curr,
    users: curr.users.map((u) => (u.id === userId ? { ...u, tokens: u.tokens - 1 } : u)),
  }));
  return { ok: true, data: { usedTokens: true } };
}

export function getSocialPostsByUser(userId: string): SocialPost[] {
  return getDatabase().socialPosts.filter((p) => p.userId === userId);
}

export function addSocialPost(
  userId: string,
  post: Omit<SocialPost, 'id' | 'userId'>
): SocialPost {
  const created: SocialPost = { ...post, id: generateId('soc'), userId };
  updateDatabase((curr) => ({
    ...curr,
    socialPosts: [...curr.socialPosts, created],
  }));
  return created;
}

export function generateBatchSocialPosts(userId: string, brandName: string): SocialPost[] {
  const batch: SocialPost[] = [
    { id: generateId('soc'), userId, network: 'Instagram', dayLabel: 'Lun 1', title: `Lancement ${brandName}`, caption: `Nouvelle collection ${brandName} disponible en ligne.`, colorHex: '#BE185D', status: 'scheduled' },
    { id: generateId('soc'), userId, network: 'TikTok', dayLabel: 'Mar 2', title: 'Vidéo IA 10 s', caption: 'Teaser vertical 9:16 généré sur AYLAL Studio.', colorHex: '#0F172A', status: 'scheduled' },
    { id: generateId('soc'), userId, network: 'Facebook', dayLabel: 'Mer 3', title: 'Focus matière', caption: 'Qualité textile confectionnée au Maroc.', colorHex: '#2563EB', status: 'scheduled' },
    { id: generateId('soc'), userId, network: 'Instagram', dayLabel: 'Jeu 4', title: 'Carrousel lookbook', caption: '3 façons de porter la capsule.', colorHex: '#0E8C8A', status: 'scheduled' },
    { id: generateId('soc'), userId, network: 'LinkedIn', dayLabel: 'Ven 5', title: 'Histoire de marque', caption: `Pourquoi nous produisons avec AYLAL.`, colorHex: '#0284C7', status: 'scheduled' },
    { id: generateId('soc'), userId, network: 'Instagram', dayLabel: 'Dim 7', title: 'Coulisses production', caption: 'Contrôle qualité avant expédition.', colorHex: '#7C3AED', status: 'scheduled' },
  ];

  updateDatabase((curr) => ({
    ...curr,
    socialPosts: [...curr.socialPosts.filter((p) => p.userId !== userId), ...batch],
    activityLogs: [
      {
        id: generateId('act'),
        userId,
        summary: `Calendrier social généré (${batch.length} publications)`,
        createdAt: nowIso(),
      },
      ...curr.activityLogs,
    ],
  }));

  return batch;
}

export function getCampaignsByUser(userId: string): AdCampaign[] {
  return getDatabase()
    .campaigns.filter((c) => c.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createAdCampaign(
  userId: string,
  input: Omit<AdCampaign, 'id' | 'userId' | 'createdAt' | 'aylalFeePercent'>
): ServiceResult<AdCampaign> {
  const db = getDatabase();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return { ok: false, error: 'Utilisateur introuvable.' };

  const isAylalClient = user.clientTier === 'aylal_client';
  if (!isAylalClient && user.subscriptionStatus !== 'active') {
    return {
      ok: false,
      error: 'Activez une formule Studio SaaS ou commandez avec AYLAL pour diffuser vos annonces.',
    };
  }

  const feePercent = isAylalClient ? db.settings.adsFeePercent : 12;

  const campaign: AdCampaign = {
    ...input,
    id: generateId('cmp'),
    userId,
    aylalFeePercent: feePercent,
    createdAt: nowIso(),
  };

  updateDatabase((curr) => ({
    ...curr,
    campaigns: [campaign, ...curr.campaigns],
    activityLogs: [
      {
        id: generateId('act'),
        userId,
        summary: `Campagne ${input.channel} lancée (${input.dailyBudgetMad} MAD/jour · Frais ${feePercent} %)`,
        createdAt: nowIso(),
      },
      ...curr.activityLogs,
    ],
  }));

  return { ok: true, data: campaign };
}
