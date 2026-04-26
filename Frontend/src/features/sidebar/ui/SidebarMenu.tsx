import { motion, AnimatePresence } from 'framer-motion';
import { useUnit } from 'effector-react';
import { $isSidebarOpen, sidebarClosed } from '../model/sidebar';
import { Link } from '@tanstack/react-router';
import { ROUTES } from '../../../shared/config/routes';
import { Switch } from '../../../shared/ui/Switch/Switch';
import { CallIcon, FavoriteIcon, GroupIcon, ProfileIcon, SettingsIcon, ThemeChangeIcon } from '../../../shared/assets';
import { $auth } from '@/features/auth/model/auth';
import { usePerson } from '@/entities/person/model/usePerson';
import { $theme, themeToggled } from '@/features/theme/model/theme';
import { useTranslation } from 'react-i18next';
import { formatPersonName } from '@/shared/lib/formatPersonName';

export function SidebarMenu() {
	const { t } = useTranslation();
	const [isOpen, close, theme, toggleTheme] = useUnit([
		$isSidebarOpen,
		sidebarClosed,
		$theme,
		themeToggled,
	]);
	const userInfo = useUnit($auth);
	const person = usePerson(userInfo?.personId ?? null);
	const displayName = formatPersonName(person, userInfo?.personId ?? '');
	const profileTag = person ? `@${person.name.toLowerCase()}_${person.surname.toLowerCase()}` : null;

	const navItems = [
		{ to: ROUTES.profile, icon: <ProfileIcon />, label: t('sidebar.menu.profile') },
		{ to: ROUTES.group_create, icon: <GroupIcon />, label: t('sidebar.menu.createGroup') },
		{ to: ROUTES.calls, icon: <CallIcon />, label: t('sidebar.menu.calls') },
		{ to: ROUTES.favorites, icon: <FavoriteIcon />, label: t('sidebar.menu.favorites') },
		{ to: ROUTES.settings, icon: <SettingsIcon />, label: t('sidebar.menu.settings') },
	];

	return (
		<AnimatePresence>
			{isOpen && (
				<>
					{/* Overlay */}
					<motion.div
						className="fixed inset-0 z-40 bg-black/40"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						onClick={close}
					/>

					<motion.aside
						className="fixed left-0 top-0 z-50 mt-[7vh] mr-1 flex h-[min(93dvh,100vh-7vh)] w-[min(100vw-0.5rem,308px)] max-w-[calc(100vw-0.5rem)] flex-col overflow-hidden rounded-r-2xl border border-slate-200/70 bg-white/95 shadow-2xl backdrop-blur dark:border-slate-600/50 dark:bg-slate-900/95"
						initial={{ x: '-100%' }}
						animate={{ x: 0 }}
						exit={{ x: '-100%' }}
						transition={{ type: 'tween', duration: 0.3 }}
					>
						<div className="border-b border-slate-200/80 bg-gradient-to-r from-slate-50 to-blue-50/70 p-5 dark:border-slate-600/50 dark:from-slate-800/90 dark:to-slate-900/90">
							<div className="mb-3 h-14 w-14 overflow-hidden rounded-full bg-brand-primary/15 ring-2 ring-white shadow dark:ring-slate-600/80">
								{person?.image?.url ? <img src={person.image.url} alt="" className="h-full w-full object-cover" /> : null}
							</div>
							<p className="text-base font-bold text-slate-900 dark:text-slate-100">{displayName}</p>
							{profileTag && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{profileTag}</p>}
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

						<div className="mt-auto border-t border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-600/50 dark:bg-slate-900/60">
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
