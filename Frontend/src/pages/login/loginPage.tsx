import { BrandedLogo } from '@/shared/ui/brandedLogo/brandedLogo';
import { LoginForm } from '../../features/auth/ui/loginForm/loginForm';

export function LoginPage() {
	return (
		<div className="flex min-h-[100dvh] w-full max-w-full flex-col bg-white px-3 dark:bg-slate-950 dark:text-slate-100 sm:px-4">
			<header className="pt-4 pl-1 sm:pt-5 sm:pl-5">
				<BrandedLogo className="h-7 w-auto max-w-[9rem] sm:h-8" />
			</header>

			<main className="flex min-h-0 flex-1 items-center justify-center py-4">
				<LoginForm />
			</main>

			<footer />
		</div>
	);
}
