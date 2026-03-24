import { motion, AnimatePresence } from 'framer-motion';
import { useUnit } from 'effector-react';
import { $isSidebarOpen, sidebarClosed } from '../model/sidebar';
import { Link } from '@tanstack/react-router';
import { ROUTES } from '../../../shared/config/routes';
import { Switch } from '../../../shared/ui/Switch/Switch';
import { CallIcon, FavoriteIcon, GroupIcon, ProfileIcon, SettingsIcon, ThemeChangeIcon } from '../../../shared/assets';
import { $auth } from '../../auth/model/auth';


export function SidebarMenu() {
	const [isOpen, close] = useUnit([$isSidebarOpen, sidebarClosed]);
	const userInfo = useUnit($auth);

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
						className="fixed top-0 left-0 z-50 mt-[7vh] mr-[8px] flex h-[93vh] w-[291px] flex-col rounded-r-xl 
             bg-white  shadow-lg"
						initial={{ x: '-100%' }}
						animate={{ x: 0 }}
						exit={{ x: '-100%' }}
						transition={{ type: 'tween', duration: 0.3 }}
					>
						<div className="border-b border-[#cecece] p-4">
							<div className="mb-2 h-12 w-12 rounded-full bg-[var(--color-primary-blue)]" />
							<p className="font-extrabold ">{userInfo.name} {userInfo.surname}</p>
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

						<div className="mt-auto flex items-center border-t border-[#cecece] p-4">
							<div className='mr-[65px] flex items-center gap-[10px]'>
								<span><ThemeChangeIcon/></span>
								<span className='text-sm font-extrabold text-nowrap'>Ночной режим</span>
							</div>
							<Switch />
						</div>
					</motion.aside>


				</>
			)}
		</AnimatePresence>
	);
}
