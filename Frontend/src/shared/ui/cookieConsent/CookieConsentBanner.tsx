import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { getCookieConsent, setCookieConsent, type CookieConsentValue } from '@/shared/lib/cookieConsent';
import { initYandexMetrika } from '@/shared/lib/yandexMetrika';
import { yandexMetrikaId } from '@/shared/config/env';
import { ROUTES } from '@/shared/config/routes';

export function CookieConsentBanner() {
	const { t } = useTranslation();
	const [open, setOpen] = useState(
		() => typeof window !== 'undefined' && getCookieConsent() === null,
	);

	const choose = (value: CookieConsentValue) => {
		setCookieConsent(value);
		setOpen(false);
		if (value === 'analytics') {
			initYandexMetrika(yandexMetrikaId);
		}
	};

	if (!open) return null;

	return (
		<div
			role="dialog"
			aria-label={t('cookies.bannerAria')}
			className="fixed inset-x-0 bottom-0 z-[200] border-t border-slate-200/90 bg-white/95 px-3 py-3 shadow-[0_-8px_30px_rgba(0,0,0,0.12)] backdrop-blur-md dark:border-slate-600/80 dark:bg-slate-900/95 sm:px-5 sm:py-4"
		>
			<div className="mx-auto flex max-w-4xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
				<p className="min-w-0 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
					{t('cookies.bannerText')}{' '}
					<Link
						to={ROUTES.privacyPolicy}
						className="font-medium text-sky-600 underline-offset-2 hover:underline dark:text-sky-400"
					>
						{t('cookies.privacyLink')}
					</Link>
				</p>
				<div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
					<button
						type="button"
						onClick={() => choose('essential')}
						className="rounded-xl border border-slate-300/90 bg-white px-3 py-2 text-sm font-medium text-slate-800 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700/80"
					>
						{t('cookies.essentialOnly')}
					</button>
					<button
						type="button"
						onClick={() => choose('analytics')}
						className="rounded-xl bg-sky-600 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-500 dark:bg-sky-600 dark:hover:bg-sky-500"
					>
						{t('cookies.acceptAll')}
					</button>
				</div>
			</div>
		</div>
	);
}
