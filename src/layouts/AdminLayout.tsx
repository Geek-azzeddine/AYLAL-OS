import React, { useState } from 'react';
import {
  ArrowLeft,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Package,
  Settings,
  ShoppingBag,
  Users,
  X,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { logoutAccount } from '../services';
import { AppRoute, navigateTo } from '../utils/router';

export function AdminLayout({
  activeRoute,
  children,
}: {
  activeRoute: AppRoute;
  children: React.ReactNode;
}) {
  const { currentUser, refresh } = useStudio();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!currentUser) return null;

  const navItems: Array<{ route: AppRoute; label: string; icon: React.ReactNode }> = [
    { route: '/admin', label: 'Vue d’ensemble', icon: <LayoutDashboard className="w-4 h-4" /> },
    { route: '/admin/customers', label: 'CRM Clients & AYLAL', icon: <Users className="w-4 h-4" /> },
    { route: '/admin/ads', label: 'Ads, Promos & CRM', icon: <Megaphone className="w-4 h-4" /> },
    { route: '/admin/products', label: 'Catalogue produits', icon: <ShoppingBag className="w-4 h-4" /> },
    { route: '/admin/orders', label: 'Devis & Productions', icon: <Package className="w-4 h-4" /> },
    { route: '/admin/settings', label: 'Paramètres AYLAL', icon: <Settings className="w-4 h-4" /> },
  ];

  const handleSignOut = () => {
    logoutAccount();
    refresh();
    navigateTo('/login');
  };

  const renderSidebar = (onSelect?: () => void) => (
    <div className="flex flex-col h-full">
      <div className="px-4 py-5 border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-[#E8A33D] text-slate-950 font-extrabold text-sm flex items-center justify-center shrink-0">
            AY
          </span>
          <div>
            <p className="text-base font-extrabold text-white tracking-tight">AYLAL Admin</p>
            <p className="text-[11px] text-teal-200/80">Direction & Sanaa Ops</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Navigation administration">
        {navItems.map((item) => {
          const active = activeRoute === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => {
                navigateTo(item.route);
                onSelect?.();
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-colors text-left ${
                active
                  ? 'bg-[#0E8C8A] text-white'
                  : 'text-slate-200 hover:text-white hover:bg-white/10'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/10 space-y-1">
        <button
          type="button"
          onClick={() => {
            navigateTo('/dashboard');
            onSelect?.();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-teal-200 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Espace client</span>
        </button>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Déconnexion</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F7F7] text-slate-900">
      <aside className="hidden lg:block w-64 shrink-0 bg-[#073938] sticky top-0 h-screen">
        {renderSidebar()}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/55"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#073938] h-full z-10 flex flex-col">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
            {renderSidebar(() => setSidebarOpen(false))}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
          <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
                aria-label="Menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <p className="text-xs font-semibold text-slate-500">
                Console Administration AYLAL · Base partagée en temps réel
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-full bg-[#073938] text-[#E8A33D] text-xs font-bold flex items-center justify-center">
                {currentUser.avatarInitials}
              </span>
              <span className="hidden sm:block text-xs font-semibold text-slate-800">
                {currentUser.name}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
