import { Link, useNavigate } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/shared/config/routes';
import { Button } from '@/shared/ui/Button/Button';
import { BrandedLogo } from '@/shared/ui/BrandedLogo/BrandedLogo';

export function NotFoundPage() {
	const { t } = useTranslation();
	const navigate = useNavigate();

	return (
		<div className="relative flex min-h-[100dvh] w-full max-w-full flex-col overflow-x-hidden overflow-y-auto bg-gradient-to-br from-slate-50 via-[#e9eef5] to-slate-200 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
			<div
				className="pointer-events-none absolute -left-32 top-1/4 h-96 w-96 rounded-full bg-brand-primary/15 blur-3xl"
				aria-hidden
			/>
			<div
				className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-indigo-400/20 blur-3xl"
				aria-hidden
			/>
			<div
				className="pointer-events-none absolute inset-0 opacity-[0.35]"
				style={{
					backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%232044ee' fill-opacity='0.06'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
				}}
				aria-hidden
			/>

			<header className="relative z-10 flex min-w-0 items-center justify-between gap-2 px-4 py-4 sm:px-6 sm:py-5 md:px-10">
				<Link
					to={ROUTES.chats}
					className="min-w-0 opacity-90 transition hover:opacity-100"
					aria-label={t('notFound.home')}
				>
					<BrandedLogo className="h-7 w-auto max-w-[8rem] sm:h-8 md:h-9" />
				</Link>
				<Link
					to={ROUTES.login}
					className="text-sm font-medium text-slate-600 underline-offset-4 transition hover:text-brand-primary hover:underline dark:text-slate-300"
				>
					{t('notFound.login')}
				</Link>
			</header>

			<main className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center px-4 pb-12 pt-6 sm:px-6 sm:pb-16 sm:pt-8 md:px-10">
				<motion.div
					className="w-full min-w-0 max-w-lg px-0 text-center"
					initial={{ opacity: 0, y: 24 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
				>
					<p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-brand-primary/90">
						{t('notFound.badge')}
					</p>
					<h1 className="bg-gradient-to-r from-slate-900 via-brand-primary to-indigo-600 bg-clip-text text-5xl font-black tracking-tight text-transparent sm:text-6xl md:text-8xl lg:text-9xl">
						404
					</h1>
					<h2 className="mt-4 text-xl font-bold text-slate-900 sm:text-2xl md:text-3xl dark:text-slate-100">
						{t('notFound.title')}
					</h2>
					<p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base md:text-lg dark:text-slate-400">
						{t('notFound.description')}
					</p>

					<motion.div
						className="mt-8 flex w-full min-w-0 max-w-sm flex-col items-stretch justify-center gap-3 sm:mx-auto sm:mt-10 sm:max-w-none sm:flex-row sm:items-center sm:gap-4"
						initial={{ opacity: 0, y: 12 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.12, duration: 0.4 }}
					>
						<Button
							type="button"
							size="lg"
							fullWidth
							className="w-full min-w-0 rounded-xl shadow-lg shadow-brand-primary/20 sm:w-auto sm:min-w-[200px]"
							onClick={() => navigate({ to: ROUTES.chats })}
						>
							{t('notFound.home')}
						</Button>
						<button
							type="button"
							onClick={() => window.history.back()}
							className="w-full min-w-0 rounded-xl border-2 border-slate-200/80 bg-white/80 px-6 py-2.5 text-sm font-semibold text-slate-700 shadow-sm backdrop-blur-sm transition hover:border-slate-300 hover:bg-white dark:border-slate-600 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-slate-500 dark:hover:bg-slate-800 sm:w-auto sm:min-w-[200px]"
						>
							{t('notFound.back')}
						</button>
					</motion.div>
				</motion.div>
			</main>

			<footer className="relative z-10 px-6 py-4 text-center text-xs text-slate-500 md:px-10 dark:text-slate-500">
				{t('notFound.hint')}
			</footer>
		</div>
	);
}
