import { useMemo, useState } from 'react';
import { Check, RotateCcw, Sparkles, SlidersHorizontal, UserCheck } from 'lucide-react';
import { AlertBanner, Button, Card, TextInput } from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import { MANNEQUINS } from '../../data/mockData';
import { getBrandProject, updateBrandProject } from '../../services';
import { AiModelAgeGroup } from '../../types';
import { navigateTo } from '../../utils/router';

const AGE_GROUPS: Array<{ value: 'all' | AiModelAgeGroup; label: string }> = [
  { value: 'all', label: 'Tous les âges' },
  { value: '18-25', label: 'Jeune (18–25 ans)' },
  { value: '26-40', label: 'Adulte (26–40 ans)' },
  { value: '41-55', label: 'Mature (41–55 ans)' },
  { value: '55+', label: 'Senior (55+ ans)' },
];

export function ModelsPage() {
  const { currentUser, refresh } = useStudio();
  if (!currentUser) return null;

  const project = getBrandProject(currentUser.id);
  const currentManId = project.sim.manId;
  const savedCasting = project.modelCasting;

  const [sexFilter, setSexFilter] = useState<'all' | 'f' | 'h'>(savedCasting?.preferredSex || 'all');
  const [ageFilter, setAgeFilter] = useState<'all' | AiModelAgeGroup>(
    savedCasting?.preferredAgeGroup || 'all'
  );
  const [morphFilter, setMorphFilter] = useState<string>(savedCasting?.preferredMorph || 'all');
  const [skinFilter, setSkinFilter] = useState<string>(savedCasting?.preferredSkinTone || 'all');
  const [styleFilter, setStyleFilter] = useState<string>(savedCasting?.preferredStyle || 'all');
  const [customNotes, setCustomNotes] = useState<string>(savedCasting?.customNotes || '');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const morphOptions = useMemo(
    () => Array.from(new Set(MANNEQUINS.map((m) => m.morph))),
    []
  );
  const skinOptions = useMemo(
    () => Array.from(new Set(MANNEQUINS.map((m) => m.skinToneLabel))),
    []
  );
  const styleOptions = useMemo(
    () => Array.from(new Set(MANNEQUINS.map((m) => m.style))),
    []
  );

  const filteredModels = useMemo(() => {
    return MANNEQUINS.filter((m) => {
      if (sexFilter !== 'all' && m.g !== sexFilter) return false;
      if (ageFilter !== 'all' && m.ageGroup !== ageFilter) return false;
      if (morphFilter !== 'all' && m.morph !== morphFilter) return false;
      if (skinFilter !== 'all' && m.skinToneLabel !== skinFilter) return false;
      if (styleFilter !== 'all' && m.style !== styleFilter) return false;
      return true;
    });
  }, [sexFilter, ageFilter, morphFilter, skinFilter, styleFilter]);

  const handleResetFilters = () => {
    setSexFilter('all');
    setAgeFilter('all');
    setMorphFilter('all');
    setSkinFilter('all');
    setStyleFilter('all');
    setCustomNotes('');
  };

  const handleSelectModel = (manId: number) => {
    updateBrandProject(currentUser.id, (curr) => ({
      ...curr,
      sim: { ...curr.sim, manId },
    }));
    refresh();
    navigateTo('/brand', { step: '5', man: String(manId) });
  };

  const handleSaveCastingBrief = () => {
    const bestMatch = filteredModels[0] || MANNEQUINS.find((m) => sexFilter === 'all' || m.g === sexFilter) || MANNEQUINS[0];
    updateBrandProject(currentUser.id, (curr) => ({
      ...curr,
      modelCasting: {
        preferredSex: sexFilter,
        preferredAgeGroup: ageFilter,
        preferredMorph: morphFilter,
        preferredSkinTone: skinFilter,
        preferredStyle: styleFilter,
        customNotes: customNotes.trim(),
      },
      sim: {
        ...curr.sim,
        manId: bestMatch.id,
      },
    }));
    refresh();
    setSavedNotice(
      `Préférences de casting enregistrées pour « ${project.brandName} ». Mannequin recommandé sélectionné : ${bestMatch.name}.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0E8C8A]">
            Casting & Bibliothèque IA
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
            Mannequins IA photoréalistes
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            Sélectionnez votre mannequin selon le sexe, l’âge, la morphologie, la carnation et le style de votre collection (aucun droit à l’image individuel à gérer).
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => navigateTo('/brand', { step: '5' })}>
          Ouvrir le simulateur
        </Button>
      </div>

      {savedNotice && (
        <AlertBanner tone="success" message={savedNotice} onClose={() => setSavedNotice(null)} />
      )}

      {/* Interactive Casting Controls: Sex, Age, Morphology, Skin tone, Style */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#0E8C8A]" />
            <h2 className="text-base font-bold text-slate-900">
              Choisir les critères du mannequin
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Réinitialiser
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Sexe</p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['all', 'Tous'],
                  ['f', 'Femme'],
                  ['h', 'Homme'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setSexFilter(val)}
                  className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold cursor-pointer transition-colors ${
                    sexFilter === val
                      ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Tranche d’âge</p>
            <div className="flex flex-wrap gap-2">
              {AGE_GROUPS.map((ag) => (
                <button
                  key={ag.value}
                  type="button"
                  onClick={() => setAgeFilter(ag.value)}
                  className={`px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer transition-colors ${
                    ageFilter === ag.value
                      ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {ag.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1 border-t border-slate-100">
          <label className="block space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Morphologie
            </span>
            <select
              value={morphFilter}
              onChange={(e) => setMorphFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0E8C8A]"
            >
              <option value="all">Toutes morphologies</option>
              {morphOptions.map((morph) => (
                <option key={morph} value={morph}>
                  {morph}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Carnation / Teint
            </span>
            <select
              value={skinFilter}
              onChange={(e) => setSkinFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0E8C8A]"
            >
              <option value="all">Toutes carnations</option>
              {skinOptions.map((skin) => (
                <option key={skin} value={skin}>
                  {skin}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Style lookbook
            </span>
            <select
              value={styleFilter}
              onChange={(e) => setStyleFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0E8C8A]"
            >
              <option value="all">Tous les styles</option>
              {styleOptions.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex-1 min-w-[240px]">
            <TextInput
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              placeholder="Précision casting (ex. cheveux bouclés, barbe, expression souriante, shooting streetwear)…"
            />
          </div>
          <Button size="sm" variant="secondary" onClick={handleSaveCastingBrief}>
            <UserCheck className="w-4 h-4" />
            Enregistrer ces préférences
          </Button>
        </div>
      </Card>

      {/* Results count */}
      <div className="flex items-center justify-between text-xs text-slate-600">
        <span className="font-semibold">
          {filteredModels.length} mannequin{filteredModels.length > 1 ? 's' : ''} IA correspondant
          {filteredModels.length > 1 ? 's' : ''}
        </span>
        <span>Rendu studio photoréaliste · Portrait 3:4</span>
      </div>

      {filteredModels.length === 0 ? (
        <Card className="text-center py-10 space-y-3">
          <p className="text-sm font-semibold text-slate-800">
            Aucun mannequin ne combine exactement tous ces filtres simultanément.
          </p>
          <p className="text-xs text-slate-500">
            Élargissez un critère (âge ou morphologie) ou enregistrez vos préférences de casting pour votre boutique.
          </p>
          <div className="flex justify-center gap-2">
            <Button size="sm" variant="secondary" onClick={handleResetFilters}>
              Afficher tous les mannequins ({MANNEQUINS.length})
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredModels.map((m) => {
            const active = currentManId === m.id;
            return (
              <Card
                key={m.id}
                className={`space-y-3 flex flex-col justify-between ${
                  active ? 'border-[#0E8C8A] ring-2 ring-[#0E8C8A]/20' : ''
                }`}
              >
                <div className="space-y-3">
                  <div className="relative rounded-xl overflow-hidden bg-[#E6EAF2] aspect-[3/4]">
                    <img
                      src={m.imageSrc}
                      alt={`${m.name} — ${m.sexLabel}, ${m.age} ans, ${m.morph}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/90 text-slate-900 shadow-sm">
                        <Sparkles className="w-3 h-3 text-[#0E8C8A]" />
                        IA Réel
                      </span>
                    </div>
                    <span className="absolute top-2.5 right-2.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-900/80 text-white tabular-nums">
                      {m.age} ans
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-bold text-slate-900">{m.name}</h2>
                      <span
                        className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: m.skin }}
                        title={`Teint : ${m.skinToneLabel}`}
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {m.hair} · {m.style}
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {m.sexLabel}
                      </span>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {m.ageGroup} ans
                      </span>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {m.morph}
                      </span>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        Teint {m.skinToneLabel}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                        {m.pose}
                      </span>
                      <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500">
                        Dos & 3/4 · bientôt
                      </span>
                    </div>
                  </div>
                </div>

                <Button
                  fullWidth
                  size="sm"
                  variant={active ? 'primary' : 'secondary'}
                  onClick={() => handleSelectModel(m.id)}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                  {active ? 'Utilisé · Ouvrir le simulateur' : 'Utiliser dans le simulateur'}
                </Button>
              </Card>
            );
          })}
        </div>
      )}

      <Card className="space-y-3">
        <h2 className="text-base font-bold text-slate-900">Comment fonctionnent les mannequins IA AYLAL</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl border border-slate-200 p-4">
            <p className="font-bold text-slate-900">Casting sur mesure par sexe & âge</p>
            <p className="text-xs text-slate-600 mt-1">
              Chaque mannequin possède un profil complet (sexe, tranche d’âge, morphologie, carnation) pour correspondre précisément à la clientèle cible de votre boutique.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-4">
            <p className="font-bold text-slate-900">Cohérence sur toute votre boutique</p>
            <p className="text-xs text-slate-600 mt-1">
              Le mannequin sélectionné dans le simulateur sert de référence visuelle lors de la génération de vos fiches produits WooCommerce et de vos shootings vidéo.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
