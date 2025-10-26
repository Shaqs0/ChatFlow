import { sidebarToggled } from '../../../features/sidebar/model/sidebar';
import { ChatsList } from '../../../features/sidebar/ui/ChatList';
import { SearchPanel } from '../../../features/sidebar/ui/SearchPanel';
import { SearchToggle } from '../../../features/sidebar/ui/SearchToggle';
import { SidebarMenu } from '../../../features/sidebar/ui/SidebarMenu';
import { api } from '../../../shared/api/baseQuery';
import { BurgerMenu, Logo } from '../../../shared/assets';
import { useUnit } from 'effector-react';
import { $chatsLoading } from '../../../entities/chat/model/store';
import { LoadingIndicator } from '../../../shared/ui/LoadingIndicator/LoadingIndicator';

export function Sidebar() {
	const [toggle, chatsLoading] = useUnit([sidebarToggled, $chatsLoading]);

	return (
		<div className="relative h-[100vh] bg-[#E9EEF5]">
			<div className="flex items-center justify-between p-3">
				<BurgerMenu className="cursor-pointer" onClick={toggle} />
				<div className="flex items-center gap-2">
					<Logo className="h-[37px] w-[153px]" />
					<LoadingIndicator isLoading={chatsLoading} />
				</div>
				<SearchToggle />
			</div>

			<SidebarMenu />
			<ChatsList /> 
			<SearchPanel />
			<button onClick={() => api.post('account/exit')} className=' rounded-sm bg-[black] p-2  text-[white]'>Выйти</button>
		</div>
	);
}
