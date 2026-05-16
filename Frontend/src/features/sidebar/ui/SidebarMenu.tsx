import { motion, AnimatePresence } from 'framer-motion';
import { useUnit } from 'effector-react';
import { useQuery } from '@tanstack/react-query';
import { $isSidebarOpen, sidebarClosed } from '../model/sidebar';
import { Link } from '@tanstack/react-router';
import { ROUTES } from '../../../shared/config/routes';
import { Switch } from '../../../shared/ui/Switch/Switch';
import { CloseIcon, FavoriteIcon, GroupIcon, ProfileIcon, SettingsIcon, ThemeChangeIcon } from '../../../shared/assets';
import { $auth } from '@/features/auth/model/auth';
import { $theme, themeToggled } from '@/features/theme/model/theme';
import { useTranslation } from 'react-i18next';
import { formatPersonName } from '@/shared/lib/formatPersonName';
import { getMyProfile, getMyProfileSummary } from '@/features/settings/api/settingsApi';
import { profileQueryKey, profileSummaryQueryKey } from '@/features/settings/model/useSettings';

function formatTagForDisplay(tag: string | undefined): string | null {
	const t = tag?.trim();
	if (!t) return null;
	return t.startsWith('@') ? t : `@${t}`;
}

export function SidebarMenu() {
	const { t } = useTranslation();
	const [isOpen, close, theme, toggleTheme] = useUnit([
		$isSidebarOpen,
		sidebarClosed,
		$theme,
		themeToggled,
	]);
	const userInfo = useUnit($auth);

	const { data: mySummary } = useQuery({
		queryKey: profileSummaryQueryKey,
		queryFn: getMyProfileSummary,
		staleTime: 60_000,
		enabled: Boolean(userInfo?.personId),
	});

	const { data: myProfile } = useQuery({
		queryKey: profileQueryKey,
		queryFn: getMyProfile,
		staleTime: 60_000,
		enabled: Boolean(userInfo?.personId),
	});
	const profileTag = formatTagForDisplay(myProfile?.tag);

	const displayName = formatPersonName(mySummary ?? myProfile ?? null, userInfo?.personId ?? '');
	const avatarUrl =
		mySummary?.image?.url ?? myProfile?.images?.[0]?.url ?? null;
	const avatarSrc =
		avatarUrl ??
		(displayName
			? `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=E9EEF5&color=1D4ED8`
			: null);

	const navItems = [
		{ to: ROUTES.profile, icon: <ProfileIcon />, label: t('sidebar.menu.profile') },
		{ to: ROUTES.favorites, icon: <FavoriteIcon />, label: t('sidebar.menu.favorites') },
		{ to: ROUTES.group_create, icon: <GroupIcon />, label: t('sidebar.menu.createGroup') },
		{ to: ROUTES.settings, icon: <SettingsIcon />, label: t('sidebar.menu.settings') },
	];

	return (
		<AnimatePresence>
			{isOpen && (
				<>
					<motion.div
						className="fixed inset-0 z-40 bg-black/40"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						onClick={close}
					/>

					<motion.aside
						className="fixed left-0 top-0 z-50 flex w-full max-w-full flex-col overflow-hidden border-slate-200/70 bg-white/95 shadow-2xl backdrop-blur dark:border-slate-600/50 dark:bg-slate-900/95 max-md:mt-0 max-md:h-[100dvh] max-md:max-h-[100dvh] max-md:rounded-none max-md:border-r-0 md:mt-[7vh] md:mr-1 md:h-[min(93dvh,100vh-7vh)] md:w-[min(100vw-0.5rem,308px)] md:max-w-[calc(100vw-0.5rem)] md:rounded-r-2xl md:border md:border-slate-200/70 dark:md:border-slate-600/50"
						initial={{ x: '-100%' }}
						animate={{ x: 0 }}
						exit={{ x: '-100%' }}
						transition={{ type: 'tween', duration: 0.3 }}
					>
						<div className="border-b border-slate-200/80 bg-gradient-to-r from-slate-50 to-blue-50/70 p-5 pt-[max(1.25rem,env(safe-area-inset-top))] dark:border-slate-600/50 dark:from-slate-800/90 dark:to-slate-900/90">
							<div className="mb-3 flex items-start justify-between gap-3">
								<div className="min-w-0 flex-1">
									<div className="mb-3 h-14 w-14 overflow-hidden rounded-full bg-brand-primary/15 ring-2 ring-white shadow dark:ring-slate-600/80">
										{avatarSrc ? (
											<img src={avatarSrc} alt="" className="h-full w-full object-cover" />
										) : null}
									</div>
									<p className="text-base font-bold text-slate-900 dark:text-slate-100">{displayName}</p>
									{profileTag && (
										<p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{profileTag}</p>
									)}
								</div>
								<button
									type="button"
									onClick={close}
									className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-600 transition hover:bg-white/80 hover:text-slate-900 md:hidden dark:text-slate-300 dark:hover:bg-slate-700/80 dark:hover:text-white"
									aria-label={t('common.close')}
								>
									<CloseIcon className="h-6 w-6" />
								</button>
							</div>
						</div>

						<nav className="flex flex-col gap-1.5 p-3">
							{navItems.map((item) => (
								<Link
									key={item.to}
									to={item.to}
									onClick={close}
									className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
								>
									<span className="text-slate-600 dark:text-slate-300">{item.icon}</span>
									{item.label}
								</Link>
							))}
						</nav>

						<div className="mt-auto border-t border-slate-200/80 bg-slate-50/70 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] dark:border-slate-600/50 dark:bg-slate-900/60">
							<div className="flex items-center justify-between">
								<div className="flex items-center gap-2.5">
									<span className="text-slate-600 dark:text-slate-300">
										<ThemeChangeIcon />
									</span>
									<span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{t('sidebar.nightMode')}</span>
								</div>
								<Switch isOn={theme === 'dark'} onToggle={toggleTheme} />
							</div>
						</div>
					</motion.aside>


				</>
			)}
		</AnimatePresence>
	);
}
