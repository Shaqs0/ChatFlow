import { createStore, createEvent } from 'effector';
import { persist } from 'effector-storage/local';

/**
 * Логин (e-mail/телефон) последнего успешного входа.
 * Нужен для разблокировки приватного ключа в IndexedDB по ключу `privateKey:${login}`.
 *
 * Само значение — не приватное, но сохраняем в localStorage только для UX:
 * чтобы overlay секретного чата спрашивал только пароль, а не «логин + пароль».
 */
export const setLastLogin = createEvent<string>();
export const clearLastLogin = createEvent();

export const $lastLogin = createStore<string | null>(null)
	.on(setLastLogin, (_, login) => login)
	.reset(clearLastLogin);

persist({ store: $lastLogin, key: 'lastLogin' });
