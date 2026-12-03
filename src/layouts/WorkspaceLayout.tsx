import React, { useEffect, useState } from 'react';
import {
  Bell,
  Calculator,
  Camera,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Globe,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Package,
  Palette,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User as UserIcon,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { WalletModal } from '../components/WalletModal';
import { useStudio } from '../context/StudioContext';
import {
  getNotificationsByUser,
  getOrdersByUser,
  getUnreadNotificationCount,
  logoutAccount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services';
import { Language } from '../types';
import { formatMad, formatRelativeTime } from '../utils/helpers';
import { AppRoute, navigateTo } from '../utils/router';

export function WorkspaceLayout({
  activeRoute,
  children,
}: {
  activeRoute: AppRoute;
  children: React.ReactNode;
}) {
  const { currentUser, lang, setLang, t, refresh } = useStudio();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const isModelsSection =
    activeRoute === '/models' || activeRoute === '/models/aylal' || activeRoute === '/models/custom';
  const [modelsMenuOpen, setModelsMenuOpen] = useState(isModelsSection);

  useEffect(() => {
    if (isModelsSection) {
      setModelsMenuOpen(true);
    }
  }, [isModelsSection]);

  if (!currentUser) return null;

  const isAylalClient = currentUser.clientTier === 'aylal_client';
  const hasAylalFabric = isAylalClient || getOrdersByUser(currentUser.id).length > 0;
  const notifications = getNotificationsByUser(currentUser.id);
  const unreadCount = getUnreadNotificationCount(currentUser.id);

  const navItems: Array<{ route: AppRoute; label: string; icon: React.ReactNode; badge?: string }> = [
    { route: '/dashboard', label: t('navDashboard'), icon: <LayoutDashboard className="w-4 h-4" /> },
    {
      route: '/brand',
      label: t('navBrand'),
      icon: <Palette className="w-4 h-4" />,
      badge: '7 étapes',
    },
    { route: '/models', label: t('navModels'), icon: <Users className="w-4 h-4" /> },
    { route: '/store', label: t('navStore'), icon: <ShoppingBag className="w-4 h-4" /> },
    { route: '/store/margin', label: 'Simulateur de marge COD', icon: <Calculator className="w-4 h-4" /> },
    { route: '/shooting', label: t('navShooting'), icon: <Camera className="w-4 h-4" /> },
    { route: '/social', label: t('navSocial'), icon: <Share2 className="w-4 h-4" /> },
    {
      route: '/ads',
      label: t('navAds'),
      icon: <Megaphone className="w-4 h-4" />,
      badge: isAylalClient ? '5%' : undefined,
    },
    { route: '/orders', label: t('navOrders'), icon: <Package className="w-4 h-4" /> },
    { route: '/billing', label: t('navBilling'), icon: <CreditCard className="w-4 h-4" /> },
    { route: '/profile', label: t('navProfile'), icon: <UserIcon className="w-4 h-4" /> },
  ];

  const handleSignOut = () => {
    logoutAccount();
    refresh();
    navigateTo('/login');
  };

  const renderNav = (onSelect?: () => void) => (
    <div className="flex flex-col h-full">
      <div className="px-4 py-5 border-b border-white/10">
        <button
          type="button"
          onClick={() => {
            navigateTo('/dashboard');
            onSelect?.();
          }}
          className="flex items-center gap-2.5 w-full text-left cursor-pointer"
        >
          <span className="w-8 h-8 rounded-lg bg-[#0E8C8A] flex items-center justify-center shadow-sm shrink-0">
            <svg viewBox="0 0 26 26" className="w-5 h-5" aria-hidden="true">
              <path
                d="M13 4l2.3 6.7L22 13l-6.7 2.3L13 22l-2.3-6.7L4 13l6.7-2.3z"
                fill="#fff"
              />
            </svg>
          </span>
          <div className="min-w-0">
            <p className="text-base font-extrabold tracking-tight text-white truncate">AYLAL Studio</p>
            <p className="text-[11px] text-teal-200/75 truncate">{currentUser.companyName}</p>
          </div>
        </button>

        <div className="mt-3.5 rounded-xl bg-white/10 px-3 py-2 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-white truncate flex items-center gap-1.5">
            <Sparkles
              className={`w-3.5 h-3.5 shrink-0 ${
                isAylalClient ? 'text-[#E8A33D]' : 'text-teal-200'
              }`}
            />
            {isAylalClient ? t('clientAylal') : t('clientStudio')}
          </span>
          <span className="text-[11px] font-mono tabular-nums text-[#E8A33D] font-bold shrink-0">
            {currentUser.tokens} tk
          </span>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Menu client AYLAL">
        {navItems.map((item) => {
          if (item.route === '/models') {
            const parentActive = activeRoute === '/models';
            const aylalActive = activeRoute === '/models/aylal';
            const customActive = activeRoute === '/models/custom';
            return (
              <div key={item.route} className="space-y-1">
                <div
                  className={`w-full flex items-center justify-between rounded-xl text-sm font-medium transition-colors ${
                    parentActive
                      ? 'bg-[#0E8C8A] text-white shadow-sm'
                      : aylalActive || customActive
                        ? 'bg-white/15 text-white'
                        : 'text-teal-100/85 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setModelsMenuOpen(true);
                      navigateTo('/models');
                      onSelect?.();
                    }}
                    className="flex-1 flex items-center gap-2.5 px-3 py-2.5 min-w-0 cursor-pointer text-left"
                  >
                    <span className="shrink-0">{item.icon}</span>
                    <span className="truncate">{item.label}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModelsMenuOpen((prev) => !prev)}
                    className="px-2 py-2.5 text-teal-100/80 hover:text-white cursor-pointer shrink-0"
                    aria-label={modelsMenuOpen ? 'Réduire Casting & Bibliothèque IA' : 'Déplier Casting & Bibliothèque IA'}
                    aria-expanded={modelsMenuOpen}
                  >
                    {modelsMenuOpen ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {modelsMenuOpen && (
                  <div className="pl-3 space-y-0.5 border-l border-white/15 ml-4">
                    <button
                      type="button"
                      onClick={() => {
                        navigateTo('/models/aylal');
                        onSelect?.();
                      }}
                      className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors text-left ${
                        aylalActive
                          ? 'bg-[#0E8C8A] text-white shadow-sm'
                          : 'text-teal-100/80 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Mannequins AYLAL</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigateTo('/models/custom');
                        onSelect?.();
                      }}
                      className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors text-left ${
                        customActive
                          ? 'bg-[#0E8C8A] text-white shadow-sm'
                          : 'text-teal-100/80 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      <UserCheck className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Mes propres Mannequins</span>
                    </button>
                  </div>
                )}
              </div>
            );
          }

          const active = activeRoute === item.route;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => {
                navigateTo(item.route);
                onSelect?.();
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium cursor-pointer transition-colors text-left ${
                active
                  ? 'bg-[#0E8C8A] text-white shadow-sm'
                  : 'text-teal-100/85 hover:text-white hover:bg-white/10'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="shrink-0">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && (
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                    active ? 'bg-white/20 text-white' : 'bg-white/10 text-teal-100'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {currentUser.role === 'admin' && (
          <div className="pt-3 mt-3 border-t border-white/10">
            <button
              type="button"
              onClick={() => {
                navigateTo('/admin');
                onSelect?.();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-[#E8A33D] hover:bg-white/10 cursor-pointer transition-colors"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{t('navAdmin')}</span>
            </button>
          </div>
        )}
      </nav>

      <div className="p-3 border-t border-white/10">
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-teal-100/80 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>{t('signOut')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F7F7] text-slate-900">
      <aside className="hidden lg:block w-64 shrink-0 bg-[#083F3E] sticky top-0 h-screen">
        {renderNav()}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/55"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#083F3E] h-full z-10 flex flex-col">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-3.5 right-3.5 p-1.5 rounded-lg text-teal-100 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Fermer le menu"
            >
              <X className="w-5 h-5" />
            </button>
            {renderNav(() => setSidebarOpen(false))}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
          <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
                aria-label="Ouvrir le menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <p className="text-xs font-medium text-slate-500 hidden md:block truncate">
                {t('demoMode')}
              </p>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 h-9">
                <Globe className="w-3.5 h-3.5 text-[#0E8C8A] shrink-0" />
                <select
                  value={lang}
                  onChange={(e) => setLang(e.target.value as Language)}
                  aria-label="Langue"
                  className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
                >
                  <option value="fr">FR</option>
                  <option value="en">EN</option>
                  <option value="ar">AR</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => navigateTo('/billing')}
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 text-xs font-bold tabular-nums cursor-pointer hover:bg-amber-100 whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#E8A33D]" />
                <span>{currentUser.tokens} {t('tokens')}</span>
              </button>

              <button
                type="button"
                onClick={() => setWalletOpen(true)}
                className="inline-flex items-center gap-2 h-9 px-3 rounded-xl bg-[#073938] text-white text-xs font-semibold cursor-pointer hover:bg-[#0A4D4B] whitespace-nowrap shrink-0"
              >
                <Wallet className="w-3.5 h-3.5 text-[#E8A33D]" />
                <span className="hidden sm:inline">{t('wallet')}</span>
                <strong className="font-mono tabular-nums text-[#E8A33D]">
                  {formatMad(currentUser.walletMad)}
                </strong>
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((prev) => !prev)}
                  className="relative p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#0E8C8A] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl bg-white border border-slate-200 shadow-xl z-40 overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Notifications ({unreadCount})
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            markAllNotificationsAsRead(currentUser.id);
                            refresh();
                          }}
                          className="text-xs font-semibold text-[#0E8C8A] hover:underline cursor-pointer"
                        >
                          Tout lire
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <p className="p-4 text-xs text-slate-500 text-center">
                          Aucune notification pour le moment.
                        </p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              markNotificationAsRead(n.id);
                              refresh();
                              setNotifOpen(false);
                              if (n.route) {
                                const [path, qs] = n.route.split('?');
                                const params = qs
                                  ? Object.fromEntries(new URLSearchParams(qs).entries())
                                  : undefined;
                                navigateTo(path as AppRoute, params);
                              }
                            }}
                            className={`w-full text-left px-4 py-3 hover:bg-slate-50 cursor-pointer ${
                              n.isRead ? 'opacity-70' : 'bg-[#E6F4F3]/40'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900 truncate">
                                {n.title}
                              </span>
                              <span className="text-[10px] text-slate-400 shrink-0">
                                {formatRelativeTime(n.createdAt)}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => navigateTo('/profile')}
                className="flex items-center gap-2 pl-2 pr-1 py-1 rounded-xl hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <span className="w-8 h-8 rounded-full bg-[#0E8C8A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {currentUser.avatarInitials}
                </span>
                <span className="hidden md:block text-left">
                  <span className="block text-xs font-semibold text-slate-900 leading-tight whitespace-nowrap">
                    {currentUser.name}
                  </span>
                  <span className="block text-[11px] text-slate-500 leading-tight whitespace-nowrap">
                    {isAylalClient ? t('clientAylal') : t('clientStudio')}
                  </span>
                </span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      <WalletModal open={walletOpen} onClose={() => setWalletOpen(false)} />
    </div>
  );
}
