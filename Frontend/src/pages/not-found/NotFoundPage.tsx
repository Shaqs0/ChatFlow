import { Link, useNavigate } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/shared/config/routes';
import { Button } from '@/shared/ui/Button/Button';
import { Logo } from '@/shared/assets';

export function NotFoundPage() {
	const { t } = useTranslation();
	const navigate = useNavigate();

	return (
		<div className="relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-br from-slate-50 via-[#e9eef5] to-slate-200">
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

			<header className="relative z-10 flex items-center justify-between px-6 py-5 md:px-10">
				<Link
					to={ROUTES.chats}
					className="opacity-90 transition hover:opacity-100"
					aria-label={t('notFound.home')}
				>
					<Logo className="h-8 w-auto md:h-9" />
				</Link>
				<Link
					to={ROUTES.login}
					className="text-sm font-medium text-slate-600 underline-offset-4 transition hover:text-brand-primary hover:underline"
				>
					{t('notFound.login')}
				</Link>
			</header>

			<main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-16 pt-8 md:px-10">
				<motion.div
					className="w-full max-w-lg text-center"
					initial={{ opacity: 0, y: 24 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
				>
					<p className="mb-2 text-sm font-semibold uppercase tracking-[0.2em] text-brand-primary/90">
						{t('notFound.badge')}
					</p>
					<h1 className="bg-gradient-to-r from-slate-900 via-brand-primary to-indigo-600 bg-clip-text text-7xl font-black tracking-tight text-transparent sm:text-8xl md:text-9xl">
						404
					</h1>
					<h2 className="mt-4 text-2xl font-bold text-slate-900 md:text-3xl">{t('notFound.title')}</h2>
					<p className="mx-auto mt-3 max-w-md text-base leading-relaxed text-slate-600 md:text-lg">
						{t('notFound.description')}
					</p>

					<motion.div
						className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4"
						initial={{ opacity: 0, y: 12 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ delay: 0.12, duration: 0.4 }}
					>
						<Button
							type="button"
							size="lg"
							className="min-w-[200px] rounded-xl shadow-lg shadow-brand-primary/20"
							onClick={() => navigate({ to: ROUTES.chats })}
						>
							{t('notFound.home')}
						</Button>
						<button
							type="button"
							onClick={() => window.history.back()}
							className="min-w-[200px] rounded-xl border-2 border-slate-200/80 bg-white/80 px-6 py-2.5 text-sm font-semibold text-slate-700 shadow-sm backdrop-blur-sm transition hover:border-slate-300 hover:bg-white"
						>
							{t('notFound.back')}
						</button>
					</motion.div>
				</motion.div>
			</main>

			<footer className="relative z-10 px-6 py-4 text-center text-xs text-slate-500 md:px-10">
				{t('notFound.hint')}
			</footer>
		</div>
	);
}
