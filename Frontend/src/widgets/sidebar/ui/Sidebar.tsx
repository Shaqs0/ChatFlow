import { sidebarToggled } from '../../../features/sidebar/model/sidebar';
import { SearchPanel } from '../../../features/sidebar/ui/SearchPanel';
import { SearchToggle } from '../../../features/sidebar/ui/SearchToggle';
import { SidebarMenu } from '../../../features/sidebar/ui/SidebarMenu';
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
			<SearchPanel />
		</div>
	);
}
