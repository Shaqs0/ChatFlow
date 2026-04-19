import { sidebarToggled } from '../../../features/sidebar/model/sidebar';
import { ChatsList } from '../../../features/sidebar/ui/ChatList';
import { SearchPanel } from '../../../features/sidebar/ui/SearchPanel';
import { SearchToggle } from '../../../features/sidebar/ui/SearchToggle';
import { SidebarMenu } from '../../../features/sidebar/ui/SidebarMenu';
import { BurgerMenu, Logo } from '../../../shared/assets';
import { useUnit } from 'effector-react';
import { $chatsLoading } from '../../../entities/chat/model/store';
import { LoadingIndicator } from '@/entities';
import { useTranslation } from 'react-i18next';

export function Sidebar() {
	const { t } = useTranslation();
	const [toggle, chatsLoading] = useUnit([sidebarToggled, $chatsLoading]);

	return (
		<div className="relative flex h-screen flex-col overflow-hidden border-r border-slate-200/70 bg-gradient-to-b from-slate-50 via-[#E9EEF5] to-slate-100">
			<div className="sticky top-0 z-20 border-b border-slate-200/60 bg-white/75 px-3 py-3 backdrop-blur-md">
				<div className="flex items-center justify-between">
					<button
						type="button"
						onClick={toggle}
						className="rounded-xl bg-white p-2 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50"
						aria-label={t('sidebar.openMenu')}
					>
						<BurgerMenu className="cursor-pointer" />
					</button>
					<div className="flex items-center gap-2">
						<Logo className="h-9.25 w-38.25" />
						<LoadingIndicator isLoading={chatsLoading} />
					</div>
					<div className="p-1">
						<SearchToggle />
					</div>
				</div>
			</div>

			<div className="relative min-h-0 flex-1">
				<SidebarMenu />
				<ChatsList />
				<SearchPanel />
			</div>
		</div>
	);
}
