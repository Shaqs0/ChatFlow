import { Outlet, createRootRoute } from '@tanstack/react-router';
import { ensureAuth } from '@/features/auth/model/ensureAuth';
import { NotFoundPage } from '@/pages/notFound/notFoundPage';
import { YandexMetrikaRouteTracker } from '@/shared/lib/yandexMetrikaRouteTracker';
import { CookieConsentBanner } from '@/shared/ui/cookieConsent/CookieConsentBanner';

export const Route = createRootRoute({
	beforeLoad: async () => {
		let pathname = '';
		if (typeof window !== 'undefined' && window.location && window.location.pathname) {
			pathname = window.location.pathname.toLowerCase();
		}
		if (pathname.startsWith('/admin')) return;
		if (pathname.includes('/login') || pathname.includes('register')) return;
		if (pathname.includes('/privacy-policy')) return;

		await ensureAuth();
	},
	component: () => (
		<>
			<YandexMetrikaRouteTracker />
			<Outlet />
			<CookieConsentBanner />
		</>
	),
	notFoundComponent: () => <NotFoundPage />,
});
