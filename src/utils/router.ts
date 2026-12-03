export type AppRoute =
  | '/'
  | '/plans'
  | '/login'
  | '/register'
  | '/dashboard'
  | '/brand'
  | '/models'
  | '/models/aylal'
  | '/models/custom'
  | '/store'
  | '/store/margin'
  | '/shooting'
  | '/social'
  | '/ads'
  | '/orders'
  | '/billing'
  | '/profile'
  | '/admin'
  | '/admin/customers'
  | '/admin/products'
  | '/admin/orders'
  | '/admin/ads'
  | '/admin/settings';

const VALID_ROUTES = new Set<string>([
  '/',
  '/plans',
  '/login',
  '/register',
  '/dashboard',
  '/brand',
  '/models',
  '/models/aylal',
  '/models/custom',
  '/store',
  '/store/margin',
  '/shooting',
  '/social',
  '/ads',
  '/orders',
  '/billing',
  '/profile',
  '/admin',
  '/admin/customers',
  '/admin/products',
  '/admin/orders',
  '/admin/ads',
  '/admin/settings',
]);

export function parseRouteFromHash(): { route: AppRoute; query: URLSearchParams } {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart] = raw.split('?');
  const normalized = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  const route = VALID_ROUTES.has(normalized) ? (normalized as AppRoute) : '/';
  return {
    route,
    query: new URLSearchParams(queryPart || ''),
  };
}

export function navigateTo(route: AppRoute, params?: Record<string, string>): void {
  const qs = params ? new URLSearchParams(params).toString() : '';
  const target = qs ? `#${route}?${qs}` : `#${route}`;
  if (window.location.hash !== target) {
    window.location.hash = target;
  } else {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
