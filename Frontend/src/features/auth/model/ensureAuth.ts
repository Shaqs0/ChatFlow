import { redirect } from '@tanstack/react-router';
import type { AuthData } from './types';
import { $auth } from './auth';
import { refreshTokenApi } from '../api/authApi';
import { hasLoggedOutMark } from './logoutSessionFlag';

export async function ensureAuth(): Promise<AuthData> {
	const currentAuth = $auth.getState();
	if (currentAuth) return currentAuth;

	if (hasLoggedOutMark()) {
		throw redirect({ to: '/login' });
	}

	try {
		return await refreshTokenApi();
	} catch {
		throw redirect({ to: '/login' });
	}
}

