import React, { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { LiveAylalProductsPanel } from '../../components/LiveAylalProductsPanel';
import { ProductIconSvg } from '../../components/SvgAssets';
import {
  AlertBanner,
  Button,
  Card,
  ConfirmDialog,
  FormField,
  Modal,
  SelectInput,
  TextInput,
} from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import { deleteCatalogProduct, getCatalogProducts, saveCatalogProduct } from '../../services';
import { CatalogProduct, ProductGender, ProductMode, ProductShape } from '../../types';

export function AdminProductsPage() {
  const { refresh } = useStudio();
  const products = getCatalogProducts(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | undefined>(undefined);
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [category, setCategory] = useState('T-Shirts & Débardeurs');
  const [shape, setShape] = useState<ProductShape>('tee');
  const [gender, setGender] = useState<ProductGender>('unisexe');
  const [style, setStyle] = useState('streetwear');
  const [mode, setMode] = useState<ProductMode>('marking');
  const [moq, setMoq] = useState(200);
  const [isActive, setIsActive] = useState(true);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(undefined);
    setSku(`AYL-NW-${products.length + 1}`);
    setName('');
    setNameEn('');
    setCategory('T-Shirts & Débardeurs');
    setShape('tee');
    setGender('unisexe');
    setStyle('streetwear');
    setMode('marking');
    setMoq(200);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (p: CatalogProduct) => {
    setEditingId(p.id);
    setSku(p.sku);
    setName(p.name);
    setNameEn(p.nameEn);
    setCategory(p.category);
    setShape(p.shape);
    setGender(p.gender);
    setStyle(p.style);
    setMode(p.mode);
    setMoq(p.moq);
    setIsActive(p.isActive);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = saveCatalogProduct({
      id: editingId,
      sku,
      name,
      nameEn: nameEn || name,
      category,
      shape,
      gender,
      style,
      mode,
      moq,
      sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
      isActive,
    });
    if (!res.ok) return;
    refresh();
    setModalOpen(false);
    setFeedback(`Produit « ${name} » enregistré dans le catalogue sans prix public.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Catalogue textile AYLAL
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Conformément au cahier des charges, aucun prix public n’est affiché aux visiteurs : les chiffrages se font sur devis Sanaa.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" />
          Ajouter un produit
        </Button>
      </div>

      {feedback && (
        <AlertBanner tone="success" message={feedback} onClose={() => setFeedback(null)} />
      )}

      <LiveAylalProductsPanel mode="admin" />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {products.map((p) => (
          <Card key={p.id} className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-16 h-16 rounded-xl bg-[#F4F6F9] p-1.5 shrink-0">
                <ProductIconSvg shape={p.shape} className="w-full h-full" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-slate-400">{p.sku}</span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      p.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {p.isActive ? 'Actif' : 'Masqué'}
                  </span>
                </div>
                <h2 className="font-bold text-sm text-slate-900 truncate mt-0.5">{p.name}</h2>
                <p className="text-xs text-slate-500">
                  {p.category} · {p.gender} ·{' '}
                  {p.mode === 'sublimation' ? 'Sublimation' : 'Marquage'}
                </p>
                <p className="text-xs font-semibold text-[#0E8C8A] mt-1">
                  {p.moq > 0 ? `MOQ ${p.moq} pièces` : 'Quantité libre'} · Sur devis
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1 border-t border-slate-100">
              <Button size="sm" variant="secondary" onClick={() => openEdit(p)}>
                <Pencil className="w-3.5 h-3.5" />
                Modifier
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setDeleteId(p.id)}>
                <Trash2 className="w-3.5 h-3.5 text-red-600" />
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={modalOpen}
        title={editingId ? 'Modifier le produit' : 'Nouveau produit textile'}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Référence SKU" required>
              <TextInput value={sku} onChange={(e) => setSku(e.target.value)} />
            </FormField>
            <FormField label="Catégorie">
              <TextInput value={category} onChange={(e) => setCategory(e.target.value)} />
            </FormField>
          </div>
          <FormField label="Nom (FR)" required>
            <TextInput value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <div className="grid grid-cols-3 gap-3">
            <FormField label="Coupe SVG">
              <SelectInput
                value={shape}
                onChange={(e) => setShape(e.target.value as ProductShape)}
              >
                <option value="tee">T-shirt / Maillot</option>
                <option value="polo">Polo</option>
                <option value="hoodie">Hoodie</option>
                <option value="sweat">Sweat</option>
                <option value="pants">Jogging</option>
                <option value="short">Short</option>
                <option value="jacket">Veste</option>
              </SelectInput>
            </FormField>
            <FormField label="Genre">
              <SelectInput
                value={gender}
                onChange={(e) => setGender(e.target.value as ProductGender)}
              >
                <option value="unisexe">Unisexe</option>
                <option value="homme">Homme</option>
                <option value="femme">Femme</option>
                <option value="enfant">Enfant</option>
              </SelectInput>
            </FormField>
            <FormField label="Technique">
              <SelectInput
                value={mode}
                onChange={(e) => setMode(e.target.value as ProductMode)}
              >
                <option value="marking">Marquage</option>
                <option value="sublimation">Sublimation</option>
              </SelectInput>
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="MOQ (pièces)">
              <TextInput
                type="number"
                min={0}
                value={moq}
                onChange={(e) => setMoq(Math.max(0, Number(e.target.value) || 0))}
              />
            </FormField>
            <FormField label="Mots-clés style">
              <TextInput value={style} onChange={(e) => setStyle(e.target.value)} />
            </FormField>
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#0E8C8A]"
            />
            <span>Visible dans le simulateur et les demandes de devis</span>
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Annuler
            </Button>
            <Button type="submit">Enregistrer</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteId !== null}
        title="Supprimer ce produit ?"
        message="Il ne sera plus proposé dans l’étape 4 du parcours marque ni dans le formulaire Sanaa."
        danger
        confirmLabel="Supprimer"
        onCancel={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId !== null) {
            deleteCatalogProduct(deleteId);
            refresh();
          }
          setDeleteId(null);
        }}
      />
    </div>
  );
}
