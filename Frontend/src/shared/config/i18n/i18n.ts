import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { isAppLanguage } from './constants';
import { resources, type AppLanguage } from './resources';

const DEFAULT_LANGUAGE: AppLanguage = 'ru';
const STORAGE_KEY = 'chatflow.language';

function getInitialLanguage(): AppLanguage {
	if (typeof localStorage === 'undefined') return DEFAULT_LANGUAGE;
	const saved = localStorage.getItem(STORAGE_KEY);
	if (isAppLanguage(saved)) return saved;
	return DEFAULT_LANGUAGE;
}

const initial = getInitialLanguage();
if (typeof document !== 'undefined') {
	document.documentElement.lang = initial === 'en' ? 'en' : 'ru';
}

void i18n.use(initReactI18next).init({
	resources,
	lng: initial,
	fallbackLng: DEFAULT_LANGUAGE,
	supportedLngs: ['ru', 'en'],
	interpolation: {
		escapeValue: false,
	},
});

i18n.on('languageChanged', (language) => {
	if (typeof localStorage === 'undefined') return;
	if (isAppLanguage(language)) {
		localStorage.setItem(STORAGE_KEY, language);
	}
	if (typeof document !== 'undefined') {
		document.documentElement.lang = language === 'en' ? 'en' : 'ru';
	}
});

export { i18n };

