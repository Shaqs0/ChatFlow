import { createEvent, createStore } from 'effector';
import { persist } from 'effector-storage/local';
import type { AuthorizationResponse } from '@/features/auth/types/auth.types';
import type { Profile } from '@/features/auth/types/profile.types';

export const setSession = createEvent<AuthorizationResponse>();
export const clearSession = createEvent();

export const $session = createStore<AuthorizationResponse | null>(null)
	.on(setSession, (_, session) => session)
	.on(clearSession, () => null);

persist({
	store: $session,
	key: 'session', 
});

export const setAuthData = createEvent<Profile>();
export const clearAuthData = createEvent();

export const $auth = createStore<Profile | null>(null)
	.on(setAuthData, (_, profile) => profile)
	.on(clearAuthData, () => null);

export const $isAuthenticated = $session.map(Boolean);
