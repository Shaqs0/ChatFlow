import type { AuthData } from './types';
import { $auth } from './auth';
import { refreshTokenApi } from '../api/authApi';

let refreshPromise: Promise<AuthData> | null = null;

export async function ensureAuth(): Promise<AuthData> {
	const currentAuth = $auth.getState();
	if (currentAuth) return currentAuth;

	if (!refreshPromise) {
		refreshPromise = refreshTokenApi().finally(() => {
			refreshPromise = null;
		});
	}

	return refreshPromise;
}

