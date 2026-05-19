import { createStore, createEvent, sample } from 'effector';
import { persist } from 'effector-storage/local';
import { setSessionIdentity } from '@/entities/session/model';
import type { AuthData } from './types';
import type { AuthorizationResponse } from '../types/auth.types';

export const setAuthData = createEvent<AuthData>();
export const clearAuthData = createEvent();

export const $auth = createStore<AuthData | null>(null)
	.on(setAuthData, (_, payload) => payload)
	.reset(clearAuthData);


export const setSession = createEvent<AuthorizationResponse>();
export const clearSession = createEvent();

export const $session = createStore<AuthorizationResponse | null>(null)
	.on(setSession, (_, session) => session)
	.on(clearSession, () => null);

persist({
	store: $session,
	key: 'session',
});

sample({
	clock: setAuthData,
	fn: (auth) => ({ personId: auth.personId, deviceId: auth.deviceId }),
	target: setSessionIdentity,
});

sample({
	clock: clearAuthData,
	fn: (): null => null,
	target: setSessionIdentity,
});