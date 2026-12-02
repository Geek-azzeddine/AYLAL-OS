import { useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { AlertBanner, Button, Card, FormField, SelectInput, TextInput } from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import { adminUpdateOrder, getAllOrders } from '../../services';
import { AylalOrder, AylalOrderStatus } from '../../types';
import { formatDate, formatMad } from '../../utils/helpers';

function OrderAdminRow({ order }: { order: AylalOrder }) {
  const { db, refresh } = useStudio();
  const [status, setStatus] = useState<AylalOrderStatus>(order.status);
  const [exWorks, setExWorks] = useState(order.exWorksTotalMad ? String(order.exWorksTotalMad) : '');
  const [prodPct, setProdPct] = useState(order.productionPercent);
  const [sampleOk, setSampleOk] = useState(order.sampleValidated);
  const [depPaid, setDepPaid] = useState(order.deposit50Paid);
  const [balPaid, setBalPaid] = useState(order.balance50Paid);
  const [adminNotes, setAdminNotes] = useState(order.adminNotes || '');
  const [saved, setSaved] = useState(false);

  const owner = db.users.find((u) => u.id === order.userId);

  const handleSave = () => {
    adminUpdateOrder(order.id, {
      status,
      exWorksTotalMad: exWorks.trim() ? Number(exWorks) : undefined,
      productionPercent: prodPct,
      sampleValidated: sampleOk,
      deposit50Paid: depPaid,
      balance50Paid: balPaid,
      adminNotes,
    });
    refresh();
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono font-extrabold text-base text-slate-900">
              {order.orderNumber}
            </span>
            <span className="text-sm font-bold text-[#0E8C8A]">
              {owner?.companyName || 'Client'}
            </span>
            {order.clientResponse && (
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800">
                Réponse client : {order.clientResponse}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {owner?.email} · {formatDate(order.createdAt)} ·{' '}
            {order.items.map((i) => `${i.productName} (${i.totalQty} pcs)`).join(', ')}
          </p>
        </div>
        {order.exWorksTotalMad && (
          <span className="font-bold tabular-nums text-slate-900">
            {formatMad(order.exWorksTotalMad)} Ex-Works
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <FormField label="Étape Sanaa / Direction">
          <SelectInput
            value={status}
            onChange={(e) => setStatus(e.target.value as AylalOrderStatus)}
          >
            <option value="request">1. Demande reçue</option>
            <option value="recap_approved">2. Récapitulatif validé</option>
            <option value="offer_sent">3. Offre Ex-Works envoyée</option>
            <option value="sample_paid">4. Échantillon / BAT</option>
            <option value="deposit_paid">5. Acompte 50 % reçu (+50 tokens)</option>
            <option value="in_production">6. En production</option>
            <option value="balance_due">7. Solde 50 % attendu</option>
            <option value="shipped">8. Expédiée Door-to-Door</option>
          </SelectInput>
        </FormField>

        <FormField label="Offre Ex-Works (MAD)">
          <TextInput
            type="number"
            min={0}
            value={exWorks}
            onChange={(e) => setExWorks(e.target.value)}
            placeholder="ex. 43500"
          />
        </FormField>

        <FormField label={`Avancement usine (${prodPct} %)`}>
          <div className="pt-2">
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={prodPct}
              onChange={(e) => setProdPct(Number(e.target.value))}
              className="w-full accent-[#0E8C8A]"
            />
          </div>
        </FormField>
      </div>

      <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={sampleOk}
            onChange={(e) => setSampleOk(e.target.checked)}
            className="accent-[#0E8C8A]"
          />
          <span>Échantillon BAT validé</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={depPaid}
            onChange={(e) => setDepPaid(e.target.checked)}
            className="accent-[#0E8C8A]"
          />
          <span className="inline-flex items-center gap-1">
            Acompte 50 % reçu
            <Sparkles className="w-3.5 h-3.5 text-[#E8A33D]" />
            (+50 tokens & Client AYLAL auto)
          </span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={balPaid}
            onChange={(e) => setBalPaid(e.target.checked)}
            className="accent-[#0E8C8A]"
          />
          <span>Solde 50 % payé</span>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <TextInput
          value={adminNotes}
          onChange={(e) => setAdminNotes(e.target.value)}
          placeholder="Message pour le client (visible sur son suivi)..."
          className="flex-1 min-w-[240px]"
        />
        <Button onClick={handleSave}>
          {saved && <Check className="w-4 h-4" />}
          {saved ? 'Enregistré' : 'Mettre à jour le dossier'}
        </Button>
      </div>
    </Card>
  );
}

export function AdminOrdersPage() {
  const orders = getAllOrders();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Devis Sanaa & Productions Usine
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Validez les récapitulatifs, saisissez l’offre Ex-Works et pilotez le pourcentage de production visible sur le tableau de bord client.
        </p>
      </div>

      <AlertBanner
        tone="info"
        message="Cocher « Acompte 50 % reçu » crédite automatiquement +50 tokens bonus et active le statut Client AYLAL sur le compte du client."
      />

      <div className="space-y-4">
        {orders.map((ord) => (
          <OrderAdminRow key={ord.id} order={ord} />
        ))}
      </div>
    </div>
  );
}
