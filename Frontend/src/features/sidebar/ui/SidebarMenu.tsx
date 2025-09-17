import { motion, AnimatePresence } from 'framer-motion';
import { useUnit } from 'effector-react';
import { $isSidebarOpen, sidebarClosed } from '../model/sidebar';
import { Link } from '@tanstack/react-router';
import { ROUTES } from '../../../shared/config/routes';
import { Switch } from '../../../shared/ui/Switch/Switch';
import { CallIcon, FavoriteIcon, GroupIcon, ProfileIcon, SettingsIcon, ThemeChangeIcon } from '../../../shared/assets';

export function SidebarMenu() {
	const [isOpen, close] = useUnit([$isSidebarOpen, sidebarClosed]);

	return (
		<AnimatePresence>
			{isOpen && (
				<>
					{/* Overlay */}
					<motion.div
						className="fixed inset-0 bg-black/40 z-40"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						onClick={close}
					/>

					<motion.aside
						className="fixed top-0 left-0 h-[93vh] mt-[7vh] w-[291px] bg-white shadow-lg z-50 flex flex-col 
             mr-[8px]  rounded-r-xl"
						initial={{ x: '-100%' }}
						animate={{ x: 0 }}
						exit={{ x: '-100%' }}
						transition={{ type: 'tween', duration: 0.3 }}
					>
						<div className="p-4 border-b">
							<div className="w-12 h-12 bg-blue-500 rounded-full mb-2" />
							<p className="font-extrabold ">Матвей Гончаров</p>
						</div>

						<nav className="flex flex-col gap-4 p-4">
							<Link to={ROUTES.profile} onClick={close} className="sidebar_link">
								<span>
									<ProfileIcon/>
								</span>
      Профиль
							</Link>
							<Link to={ROUTES.group_create} onClick={close} className="sidebar_link">
								<span>
									<GroupIcon/>
								</span>
      Создать группу
							</Link>
							<Link to={ROUTES.calls} onClick={close} className="sidebar_link">
								<span>
									<CallIcon/>
								</span>
      Звонки
							</Link>
							<Link to={ROUTES.favorites} onClick={close} className="sidebar_link">
								<span>
									<FavoriteIcon/>
								</span>
      Избранное
							</Link>
							<Link to={ROUTES.settings} onClick={close} className="sidebar_link">
								<span>
									<SettingsIcon/>
								</span>
      Настройки
							</Link>
						</nav>

						<div className="mt-auto p-4 border-t flex items-center">
							<span><ThemeChangeIcon/></span>
							<span className='ml-[10px] mr-10 text-sm font-extrabold'>Ночной режим</span>
							<Switch />
						</div>
					</motion.aside>


				</>
			)}
		</AnimatePresence>
	);
}
