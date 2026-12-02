import React, { useState } from 'react';
import { Calendar, Plus, Sparkles } from 'lucide-react';
import { AlertBanner, Button, Card, FormField, Modal, SelectInput, TextArea, TextInput } from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import { addSocialPost, generateBatchSocialPosts, getSocialPostsByUser } from '../../services';
import { SocialPost } from '../../types';

const NETWORKS: Array<'Tous' | SocialPost['network']> = [
  'Tous',
  'Instagram',
  'Facebook',
  'TikTok',
  'LinkedIn',
];

const NETWORK_COLORS: Record<SocialPost['network'], string> = {
  Instagram: '#BE185D',
  Facebook: '#2563EB',
  TikTok: '#0F172A',
  LinkedIn: '#0E8C8A',
};

export function SocialMediaPage() {
  const { currentUser, refresh } = useStudio();
  const [networkFilter, setNetworkFilter] = useState<'Tous' | SocialPost['network']>('Tous');
  const [modalOpen, setModalOpen] = useState(false);
  const [newPost, setNewPost] = useState<{
    network: SocialPost['network'];
    dayLabel: string;
    title: string;
    caption: string;
  }>({
    network: 'Instagram',
    dayLabel: 'Sam 13',
    title: '',
    caption: '',
  });
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!currentUser) return null;

  const isAylal = currentUser.clientTier === 'aylal_client';
  const posts = getSocialPostsByUser(currentUser.id);
  const filtered =
    networkFilter === 'Tous' ? posts : posts.filter((p) => p.network === networkFilter);

  const handleBatchAi = () => {
    const generated = generateBatchSocialPosts(currentUser.id, currentUser.companyName);
    refresh();
    setFeedback(`${generated.length} publications planifiées automatiquement par l’IA sur 14 jours.`);
  };

  const handleAddPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPost.title.trim()) return;
    addSocialPost(currentUser.id, {
      network: newPost.network,
      dayLabel: newPost.dayLabel,
      title: newPost.title.trim(),
      caption: newPost.caption.trim() || `Nouvelle publication ${currentUser.companyName}`,
      colorHex: NETWORK_COLORS[newPost.network],
      status: 'scheduled',
    });
    refresh();
    setNewPost({ network: 'Instagram', dayLabel: 'Dim 14', title: '', caption: '' });
    setModalOpen(false);
    setFeedback('Publication ajoutée au calendrier.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Social media · Planification
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Calendrier éditorial sur 14 jours pour Instagram, Facebook, TikTok et LinkedIn.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={handleBatchAi}>
            <Sparkles className="w-4 h-4 text-[#0E8C8A]" />
            Générer avec l’IA
          </Button>
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="w-4 h-4" />
            Ajouter un post
          </Button>
        </div>
      </div>

      {feedback && (
        <AlertBanner tone="success" message={feedback} onClose={() => setFeedback(null)} />
      )}

      <Card className="bg-[#073938] text-white border-[#073938] flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#E8A33D]">
            {isAylal ? 'Formule Pro AYLAL incluse' : 'Mode Freemium Studio'}
          </p>
          <p className="text-sm text-teal-100 mt-0.5">
            {isAylal
              ? 'Publication multi-réseaux illimitée et suggestions de légendes adaptées au Maroc.'
              : 'Planification jusqu’à 10 posts par mois (passez Client AYLAL pour débloquer l’automatisation illimitée).'}
          </p>
        </div>
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-white/15 tabular-nums">
          {posts.length} posts planifiés
        </span>
      </Card>

      <div className="flex flex-wrap gap-2">
        {NETWORKS.map((net) => {
          const active = networkFilter === net;
          return (
            <button
              key={net}
              type="button"
              onClick={() => setNetworkFilter(net)}
              className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold cursor-pointer ${
                active
                  ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {net}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <Card className="text-center py-10 space-y-3">
          <Calendar className="w-8 h-8 text-[#0E8C8A] mx-auto" />
          <p className="text-sm text-slate-600">
            Aucune publication planifiée sur ce filtre. Cliquez sur « Générer avec l’IA » pour remplir votre calendrier de 14 jours.
          </p>
          <Button onClick={handleBatchAi}>Générer le calendrier IA</Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((post) => (
            <Card key={post.id} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[11px] font-bold px-2.5 py-0.5 rounded-full text-white"
                  style={{ backgroundColor: post.colorHex }}
                >
                  {post.network}
                </span>
                <span className="text-xs font-bold text-slate-500">{post.dayLabel}</span>
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900">{post.title}</h3>
                <p className="text-xs text-slate-600 mt-1">{post.caption}</p>
              </div>
              <div className="pt-1 flex items-center justify-between text-[11px] font-semibold text-emerald-700">
                <span>Statut : Programmé</span>
                <span>Auto-publier</span>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} title="Planifier une publication" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleAddPost} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Réseau">
              <SelectInput
                value={newPost.network}
                onChange={(e) =>
                  setNewPost((p) => ({ ...p, network: e.target.value as SocialPost['network'] }))
                }
              >
                <option value="Instagram">Instagram</option>
                <option value="Facebook">Facebook</option>
                <option value="TikTok">TikTok</option>
                <option value="LinkedIn">LinkedIn</option>
              </SelectInput>
            </FormField>
            <FormField label="Jour">
              <TextInput
                value={newPost.dayLabel}
                onChange={(e) => setNewPost((p) => ({ ...p, dayLabel: e.target.value }))}
              />
            </FormField>
          </div>
          <FormField label="Titre du visuel" required>
            <TextInput
              value={newPost.title}
              onChange={(e) => setNewPost((p) => ({ ...p, title: e.target.value }))}
              placeholder="ex. Lancement Hoodie 460g"
            />
          </FormField>
          <FormField label="Légende">
            <TextArea
              rows={3}
              value={newPost.caption}
              onChange={(e) => setNewPost((p) => ({ ...p, caption: e.target.value }))}
              placeholder="Texte de la publication..."
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit">Planifier</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
