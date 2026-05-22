import { Link } from '@tanstack/react-router';
import { useUnit } from 'effector-react';
import { useTranslation } from 'react-i18next';
import { $auth } from '@/features/auth/model/auth';
import { BrandedLogo } from '@/shared/ui/brandedLogo/brandedLogo';
import { ROUTES } from '@/shared/config/routes';
import { PrivacyPolicyTextContent } from '@/pages/legal/privacyPolicyTextContent';

export function PrivacyPolicyPublicPage() {
	const { t } = useTranslation();
	const auth = useUnit($auth);
	const isAuthed = Boolean(auth?.personId);

	return (
		<div className="min-h-[100dvh] w-full bg-gradient-to-b from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
			<header className="border-b border-slate-200/80 bg-white/90 px-4 py-3 dark:border-slate-700/60 dark:bg-slate-900/90">
				<div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
					<BrandedLogo className="h-7 w-auto" />
					<Link
						to={isAuthed ? ROUTES.chats : ROUTES.login}
						className="text-sm font-medium text-sky-600 hover:underline dark:text-sky-400"
					>
						{isAuthed ? t('legalPolicy.backHome') : t('legalPolicy.back')}
					</Link>
				</div>
			</header>

			<main className="mx-auto max-w-3xl px-4 py-8">
				<PrivacyPolicyTextContent />
			</main>
		</div>
	);
}
