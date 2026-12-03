import { useEffect, useState } from 'react';
import { StudioProvider, useStudio } from './context/StudioContext';
import { AdminLayout } from './layouts/AdminLayout';
import { PortalLayout } from './layouts/PortalLayout';
import { WorkspaceLayout } from './layouts/WorkspaceLayout';
import { AdminAdsCrmPage } from './modules/admin/AdminAdsCrmPage';
import { AdminCustomersPage } from './modules/admin/AdminCustomersPage';
import { AdminOrdersPage } from './modules/admin/AdminOrdersPage';
import { AdminOverviewPage } from './modules/admin/AdminOverviewPage';
import { AdminProductsPage } from './modules/admin/AdminProductsPage';
import { AdminSettingsPage } from './modules/admin/AdminSettingsPage';
import { AdsManagerPage } from './modules/ads/AdsManagerPage';
import { LoginPage, RegisterPage } from './modules/auth/AuthPages';
import { ProfilePage } from './modules/auth/ProfilePage';
import { BillingPage } from './modules/billing/BillingPage';
import { BrandJourneyPage } from './modules/brand/BrandJourneyPage';
import { ModelsPage } from './modules/brand/ModelsPage';
import { DashboardPage } from './modules/dashboard/DashboardPage';
import { OrdersPage } from './modules/orders/OrdersPage';
import { PlansPage } from './modules/portal/PlansPage';
import { StudioIntroPage } from './modules/portal/StudioIntroPage';
import { SubscriptionGatePage } from './modules/portal/SubscriptionGatePage';
import { ShootingVideoPage } from './modules/shooting/ShootingVideoPage';
import { SocialMediaPage } from './modules/social/SocialMediaPage';
import { MarginSimulatorPage } from './modules/store/MarginSimulatorPage';
import { MyStorePage } from './modules/store/MyStorePage';
import { AppRoute, navigateTo, parseRouteFromHash } from './utils/router';

function AppRouter() {
  const { currentUser } = useStudio();
  const [location, setLocation] = useState<{ route: AppRoute; query: URLSearchParams }>(() =>
    parseRouteFromHash()
  );

  useEffect(() => {
    const onHash = () => setLocation(parseRouteFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const { route, query } = location;

  if (route === '/') {
    return (
      <PortalLayout activeRoute={route}>
        <StudioIntroPage />
      </PortalLayout>
    );
  }

  if (route === '/plans') {
    return (
      <PortalLayout activeRoute={route}>
        <PlansPage />
      </PortalLayout>
    );
  }

  if (route === '/login') {
    return (
      <PortalLayout activeRoute={route}>
        <LoginPage />
      </PortalLayout>
    );
  }

  if (route === '/register') {
    return (
      <PortalLayout activeRoute={route}>
        <RegisterPage />
      </PortalLayout>
    );
  }

  if (!currentUser) {
    return (
      <PortalLayout activeRoute="/login">
        <LoginPage />
      </PortalLayout>
    );
  }

  const isAdminRoute = route.startsWith('/admin');
  if (isAdminRoute) {
    if (currentUser.role !== 'admin') {
      return (
        <WorkspaceLayout activeRoute="/dashboard">
          <DashboardPage />
        </WorkspaceLayout>
      );
    }

    return (
      <AdminLayout activeRoute={route}>
        {route === '/admin' && <AdminOverviewPage />}
        {route === '/admin/customers' && <AdminCustomersPage />}
        {route === '/admin/ads' && <AdminAdsCrmPage />}
        {route === '/admin/products' && <AdminProductsPage />}
        {route === '/admin/orders' && <AdminOrdersPage />}
        {route === '/admin/settings' && <AdminSettingsPage />}
      </AdminLayout>
    );
  }

  // Subscription gate for inactive non-admin accounts (e.g. starter@aylal.com)
  if (currentUser.role === 'customer' && currentUser.subscriptionStatus === 'inactive') {
    return (
      <PortalLayout activeRoute="/plans">
        <SubscriptionGatePage />
      </PortalLayout>
    );
  }

  if (
    route !== '/dashboard' &&
    route !== '/brand' &&
    route !== '/models' &&
    route !== '/models/aylal' &&
    route !== '/models/custom' &&
    route !== '/store' &&
    route !== '/store/margin' &&
    route !== '/shooting' &&
    route !== '/social' &&
    route !== '/ads' &&
    route !== '/orders' &&
    route !== '/billing' &&
    route !== '/profile'
  ) {
    navigateTo('/dashboard');
    return null;
  }

  const initialStep = query.get('step') ? Number(query.get('step')) : undefined;
  const initialMan = query.get('man') ? Number(query.get('man')) : undefined;

  return (
    <WorkspaceLayout activeRoute={route}>
      {route === '/dashboard' && <DashboardPage />}
      {route === '/brand' && (
        <BrandJourneyPage initialStep={initialStep} initialMannequinId={initialMan} />
      )}
      {route === '/models' && <ModelsPage initialView="simulator" />}
      {route === '/models/aylal' && <ModelsPage initialView="gallery" initialSource="aylal" />}
      {route === '/models/custom' && <ModelsPage initialView="gallery" initialSource="custom" />}
      {route === '/store' && <MyStorePage />}
      {route === '/store/margin' && <MarginSimulatorPage />}
      {route === '/shooting' && <ShootingVideoPage />}
      {route === '/social' && <SocialMediaPage />}
      {route === '/ads' && <AdsManagerPage />}
      {route === '/orders' && <OrdersPage />}
      {route === '/billing' && <BillingPage />}
      {route === '/profile' && <ProfilePage />}
    </WorkspaceLayout>
  );
}

export default function App() {
  return (
    <StudioProvider>
      <AppRouter />
    </StudioProvider>
  );
}
