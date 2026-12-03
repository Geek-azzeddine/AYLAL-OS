import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  LayoutGrid,
  Pencil,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  Users,
} from 'lucide-react';
import { AlertBanner, Button, Card, ConfirmDialog, Modal, TextInput } from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import { DEMO_LOGO_SRC, MANNEQUINS } from '../../data/mockData';
import {
  getBrandProject,
  getCatalogProducts,
  saveSimulationSnapshot,
  updateBrandProject,
  updateSyncedStoreProduct,
} from '../../services';
import { AiModelAgeGroup, AiModelProfile, AiModelSkinTone, BrandProjectState } from '../../types';
import { readFileAsDataUrl } from '../../utils/helpers';
import { navigateTo } from '../../utils/router';
import { GarmentSimulator } from './GarmentSimulator';

const AGE_GROUPS: Array<{ value: 'all' | AiModelAgeGroup; label: string }> = [
  { value: 'all', label: 'Tous les âges' },
  { value: '18-25', label: '18–25 ans' },
  { value: '26-40', label: '26–40 ans' },
  { value: '41-55', label: '41–55 ans' },
  { value: '55+', label: '55+ ans' },
];

const SKIN_HEX_MAP: Record<AiModelSkinTone, string> = {
  Clair: '#E6C3A8',
  Olivâtre: '#E3B793',
  Doré: '#D6A378',
  Médium: '#C58F6B',
  Mat: '#B07B56',
  Foncé: '#7A4B33',
};

