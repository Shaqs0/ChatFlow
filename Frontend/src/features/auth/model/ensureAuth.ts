import { redirect } from '@tanstack/react-router';
import type { AuthData } from './types';
import { $auth } from './auth';
import { refreshTokenApi } from '../api/authApi';
import { hasLoggedOutMark } from './logoutSessionFlag';

let refreshPromise: Promise<AuthData> | null = null;

export async function ensureAuth(): Promise<AuthData> {
	const currentAuth = $auth.getState();
	if (currentAuth) return currentAuth;

	if (hasLoggedOutMark()) {
		throw redirect({ to: '/login' });
	}

	if (!refreshPromise) {
		refreshPromise = refreshTokenApi().finally(() => {
			refreshPromise = null;
		});
	}

	return refreshPromise;
}

