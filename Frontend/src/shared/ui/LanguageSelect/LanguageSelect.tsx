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
	'w-full cursor-pointer appearance-none rounded-2xl border border-slate-200/90 bg-linear-to-b from-white to-slate-50/90 text-left font-semibold text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.05)] outline-none transition hover:border-slate-300 hover:shadow-[0_2px_6px_rgba(15,23,42,0.06)] focus:border-brand-primary focus:shadow-[0_0_0_3px_rgba(32,68,238,0.15)] disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-500/55 dark:bg-linear-to-b dark:from-slate-900/95 dark:to-slate-950 dark:text-slate-100 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_1px_2px_rgba(0,0,0,0.35)] dark:hover:border-slate-400 dark:hover:from-slate-800/98 dark:hover:to-slate-900 dark:hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_2px_8px_rgba(0,0,0,0.25)] dark:focus:border-brand-primary dark:focus:shadow-[0_0_0_3px_rgba(99,102,241,0.28)] dark:[color-scheme:dark]';

const variantClass: Record<Variant, string> = {
	default: 'px-4 py-3 pr-11 text-[0.9375rem] leading-snug',
	compact: 'px-3 py-2 pr-9 text-xs leading-snug',
};

export function LanguageSelect({ variant = 'default', className, 'aria-label': ariaLabel }: Props) {
	const { t, i18n } = useTranslation();
	const current = isAppLanguage(i18n.language) ? i18n.language : 'ru';

	return (
		<div className={['group relative min-w-0', className].filter(Boolean).join(' ')}>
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
					<option key={code} value={code} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100">
						{code === 'ru' ? t('settings.langRussian') : t('settings.langEnglish')}
					</option>
				))}
			</select>
			<div
				className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 transition group-focus-within:text-brand-primary"
				aria-hidden
			>
				<ChevronDownIcon
					className={
						variant === 'compact'
							? 'h-3.5 w-3.5 text-slate-500 transition group-focus-within:text-brand-primary dark:text-slate-400 dark:group-focus-within:text-blue-300'
							: 'h-4 w-4 text-slate-500 transition group-focus-within:text-brand-primary dark:text-slate-400 dark:group-focus-within:text-blue-300'
					}
				/>
			</div>
		</div>
	);
}
