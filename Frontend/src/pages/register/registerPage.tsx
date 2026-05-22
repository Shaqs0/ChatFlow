import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { RegisterForm } from '../../features/auth/ui/registerForm/registerForm';
import { BrandedLogo } from '@/shared/ui/brandedLogo/brandedLogo';
import { ROUTES } from '@/shared/config/routes';

export default function RegisterPage() {
	const { t } = useTranslation();

	return (
		<div className="flex min-h-[100dvh] w-full max-w-full flex-col bg-white px-3 dark:bg-slate-950 dark:text-slate-100 sm:px-4">
			<header className="shrink-0 pt-4 pl-1 sm:pt-5 sm:pl-5">
				<BrandedLogo className="h-7 w-auto max-w-[9rem] sm:h-8" />
			</header>

			<main className="flex min-h-0 flex-1 items-center justify-center py-4">
				<RegisterForm />
			</main>

			<footer className="shrink-0 pb-6 pt-2 text-center">
				<Link
					to={ROUTES.privacyPolicy}
					target="_blank"
					rel="noopener noreferrer"
					className="text-sm font-medium text-sky-600 underline-offset-2 hover:underline dark:text-sky-400"
				>
					{t('legalPolicy.title')}
				</Link>
			</footer>
		</div>
	);
}