export function ModelsPage({
  initialView = 'simulator',
  initialSource = 'all',
}: {
  initialView?: 'simulator' | 'gallery';
  initialSource?: 'all' | 'aylal' | 'custom';
}) {
  const { currentUser, refresh } = useStudio();
  const project = currentUser ? getBrandProject(currentUser.id) : null;
  const savedCasting = project?.modelCasting;

  const customFormRef = useRef<HTMLDivElement | null>(null);
  const [activeTab, setActiveTab] = useState<'simulator' | 'gallery'>(initialView);
  const [sourceFilter, setSourceFilter] = useState<'all' | 'aylal' | 'custom'>(initialSource);

  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [sexFilter, setSexFilter] = useState<'all' | 'f' | 'h'>(savedCasting?.preferredSex || 'all');
  const [ageFilter, setAgeFilter] = useState<'all' | AiModelAgeGroup>(
    savedCasting?.preferredAgeGroup || 'all'
  );
  const [morphFilter, setMorphFilter] = useState<string>(savedCasting?.preferredMorph || 'all');
  const [skinFilter, setSkinFilter] = useState<string>(savedCasting?.preferredSkinTone || 'all');
  const [styleFilter, setStyleFilter] = useState<string>(savedCasting?.preferredStyle || 'all');
  const [customNotes, setCustomNotes] = useState<string>(savedCasting?.customNotes || '');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [customModelFormOpen, setCustomModelFormOpen] = useState(false);
  const [editingModelId, setEditingModelId] = useState<number | null>(null);
  const [customModelName, setCustomModelName] = useState('');
  const [customModelSex, setCustomModelSex] = useState<'f' | 'h'>('f');
  const [customModelAge, setCustomModelAge] = useState(26);
  const [customModelMorph, setCustomModelMorph] = useState('Standard');
  const [customModelSkinTone, setCustomModelSkinTone] = useState<AiModelSkinTone>('Médium');
  const [customModelStyle, setCustomModelStyle] = useState('Lookbook personnalisé');
  const [customModelImgSrc, setCustomModelImgSrc] = useState<string | undefined>(undefined);
  const [customModelFeedback, setCustomModelFeedback] = useState<{
    tone: 'success' | 'error';
    msg: string;
  } | null>(null);
  const [modelToDelete, setModelToDelete] = useState<AiModelProfile | null>(null);

  const [spotlightModelId, setSpotlightModelId] = useState<number | null>(null);
  const [spotlightWithLogo, setSpotlightWithLogo] = useState(true);
  const [previewModel, setPreviewModel] = useState<AiModelProfile | null>(null);
  const [previewWithBrand, setPreviewWithBrand] = useState(true);

  useEffect(() => {
    setActiveTab(initialView);
  }, [initialView]);

  useEffect(() => {
    setSourceFilter(initialSource);
  }, [initialSource]);

  const customModelsList = useMemo(() => project?.customModels || [], [project?.customModels]);

  const allModels = useMemo(
    () => [...customModelsList, ...MANNEQUINS],
    [customModelsList]
  );

  const sourceScopedModels = useMemo(() => {
    if (sourceFilter === 'aylal') return MANNEQUINS;
    if (sourceFilter === 'custom') return customModelsList;
    return allModels;
  }, [allModels, customModelsList, sourceFilter]);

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
    return sourceScopedModels.filter((m) => {
      if (sexFilter !== 'all' && m.g !== sexFilter) return false;
      if (ageFilter !== 'all' && m.ageGroup !== ageFilter) return false;
      if (morphFilter !== 'all' && m.morph !== morphFilter) return false;
      if (skinFilter !== 'all' && m.skinToneLabel !== skinFilter) return false;
      if (styleFilter !== 'all' && m.style !== styleFilter) return false;
      return true;
    });
  }, [sourceScopedModels, sexFilter, ageFilter, morphFilter, skinFilter, styleFilter]);

  if (!currentUser || !project) return null;

  const products = getCatalogProducts();
  const currentManId = project.sim.manId;
  const activeMannequin = allModels.find((m) => m.id === currentManId) || MANNEQUINS[0];
  const selectedLogo =
    project.selectedLogoIndex >= 0 ? project.logos[project.selectedLogoIndex] : null;
  const brandLogoSrc = project.sim.logoSrc || selectedLogo?.src || DEMO_LOGO_SRC;
  const isCustomOnlyView = activeTab === 'gallery' && sourceFilter === 'custom';

  const spotlightAylalModel =
    filteredModels.find((m) => m.id === spotlightModelId) ||
    filteredModels.find((m) => m.id === currentManId) ||
    filteredModels[0] ||
    MANNEQUINS[0];

  const spotlightCustomModel =
    customModelsList.find((m) => m.id === spotlightModelId) ||
    customModelsList.find((m) => m.id === currentManId) ||
    customModelsList[0] ||
    null;

  const updateProject = (updater: (curr: BrandProjectState) => BrandProjectState) => {
    updateBrandProject(currentUser.id, updater);
    refresh();
  };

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
    setPreviewModel(null);
    setActiveTab('simulator');
    navigateTo('/models');
  };

  const handleSaveCastingBrief = () => {
    const bestMatch =
      filteredModels[0] ||
      sourceScopedModels.find((m) => sexFilter === 'all' || m.g === sexFilter) ||
      MANNEQUINS[0];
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

  const resetCustomFormFields = () => {
    setEditingModelId(null);
    setCustomModelName('');
    setCustomModelSex('f');
    setCustomModelAge(26);
    setCustomModelMorph('Standard');
    setCustomModelSkinTone('Médium');
    setCustomModelStyle('Lookbook personnalisé');
    setCustomModelImgSrc(undefined);
  };

  const openCreateCustomModelForm = (preloadedImgSrc?: string) => {
    resetCustomFormFields();
    if (preloadedImgSrc) {
      setCustomModelImgSrc(preloadedImgSrc);
    }
    setCustomModelFeedback(null);
    setCustomModelFormOpen(true);
    setTimeout(() => {
      customFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const openEditCustomModelForm = (model: AiModelProfile) => {
    setPreviewModel(null);
    setEditingModelId(model.id);
    setCustomModelName(model.name);
    setCustomModelSex(model.g);
    setCustomModelAge(model.age);
    setCustomModelMorph(model.morph);
    setCustomModelSkinTone(model.skinToneLabel);
    setCustomModelStyle(model.style);
    setCustomModelImgSrc(model.imageSrc);
    setCustomModelFeedback(null);
    setCustomModelFormOpen(true);
    setTimeout(() => {
      customFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const handlePhotoFileSelected = async (file: File | undefined) => {
    if (!file) return;
    try {
      const src = await readFileAsDataUrl(file);
      setCustomModelImgSrc(src);
    } catch {
      setCustomModelFeedback({
        tone: 'error',
        msg: 'Impossible de lire cette image. Utilisez un fichier PNG, JPG ou WEBP.',
      });
    }
  };

  const handleSaveCustomModel = () => {
    if (!customModelName.trim()) {
      setCustomModelFeedback({
        tone: 'error',
        msg: 'Veuillez saisir le nom du mannequin.',
      });
      return;
    }
    if (!customModelImgSrc) {
      setCustomModelFeedback({
        tone: 'error',
        msg: 'Veuillez importer une photo portrait (PNG ou JPG) pour votre mannequin.',
      });
      return;
    }

    const ageGroup: AiModelAgeGroup =
      customModelAge <= 25
        ? '18-25'
        : customModelAge <= 40
          ? '26-40'
          : customModelAge <= 55
            ? '41-55'
            : '55+';

    if (editingModelId !== null) {
      const updatedName = customModelName.trim();
      updateProject((curr) => ({
        ...curr,
        customModels: (curr.customModels || []).map((cm) =>
          cm.id === editingModelId
            ? {
                ...cm,
                name: updatedName,
                g: customModelSex,
                sexLabel: customModelSex === 'f' ? 'Femme' : 'Homme',
                age: customModelAge,
                ageGroup,
                skin: SKIN_HEX_MAP[customModelSkinTone],
                skinToneLabel: customModelSkinTone,
                morph: customModelMorph.trim() || 'Standard',
                style: customModelStyle.trim() || 'Lookbook personnalisé',
                imageSrc: customModelImgSrc,
              }
            : cm
        ),
      }));
      setSpotlightModelId(editingModelId);
      resetCustomFormFields();
      setCustomModelFormOpen(false);
      setCustomModelFeedback({
        tone: 'success',
        msg: `Mannequin « ${updatedName} » mis à jour.`,
      });
      return;
    }

    const newModel: AiModelProfile = {
      id: Date.now(),
      name: customModelName.trim(),
      g: customModelSex,
      sexLabel: customModelSex === 'f' ? 'Femme' : 'Homme',
      age: customModelAge,
      ageGroup,
      skin: SKIN_HEX_MAP[customModelSkinTone],
      skinToneLabel: customModelSkinTone,
      morph: customModelMorph.trim() || 'Standard',
      hair: 'Mannequin personnalisé',
      style: customModelStyle.trim() || 'Lookbook personnalisé',
      pose: 'Photo importée',
      imageSrc: customModelImgSrc,
      isCustom: true,
    };

    updateProject((curr) => ({
      ...curr,
      customModels: [newModel, ...(curr.customModels || [])],
      sim: { ...curr.sim, manId: newModel.id },
    }));
    setSpotlightModelId(newModel.id);
    resetCustomFormFields();
    setCustomModelFormOpen(false);
    setCustomModelFeedback({
      tone: 'success',
      msg: `Mannequin « ${newModel.name} » ajouté et sélectionné pour le simulateur.`,
    });
  };

  const handleConfirmDeleteModel = () => {
    if (!modelToDelete) return;
    const deleted = modelToDelete;
    updateProject((curr) => ({
      ...curr,
      customModels: (curr.customModels || []).filter((cm) => cm.id !== deleted.id),
      sim: {
        ...curr.sim,
        manId: curr.sim.manId === deleted.id ? MANNEQUINS[0].id : curr.sim.manId,
      },
    }));
    if (editingModelId === deleted.id) {
      resetCustomFormFields();
      setCustomModelFormOpen(false);
    }
    if (previewModel?.id === deleted.id) {
      setPreviewModel(null);
    }
    if (spotlightModelId === deleted.id) {
      setSpotlightModelId(null);
    }
    setModelToDelete(null);
    setCustomModelFeedback({
      tone: 'success',
      msg: `Mannequin « ${deleted.name} » supprimé de votre bibliothèque.`,
    });
  };

  const renderCustomModelForm = () => {
    if (!customModelFormOpen) return null;
    const isEditing = editingModelId !== null;
    return (
      <div
        ref={customFormRef}
        className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {isEditing
                ? 'Modifier votre mannequin personnalisé'
                : 'Ajouter votre propre mannequin'}
            </h3>
            <p className="text-xs text-slate-500">
              Portrait 3:4 conseillé (tenue unie de face) pour un placement optimal de votre logo.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setCustomModelFormOpen(false);
              resetCustomFormFields();
            }}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            Fermer
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <label
            className="lg:col-span-3 block border-2 border-dashed border-[#0E8C8A]/45 bg-white hover:bg-[#E6F4F3]/40 rounded-xl p-3 text-center cursor-pointer transition-colors"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handlePhotoFileSelected(e.dataTransfer?.files?.[0]);
            }}
          >
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(e) => {
                handlePhotoFileSelected(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            {customModelImgSrc ? (
              <div className="space-y-2">
                <img
                  src={customModelImgSrc}
                  alt="Aperçu mannequin"
                  className="w-full aspect-[3/4] rounded-lg object-cover object-top border border-slate-200"
                />
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0E8C8A]">
                  <Upload className="w-3 h-3" />
                  Remplacer la photo
                </span>
              </div>
            ) : (
              <div className="py-6 space-y-1.5">
                <Upload className="w-5 h-5 text-[#0E8C8A] mx-auto" />
                <span className="block text-xs font-bold text-slate-800">
                  Déposer ou importer une photo *
                </span>
                <span className="block text-[11px] text-slate-500">PNG, JPG ou WEBP (3:4)</span>
              </div>
            )}
          </label>

          <div className="lg:col-span-9 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-xs font-semibold text-slate-600">Nom du mannequin *</span>
                <TextInput
                  value={customModelName}
                  onChange={(e) => setCustomModelName(e.target.value)}
                  placeholder="ex. Salma · Lookbook Studio"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">Sexe</span>
                <select
                  value={customModelSex}
                  onChange={(e) => setCustomModelSex(e.target.value as 'f' | 'h')}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 min-h-[42px]"
                >
                  <option value="f">Femme</option>
                  <option value="h">Homme</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">Âge</span>
                <TextInput
                  type="number"
                  min={18}
                  max={80}
                  value={customModelAge}
                  onChange={(e) =>
                    setCustomModelAge(Math.min(80, Math.max(18, Number(e.target.value) || 18)))
                  }
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">Morphologie</span>
                <TextInput
                  value={customModelMorph}
                  onChange={(e) => setCustomModelMorph(e.target.value)}
                  placeholder="ex. Athlétique, Standard..."
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">Carnation / Teint</span>
                <select
                  value={customModelSkinTone}
                  onChange={(e) => setCustomModelSkinTone(e.target.value as AiModelSkinTone)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 min-h-[42px]"
                >
                  {(['Clair', 'Olivâtre', 'Doré', 'Médium', 'Mat', 'Foncé'] as const).map((tone) => (
                    <option key={tone} value={tone}>
                      {tone}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-600">Style lookbook</span>
                <TextInput
                  value={customModelStyle}
                  onChange={(e) => setCustomModelStyle(e.target.value)}
                  placeholder="ex. Streetwear, Chic..."
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setCustomModelFormOpen(false);
                  resetCustomFormFields();
                }}
              >
                Annuler
              </Button>
              <Button size="sm" onClick={handleSaveCustomModel}>
                {isEditing ? 'Enregistrer les modifications' : 'Enregistrer ce mannequin'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderSpotlightPreview = (
    model: AiModelProfile,
    headingLabel: string,
    allowEditDelete: boolean
  ) => (
    <Card className="p-4 sm:p-5 bg-gradient-to-br from-white to-[#F4F9F9] border-[#0E8C8A]/25">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-4 lg:col-span-3 space-y-2">
          <div className="relative rounded-xl overflow-hidden bg-[#E6EAF2] aspect-[3/4] border border-slate-200 shadow-sm">
            <img
              src={model.imageSrc}
              alt={`${model.name} — Aperçu`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
            {spotlightWithLogo && (
              <img
                src={brandLogoSrc}
                alt="Logo de votre marque"
                className="absolute left-1/2 top-[43%] -translate-x-1/2 -translate-y-1/2 w-14 h-14 object-contain pointer-events-none"
                style={{ mixBlendMode: 'multiply' }}
              />
            )}
            <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-slate-900 shadow-sm">
              <Sparkles className="w-3 h-3 text-[#0E8C8A]" />
              {model.isCustom ? 'Mon mannequin' : 'IA AYLAL'}
            </span>
          </div>
          <div className="flex rounded-xl border border-slate-200 p-1 bg-white gap-1">
            <button
              type="button"
              onClick={() => setSpotlightWithLogo(true)}
              className={`flex-1 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                spotlightWithLogo
                  ? 'bg-[#0E8C8A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Avec votre logo
            </button>
            <button
              type="button"
              onClick={() => setSpotlightWithLogo(false)}
              className={`flex-1 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                !spotlightWithLogo
                  ? 'bg-[#0E8C8A] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Photo originale
            </button>
          </div>
        </div>

        <div className="md:col-span-8 lg:col-span-9 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0E8C8A]">
                {headingLabel}
              </p>
              <h2 className="text-xl font-extrabold text-slate-900 mt-0.5">{model.name}</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {model.hair} · {model.style}
              </p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setPreviewWithBrand(spotlightWithLogo);
                setPreviewModel(model);
              }}
            >
              <Eye className="w-3.5 h-3.5" />
              Agrandir l’aperçu
            </Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-xl bg-white border border-slate-200 p-2.5">
              <p className="text-slate-400 font-semibold">Sexe</p>
              <p className="font-bold text-slate-900 mt-0.5">{model.sexLabel}</p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-2.5">
              <p className="text-slate-400 font-semibold">Âge</p>
              <p className="font-bold text-slate-900 mt-0.5">{model.age} ans</p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-2.5">
              <p className="text-slate-400 font-semibold">Morphologie</p>
              <p className="font-bold text-slate-900 mt-0.5">{model.morph}</p>
            </div>
            <div className="rounded-xl bg-white border border-slate-200 p-2.5">
              <p className="text-slate-400 font-semibold">Carnation</p>
              <p className="font-bold text-slate-900 mt-0.5 flex items-center gap-1.5">
                <span
                  className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                  style={{ backgroundColor: model.skin }}
                />
                {model.skinToneLabel}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button size="sm" onClick={() => handleSelectModel(model.id)}>
              <Sparkles className="w-3.5 h-3.5" />
              Utiliser dans le simulateur
            </Button>
            {allowEditDelete && model.isCustom && (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => openEditCustomModelForm(model)}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Modifier
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  className="text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300"
                  onClick={() => setModelToDelete(model)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Supprimer
                </Button>
              </>
            )}
          </div>
        </div>
      </div>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#0E8C8A]">
            Casting & Bibliothèque IA
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
            {activeTab === 'simulator'
              ? 'Simulateur mannequins IA'
              : isCustomOnlyView
                ? 'Mes propres Mannequins'
                : sourceFilter === 'aylal'
                  ? 'Mannequins AYLAL'
                  : 'Gallerie mannequins IA'}
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            {activeTab === 'simulator'
              ? 'Visualisez votre logo, vos couleurs et vos coupes sur un mannequin IA AYLAL ou sur votre propre mannequin avant publication.'
              : isCustomOnlyView
                ? 'Prévisualisez vos propres mannequins en haut de page, modifiez ou supprimez-les, puis importez de nouveaux portraits ci-dessous.'
                : 'Prévisualisez les mannequins IA photoréalistes AYLAL et filtrez-les selon les critères de votre marque.'}
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => navigateTo('/store')}>
          Ouvrir Ma boutique
        </Button>
      </div>

      {/* Top UX Navigation Menu: Simulateur mannequins | Gallerie mannequins */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200 p-2"
        role="tablist"
        aria-label="Navigation Casting & Bibliothèque IA"
      >
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'simulator'}
            onClick={() => {
              setActiveTab('simulator');
              navigateTo('/models');
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
              activeTab === 'simulator'
                ? 'bg-[#0E8C8A] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Simulateur mannequins
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'gallery'}
            onClick={() => setActiveTab('gallery')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
              activeTab === 'gallery'
                ? 'bg-[#0E8C8A] text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            Gallerie mannequins
          </button>
        </div>

        <Button
          size="sm"
          variant={customModelFormOpen && editingModelId === null ? 'primary' : 'secondary'}
          onClick={() => {
            if (customModelFormOpen && editingModelId === null) {
              setCustomModelFormOpen(false);
            } else {
              openCreateCustomModelForm();
            }
          }}
        >
          <Plus className="w-3.5 h-3.5" />
          {customModelFormOpen && editingModelId === null
            ? 'Masquer le formulaire'
            : 'Ajouter votre propre mannequin'}
        </Button>
      </div>

      {savedNotice && (
        <AlertBanner tone="success" message={savedNotice} onClose={() => setSavedNotice(null)} />
      )}

      {customModelFeedback && (
        <AlertBanner
          tone={customModelFeedback.tone}
          message={customModelFeedback.msg}
          onClose={() => setCustomModelFeedback(null)}
        />
      )}

      {activeTab === 'simulator' ? (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Atelier de prévisualisation
                </p>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F4F3] px-2.5 py-0.5 text-[11px] font-bold text-[#073938]">
                  {activeMannequin.isCustom ? 'Mon mannequin' : 'Mannequin AYLAL'} :{' '}
                  {activeMannequin.name}
                </span>
              </div>
              <h2 className="text-base font-bold text-slate-900 mt-1">
                Visualiser votre marque sur mannequins IA ou le vôtre
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setSourceFilter('aylal');
                  setActiveTab('gallery');
                  navigateTo('/models/aylal');
                }}
              >
                <Users className="w-3.5 h-3.5" />
                Mannequins AYLAL ({MANNEQUINS.length})
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setSourceFilter('custom');
                  setActiveTab('gallery');
                  navigateTo('/models/custom');
                }}
              >
                <UserCheck className="w-3.5 h-3.5" />
                Mes propres Mannequins ({customModelsList.length})
              </Button>
            </div>
          </div>

          {renderCustomModelForm()}

          <div className="pt-3 border-t border-slate-200 space-y-3">
            <p className="text-xs font-bold text-slate-700">
              Aperçu sur mannequins IA · Palette de couleurs et positionnement de votre logo
            </p>
            <GarmentSimulator
              brandProject={project}
              products={products}
              onUpdateProject={updateProject}
              onSaveSimulation={(p) => {
                saveSimulationSnapshot(currentUser.id, {
                  productId: p.id,
                  productName: p.name,
                  mode: p.mode,
                  colorName: p.mode === 'sublimation' ? null : project.sim.colorName,
                  colorHex: project.sim.colorHex,
                  zone: project.sim.zone,
                  mannequinId: project.sim.manId,
                });
                refresh();
              }}
              onApplyImageToStoreProduct={(syncedProductId, imageDataUrl) => {
                updateSyncedStoreProduct(currentUser.id, syncedProductId, {
                  customImageSrc: imageDataUrl,
                });
                refresh();
              }}
            />
          </div>
        </Card>
      ) : isCustomOnlyView ? (
        /* DEDICATED PREVIEW-FIRST LAYOUT FOR "MES PROPRES MANNEQUINS" */
        <div className="space-y-6">
          {/* Library Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSourceFilter('aylal');
                  navigateTo('/models/aylal');
                }}
                className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer transition-colors"
              >
                Mannequins AYLAL ({MANNEQUINS.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setSourceFilter('custom');
                  navigateTo('/models/custom');
                }}
                className="px-3.5 py-1.5 rounded-xl border border-[#0E8C8A] bg-[#E6F4F3] text-xs font-semibold text-[#073938] cursor-pointer transition-colors"
              >
                Mes propres Mannequins ({customModelsList.length})
              </button>
            </div>
          </div>

          {/* 1. PREVIEW MES PROPRES MANNEQUINS AT THE TOP */}
          {customModelsList.length > 0 ? (
            <div className="space-y-5">
              {spotlightCustomModel &&
                renderSpotlightPreview(
                  spotlightCustomModel,
                  'Aperçu de votre mannequin sélectionné',
                  true
                )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {customModelsList.map((m) => {
                  const active = currentManId === m.id;
                  const inSpotlight = spotlightCustomModel?.id === m.id;
                  return (
                    <Card
                      key={m.id}
                      className={`space-y-3 flex flex-col justify-between ${
                        inSpotlight || active
                          ? 'border-[#0E8C8A] ring-2 ring-[#0E8C8A]/20'
                          : ''
                      }`}
                    >
                      <div className="space-y-3">
                        <div
                          className="group relative rounded-xl overflow-hidden bg-[#E6EAF2] aspect-[3/4] cursor-pointer"
                          onClick={() => setSpotlightModelId(m.id)}
                        >
                          <img
                            src={m.imageSrc}
                            alt={`${m.name} — ${m.sexLabel}, ${m.age} ans`}
                            className="w-full h-full object-cover object-top transition-transform duration-200 group-hover:scale-[1.02]"
                          />
                          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/95 text-slate-900 shadow-sm">
                              <UserCheck className="w-3 h-3 text-[#0E8C8A]" />
                              Mon mannequin
                            </span>
                          </div>
                          <span className="absolute top-2.5 right-2.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-900/80 text-white tabular-nums">
                            {m.age} ans
                          </span>
                          <div className="absolute inset-x-2.5 bottom-2.5 flex justify-end">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPreviewWithBrand(true);
                                setPreviewModel(m);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900/85 hover:bg-slate-900 text-white px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Aperçu
                            </button>
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h2 className="text-base font-bold text-slate-900 truncate">{m.name}</h2>
                            <span
                              className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                              style={{ backgroundColor: m.skin }}
                              title={`Teint : ${m.skinToneLabel}`}
                            />
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">{m.style}</p>
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                              {m.sexLabel}
                            </span>
                            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                              {m.morph}
                            </span>
                            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                              Teint {m.skinToneLabel}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 pt-1">
                        <div className="grid grid-cols-3 gap-1.5">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setSpotlightModelId(m.id);
                              setPreviewWithBrand(true);
                              setPreviewModel(m);
                            }}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Aperçu
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => openEditCustomModelForm(m)}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Modifier
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            className="text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300"
                            onClick={() => setModelToDelete(m)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Suppr.
                          </Button>
                        </div>
                        <Button
                          fullWidth
                          size="sm"
                          variant={active ? 'primary' : 'secondary'}
                          onClick={() => handleSelectModel(m.id)}
                        >
                          {active && <Check className="w-3.5 h-3.5" />}
                          {active
                            ? 'Actif · Ouvrir simulateur'
                            : 'Utiliser dans le simulateur'}
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          ) : (
            <Card className="p-6 text-center space-y-2 bg-slate-50/70">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0E8C8A]">
                Aperçu Mes propres Mannequins (0)
              </p>
              <h2 className="text-base font-bold text-slate-900">
                Aucun mannequin personnalisé importé pour le moment
              </h2>
              <p className="text-xs text-slate-600 max-w-lg mx-auto">
                Dès que vous importez un portrait ci-dessous, il s’affiche ici en aperçu avec votre logo, prêt à être modifié, supprimé ou testé dans le simulateur.
              </p>
            </Card>
          )}

          {/* 2. UNDER IT: IMPORTER UN NOUVEAU PORTRAIT / AJOUTER VOTRE PROPRE MANNEQUIN */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Ajouter votre propre mannequin
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Importez un nouveau portrait PNG ou JPG pour le tester sur vos collections.
                </p>
              </div>
              {!customModelFormOpen && (
                <Button size="sm" onClick={() => openCreateCustomModelForm()}>
                  <Plus className="w-3.5 h-3.5" />
                  Ajouter votre propre mannequin
                </Button>
              )}
            </div>

            {customModelFormOpen ? (
              renderCustomModelForm()
            ) : (
              <label
                className="block border-2 border-dashed border-[#0E8C8A]/45 bg-[#E6F4F3]/35 hover:bg-[#E6F4F3]/65 rounded-2xl p-6 text-center cursor-pointer transition-colors"
                onDragOver={(e) => e.preventDefault()}
                onDrop={async (e) => {
                  e.preventDefault();
                  const file = e.dataTransfer?.files?.[0];
                  if (!file) return;
                  try {
                    const src = await readFileAsDataUrl(file);
                    openCreateCustomModelForm(src);
                  } catch {
                    openCreateCustomModelForm();
                  }
                }}
              >
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    try {
                      const src = await readFileAsDataUrl(file);
                      openCreateCustomModelForm(src);
                    } catch {
                      openCreateCustomModelForm();
                    }
                  }}
                />
                <Upload className="w-6 h-6 text-[#0E8C8A] mx-auto mb-1.5" />
                <span className="block text-sm font-bold text-slate-900">
                  Importer un nouveau portrait PNG ou JPG
                </span>
                <span className="block text-xs text-slate-600 mt-0.5">
                  Glissez-déposez votre image ici ou cliquez pour choisir un fichier (portrait 3:4 conseillé)
                </span>
              </label>
            )}
          </Card>
        </div>
      ) : (
        /* MANNEQUINS AYLAL GALLERY + COMPACT CASTING CRITERIA + IMMEDIATE LIVE PREVIEW */
        <div className="space-y-6">
          {/* Source sub-navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['all', `Tous (${allModels.length})`],
                  ['aylal', `Mannequins AYLAL (${MANNEQUINS.length})`],
                  ['custom', `Mes propres Mannequins (${customModelsList.length})`],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => {
                    setSourceFilter(val);
                    if (val === 'aylal') navigateTo('/models/aylal');
                    else if (val === 'custom') navigateTo('/models/custom');
                  }}
                  className={`px-3.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    sourceFilter === val
                      ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {customModelFormOpen && <Card>{renderCustomModelForm()}</Card>}

          {/* Compact Casting Criteria Bar at the top */}
          <Card className="space-y-3" padding="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#0E8C8A]" />
                <h2 className="text-sm font-bold text-slate-900">
                  Choisir les critères du mannequin
                </h2>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Réinitialiser
                </button>
                <button
                  type="button"
                  onClick={() => setFiltersExpanded((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E8C8A] hover:underline cursor-pointer"
                >
                  {filtersExpanded ? (
                    <>
                      Moins de critères <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      Plus de critères <ChevronDown className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                  Sexe
                </span>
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
                    className={`px-3 py-1 rounded-full border text-xs font-semibold cursor-pointer transition-colors ${
                      sexFilter === val
                        ? 'border-[#0E8C8A] bg-[#E6F4F3] text-[#073938]'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                  Âge
                </span>
                {AGE_GROUPS.map((ag) => (
                  <button
                    key={ag.value}
                    type="button"
                    onClick={() => setAgeFilter(ag.value)}
                    className={`px-2.5 py-1 rounded-full border text-xs font-semibold cursor-pointer transition-colors ${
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

            {filtersExpanded && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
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

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex-1 min-w-[240px]">
                    <TextInput
                      value={customNotes}
                      onChange={(e) => setCustomNotes(e.target.value)}
                      placeholder="Précision casting (ex. cheveux bouclés, barbe, expression souriante)…"
                    />
                  </div>
                  <Button size="sm" variant="secondary" onClick={handleSaveCastingBrief}>
                    <UserCheck className="w-4 h-4" />
                    Enregistrer ces préférences
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {/* Live Spotlight Preview of selected Mannequin AYLAL */}
          {filteredModels.length > 0 &&
            renderSpotlightPreview(
              spotlightAylalModel,
              spotlightAylalModel.isCustom
                ? 'Aperçu · Mon mannequin'
                : 'Aperçu Mannequins AYLAL',
              true
            )}

          <div className="flex items-center justify-between text-xs text-slate-600">
            <span className="font-semibold">
              {filteredModels.length} mannequin{filteredModels.length > 1 ? 's' : ''} IA
              correspondant{filteredModels.length > 1 ? 's' : ''}
            </span>
            <span>Rendu studio photoréaliste · Portrait 3:4</span>
          </div>

          {filteredModels.length === 0 ? (
            <Card className="text-center py-10 space-y-3">
              <p className="text-sm font-semibold text-slate-800">
                Aucun mannequin ne combine exactement tous ces filtres simultanément.
              </p>
              <p className="text-xs text-slate-500">
                Élargissez un critère (âge ou morphologie) ou réinitialisez les filtres.
              </p>
              <div className="flex justify-center gap-2">
                <Button size="sm" variant="secondary" onClick={handleResetFilters}>
                  Réinitialiser les filtres ({sourceScopedModels.length})
                </Button>
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredModels.map((m) => {
                const active = currentManId === m.id;
                const inSpotlight = spotlightAylalModel?.id === m.id;
                return (
                  <Card
                    key={m.id}
                    className={`space-y-3 flex flex-col justify-between ${
                      inSpotlight || active
                        ? 'border-[#0E8C8A] ring-2 ring-[#0E8C8A]/20'
                        : ''
                    }`}
                  >
                    <div className="space-y-3">
                      <div
                        className="group relative rounded-xl overflow-hidden bg-[#E6EAF2] aspect-[3/4] cursor-pointer"
                        onClick={() => setSpotlightModelId(m.id)}
                      >
                        <img
                          src={m.imageSrc}
                          alt={`${m.name} — ${m.sexLabel}, ${m.age} ans, ${m.morph}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top transition-transform duration-200 group-hover:scale-[1.02]"
                        />
                        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/90 text-slate-900 shadow-sm">
                            <Sparkles className="w-3 h-3 text-[#0E8C8A]" />
                            {m.isCustom ? 'Mon mannequin' : 'IA Réel'}
                          </span>
                        </div>
                        <span className="absolute top-2.5 right-2.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-900/80 text-white tabular-nums">
                          {m.age} ans
                        </span>
                        <div className="absolute inset-x-2.5 bottom-2.5 flex justify-end">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPreviewWithBrand(true);
                              setPreviewModel(m);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900/85 hover:bg-slate-900 text-white px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Aperçu
                          </button>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="text-base font-bold text-slate-900 truncate">{m.name}</h2>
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
                          {!m.isCustom && (
                            <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500">
                              Dos & 3/4 · bientôt
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      {m.isCustom && (
                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => openEditCustomModelForm(m)}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Modifier
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            className="text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300"
                            onClick={() => setModelToDelete(m)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Supprimer
                          </Button>
                        </div>
                      )}
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setSpotlightModelId(m.id);
                            setPreviewWithBrand(true);
                            setPreviewModel(m);
                          }}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Aperçu
                        </Button>
                        <Button
                          fullWidth
                          size="sm"
                          variant={active ? 'primary' : 'secondary'}
                          onClick={() => handleSelectModel(m.id)}
                        >
                          {active && <Check className="w-3.5 h-3.5" />}
                          {active ? 'Ouvrir simulateur' : 'Utiliser dans le simulateur'}
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          <Card className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">
              Comment fonctionnent les mannequins IA AYLAL
            </h2>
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
      )}

      {/* Quick Preview Lightbox Modal */}
      <Modal
        open={Boolean(previewModel)}
        title={previewModel ? `Aperçu · ${previewModel.name}` : 'Aperçu mannequin'}
        onClose={() => setPreviewModel(null)}
        maxWidth="max-w-2xl"
      >
        {previewModel && (
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
            <div className="sm:col-span-6 space-y-2.5">
              <div className="relative rounded-xl overflow-hidden bg-[#E6EAF2] aspect-[3/4] border border-slate-200">
                <img
                  src={previewModel.imageSrc}
                  alt={previewModel.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
                {previewWithBrand && (
                  <img
                    src={brandLogoSrc}
                    alt="Aperçu logo"
                    className="absolute left-1/2 top-[43%] -translate-x-1/2 -translate-y-1/2 w-16 h-16 object-contain pointer-events-none"
                    style={{ mixBlendMode: 'multiply' }}
                  />
                )}
              </div>
              <div className="flex rounded-xl border border-slate-200 p-1 bg-slate-50 gap-1">
                <button
                  type="button"
                  onClick={() => setPreviewWithBrand(true)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    previewWithBrand
                      ? 'bg-[#0E8C8A] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Avec votre logo
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewWithBrand(false)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    !previewWithBrand
                      ? 'bg-[#0E8C8A] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Photo originale
                </button>
              </div>
            </div>

            <div className="sm:col-span-6 space-y-4">
              <div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#E6F4F3] text-[#073938]">
                  <Sparkles className="w-3 h-3 text-[#0E8C8A]" />
                  {previewModel.isCustom ? 'Mon mannequin' : 'Mannequin IA AYLAL'}
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 mt-2">
                  {previewModel.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {previewModel.hair} · {previewModel.style}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                  <p className="text-slate-400 font-semibold">Sexe</p>
                  <p className="font-bold text-slate-900 mt-0.5">{previewModel.sexLabel}</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                  <p className="text-slate-400 font-semibold">Âge</p>
                  <p className="font-bold text-slate-900 mt-0.5">{previewModel.age} ans</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                  <p className="text-slate-400 font-semibold">Morphologie</p>
                  <p className="font-bold text-slate-900 mt-0.5">{previewModel.morph}</p>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5">
                  <p className="text-slate-400 font-semibold">Carnation</p>
                  <p className="font-bold text-slate-900 mt-0.5 flex items-center gap-1.5">
                    <span
                      className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                      style={{ backgroundColor: previewModel.skin }}
                    />
                    {previewModel.skinToneLabel}
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <Button fullWidth onClick={() => handleSelectModel(previewModel.id)}>
                  <Sparkles className="w-4 h-4" />
                  Ouvrir dans le simulateur
                </Button>
                {previewModel.isCustom && (
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => openEditCustomModelForm(previewModel)}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Modifier
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      className="text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300"
                      onClick={() => setModelToDelete(previewModel)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Supprimer
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(modelToDelete)}
        title="Supprimer ce mannequin ?"
        message={
          modelToDelete
            ? `Voulez-vous vraiment supprimer « ${modelToDelete.name} » de Mes propres Mannequins ? S'il est actif dans le simulateur, le mannequin AYLAL par défaut sera sélectionné.`
            : ''
        }
        confirmLabel="Supprimer"
        danger
        onConfirm={handleConfirmDeleteModel}
        onCancel={() => setModelToDelete(null)}
      />
    </div>
  );
}
