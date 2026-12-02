import { ArrowUpRight, Megaphone, Package, ShoppingBag, Sparkles, Users } from 'lucide-react';
import { Button, Card } from '../../components/ui';
import { useStudio } from '../../context/StudioContext';
import { getActivityLogs, getAdminStats, getAllOrders } from '../../services';
import { formatMad, formatRelativeTime } from '../../utils/helpers';
import { navigateTo } from '../../utils/router';

export function AdminOverviewPage() {
  const { db } = useStudio();
  const stats = getAdminStats();
  const orders = getAllOrders();
  const logs = getActivityLogs();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Administration AYLAL
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Pilotage centralisé du CRM clients, Ads & promotions, devis Sanaa et catalogue textile.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => navigateTo('/admin/ads')}>
            <Megaphone className="w-4 h-4" />
            Ads & Promos
          </Button>
          <Button onClick={() => navigateTo('/admin/orders')}>
            Gérer les commandes Sanaa
            <ArrowUpRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Clients</span>
            <Users className="w-4 h-4 text-[#0E8C8A]" />
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-slate-900">
            {stats.totalCustomers}
          </p>
          <p className="text-xs text-[#0E8C8A] font-semibold">
            {stats.aylalClients} Client(s) AYLAL · {stats.activeSubscribers} actif(s)
          </p>
        </Card>

        <Card className="space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Catalogue textile</span>
            <ShoppingBag className="w-4 h-4 text-[#0E8C8A]" />
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-slate-900">
            {stats.totalProducts}
          </p>
          <p className="text-xs text-slate-500">Références sans prix public</p>
        </Card>

        <Card className="space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Devis & Offres</span>
            <Package className="w-4 h-4 text-[#0E8C8A]" />
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-slate-900">
            {stats.pendingRequests}
          </p>
          <p className="text-xs text-slate-500">Sur {stats.totalOrders} dossiers au total</p>
        </Card>

        <Card className="space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Productions actives</span>
            <Sparkles className="w-4 h-4 text-[#E8A33D]" />
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-slate-900">
            {stats.activeProductions}
          </p>
          <p className="text-xs text-slate-500">
            {stats.pendingTransfers} virement(s) en attente
          </p>
        </Card>

        <Card className="space-y-1">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-bold uppercase tracking-wider">Ads & Promos</span>
            <Megaphone className="w-4 h-4 text-[#0E8C8A]" />
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-slate-900">
            {stats.activeCampaigns}
          </p>
          <p className="text-xs text-[#0E8C8A] font-semibold">
            {stats.activePromos} code(s) promo actif(s)
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Commandes & Devis récents</h2>
            <Button size="sm" variant="secondary" onClick={() => navigateTo('/admin/orders')}>
              Tout voir
            </Button>
          </div>
          <div className="divide-y divide-slate-200">
            {orders.map((ord) => {
              const owner = db.users.find((u) => u.id === ord.userId);
              return (
                <div
                  key={ord.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="font-bold text-slate-900">
                      <span className="font-mono mr-2">{ord.orderNumber}</span>
                      {owner?.companyName || 'Client'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {ord.items.map((i) => `${i.productName} (${i.totalQty})`).join(', ')}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-[#0E8C8A] tabular-nums">
                      Production {ord.productionPercent} %
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {ord.exWorksTotalMad ? formatMad(ord.exWorksTotalMad) : 'À chiffrer'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-5 space-y-3">
          <h2 className="text-lg font-bold text-slate-900">Activité plateforme</h2>
          <div className="divide-y divide-slate-200">
            {logs.slice(0, 8).map((log) => (
              <div key={log.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                <span className="text-slate-800 font-medium">{log.summary}</span>
                <span className="text-slate-400 shrink-0">{formatRelativeTime(log.createdAt)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
