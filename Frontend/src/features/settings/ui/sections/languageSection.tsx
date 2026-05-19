import { useTranslation } from 'react-i18next';
import { LanguageSelect } from '@/shared/ui/languageSelect/languageSelect';

export function LanguageSection() {
	const { t } = useTranslation();

	return (
		<div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-600/50 dark:bg-slate-900/70">
			<div className="mb-1">
				<h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{t('settings.interfaceLanguage')}</h2>
				<p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('settings.interfaceLanguageHint')}</p>
			</div>
			<LanguageSelect variant="default" className="mt-4 max-w-md" />
		</div>
	);
}
