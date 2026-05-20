import { attachLogger } from 'effector-logger';
import ReactDOM from 'react-dom/client';
import { RouterProvider, createRouter } from '@tanstack/react-router';
import { RootProvider } from '../providers/rootProvider';
import 'react-toastify/dist/ReactToastify.css';
import 'react-phone-number-input/style.css';
import { routeTree } from '../../routeTree.gen';
import '../styles/index.css';
import '@/shared/config/i18n/i18n';
import '@/features/theme/model/theme';
import { ThemedToastContainer } from './themedToastContainer';
import { configureApiAuthHandlers } from '@/shared/api/baseQuery';
import { clearAuthData } from '@/features/auth/model/auth';
import { refreshTokenApi } from '@/features/auth/api/authApi';
import { NotFoundPage } from '@/pages/notFound/notFoundPage';
import '@/features/pinMessage/model/invalidatePinnedCache';
import { registerSW } from 'virtual:pwa-register';
import { initYandexMetrika } from '@/shared/lib/yandexMetrika';
import { yandexMetrikaId } from '@/shared/config/env';

registerSW({ immediate: true });
initYandexMetrika(yandexMetrikaId);

const router = createRouter({
	routeTree,
	notFoundMode: 'root',
	defaultNotFoundComponent: () => <NotFoundPage />,
});
const shouldAttachEffectorLogger =
	import.meta.env.DEV && import.meta.env.VITE_ENABLE_EFFECTOR_LOGGER === 'true';

declare module '@tanstack/react-router' {
	interface Register {
		router: typeof router;
	}
}

if (shouldAttachEffectorLogger) {
	attachLogger();
}

configureApiAuthHandlers({
	refreshAuth: refreshTokenApi,
	clearAuth: clearAuthData,
});


async function initApp() {

	const rootElement = document.getElementById('root')!;
	if (!rootElement.innerHTML) {
		const root = ReactDOM.createRoot(rootElement);
		root.render(
			<RootProvider>
				<RouterProvider router={router} />
				<ThemedToastContainer />
			</RootProvider>
		);
	}
}

initApp();