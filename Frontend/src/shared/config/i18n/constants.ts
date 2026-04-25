import type { AppLanguage } from './resources';

export const APP_LANGUAGES: AppLanguage[] = ['ru', 'en'];

export function isAppLanguage(value: string | null | undefined): value is AppLanguage {
	return value === 'ru' || value === 'en';
}
