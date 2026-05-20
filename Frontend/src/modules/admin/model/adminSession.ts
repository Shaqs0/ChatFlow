import { createStore, createEvent } from 'effector';
import { persist } from 'effector-storage/local';

export const setAdminAccessToken = createEvent<string>();
export const clearAdminAccessToken = createEvent();

export const $adminAccessToken = createStore<string | null>(null)
	.on(setAdminAccessToken, (_, token) => token)
	.reset(clearAdminAccessToken);

persist({
	store: $adminAccessToken,
	key: 'chatflow_admin_jwt',
});

export function getAdminAccessTokenSnapshot(): string | null {
	return $adminAccessToken.getState();
}
