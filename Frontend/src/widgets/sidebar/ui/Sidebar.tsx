import { sidebarToggled } from '../../../features/sidebar/model/sidebar';
import { ChatsList } from '../../../features/sidebar/ui/ChatList';
import { SearchPanel } from '../../../features/sidebar/ui/SearchPanel';
import { SearchToggle } from '../../../features/sidebar/ui/SearchToggle';
import { SidebarMenu } from '../../../features/sidebar/ui/SidebarMenu';
import { api } from '../../../shared/api/baseQuery';
import { BurgerMenu, Logo } from '../../../shared/assets';
import { useUnit } from 'effector-react';

export function Sidebar() {
	const toggle = useUnit(sidebarToggled);

	return (
		<div className="relative h-[100vh] bg-[#E9EEF5]">
			<div className="flex items-center justify-between p-3">
				<BurgerMenu className="cursor-pointer" onClick={toggle} />
				<Logo className="mx-2 h-[37px] w-[153px]" />
				<SearchToggle />
			</div>

			<SidebarMenu />
			<ChatsList /> 
			<SearchPanel />
			<button onClick={() => api.post('account/exit')} className=' rounded-sm bg-[black] p-2  text-[white]'>Выйти</button>
		</div>
	);
}
