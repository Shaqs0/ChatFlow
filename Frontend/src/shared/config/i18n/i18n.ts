import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { resources, type AppLanguage } from './resources';

const DEFAULT_LANGUAGE: AppLanguage = 'ru';
const STORAGE_KEY = 'chatflow.language';

function getInitialLanguage(): AppLanguage {
	if (typeof localStorage === 'undefined') return DEFAULT_LANGUAGE;
	const saved = localStorage.getItem(STORAGE_KEY);
	if (saved === 'ru' || saved === 'en') return saved;
	return DEFAULT_LANGUAGE;
}

void i18n.use(initReactI18next).init({
	resources,
	lng: getInitialLanguage(),
	fallbackLng: DEFAULT_LANGUAGE,
	interpolation: {
		escapeValue: false,
	},
});

i18n.on('languageChanged', (language) => {
	if (typeof localStorage === 'undefined') return;
	if (language === 'ru' || language === 'en') {
		localStorage.setItem(STORAGE_KEY, language);
	}
});

export { i18n };

