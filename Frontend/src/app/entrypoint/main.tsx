import { attachLogger } from 'effector-logger';
import { StrictMode } from 'react';
import ReactDOM from 'react-dom/client';
import { RouterProvider, createRouter } from '@tanstack/react-router';
import { RootProvider } from '../providers/RootProvider';
import 'react-toastify/dist/ReactToastify.css';
import 'react-phone-number-input/style.css';
import { routeTree } from '../../routeTree.gen';
import '../styles/index.css';
import '@/shared/config/i18n/i18n';
import '@/features/theme/model/theme';
import { ThemedToastContainer } from './ThemedToastContainer';
import { configureApiAuthHandlers } from '@/shared/api/baseQuery';
import { $auth, clearAuthData } from '@/features/auth/model/auth';
import { ensureAuth } from '@/features/auth/model/ensureAuth';
import { NotFoundPage } from '@/pages/not-found/NotFoundPage';
import '@/features/pin-message/model/invalidatePinnedCache';
import { registerSW } from 'virtual:pwa-register';

registerSW({ immediate: true });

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
	getAuth: () => $auth.getState(),
	refreshAuth: ensureAuth,
	clearAuth: clearAuthData,
});


async function initApp() {

	const rootElement = document.getElementById('root')!;
	if (!rootElement.innerHTML) {
		const root = ReactDOM.createRoot(rootElement);
		root.render(
			<StrictMode>
				<RootProvider>
					<RouterProvider router={router} />
					<ThemedToastContainer />
				</RootProvider>
			</StrictMode>,
		);
	}
}

initApp();