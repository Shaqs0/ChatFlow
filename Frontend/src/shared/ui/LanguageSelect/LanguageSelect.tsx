import { useTranslation } from 'react-i18next';
import { APP_LANGUAGES, isAppLanguage } from '@/shared/config/i18n/constants';
import { ChevronDownIcon } from '@/shared/ui/icons/ActionIcons';

type Variant = 'default' | 'compact';

type Props = {
	variant?: Variant;
	className?: string;
	'aria-label'?: string;
};

const baseSelect =
	'w-full cursor-pointer appearance-none rounded-xl border border-slate-200/90 bg-white text-left font-medium text-slate-800 shadow-sm outline-none transition hover:border-slate-300 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:border-slate-500 dark:focus:ring-brand-primary/30';

const variantClass: Record<Variant, string> = {
	default: 'px-4 py-2.5 pr-10 text-sm',
	compact: 'px-3 py-2 pr-9 text-xs',
};

export function LanguageSelect({ variant = 'default', className, 'aria-label': ariaLabel }: Props) {
	const { t, i18n } = useTranslation();
	const current = isAppLanguage(i18n.language) ? i18n.language : 'ru';

	return (
		<div className={['relative min-w-0', className].filter(Boolean).join(' ')}>
			<label className="sr-only" htmlFor="app-language-select">
				{ariaLabel ?? t('settings.interfaceLanguage')}
			</label>
			<select
				id="app-language-select"
				value={current}
				aria-label={ariaLabel ?? t('settings.interfaceLanguage')}
				onChange={(e) => {
					const v = e.target.value;
					if (isAppLanguage(v)) void i18n.changeLanguage(v);
				}}
				className={[baseSelect, variantClass[variant]].join(' ')}
			>
				{APP_LANGUAGES.map((code) => (
					<option key={code} value={code}>
						{code === 'ru' ? t('settings.langRussian') : t('settings.langEnglish')}
					</option>
				))}
			</select>
			<div
				className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2.5"
				aria-hidden
			>
				<ChevronDownIcon
					className={variant === 'compact' ? 'h-3.5 w-3.5 text-slate-500 dark:text-slate-400' : 'h-4 w-4 text-slate-500 dark:text-slate-400'}
				/>
			</div>
		</div>
	);
}
