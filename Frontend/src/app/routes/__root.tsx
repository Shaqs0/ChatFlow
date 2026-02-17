import { Outlet, createRootRoute } from '@tanstack/react-router';
import { refreshTokenApi } from '@/features/auth/api/authApi';

export const Route = createRootRoute({
	beforeLoad: async () => {
		let pathname = '';
		if (typeof window !== 'undefined' && window.location && window.location.pathname) {
			pathname = window.location.pathname.toLowerCase();
		}
		if (pathname.includes('/login') || pathname.includes('register')) return;

		await refreshTokenApi();
	},
	component: () => <Outlet />,
});
