import { createEvent, createStore } from 'effector';
import { persist } from 'effector-storage/local';

export type Theme = 'light' | 'dark';

export const themeToggled = createEvent();
export const themeSet = createEvent<Theme>();

export const $theme = createStore<Theme>('light')
	.on(themeToggled, (state) => (state === 'light' ? 'dark' : 'light'))
	.on(themeSet, (_, theme) => theme);

persist({
	store: $theme,
	key: 'chatflow.theme',
});

function syncThemeToDom(theme: Theme) {
	if (typeof document === 'undefined') return;
	document.documentElement.classList.toggle('dark', theme === 'dark');
}

$theme.watch(syncThemeToDom);
syncThemeToDom($theme.getState());
