import { useUnit } from 'effector-react';
import { CloseIcon, SearchIcon } from '../../../shared/assets';
import { $isSearchSidebarOpen, searchSidebarToggled } from '../model/sidebar';

export function SearchToggle() {
	const [isOpen, toggle] = useUnit([$isSearchSidebarOpen, searchSidebarToggled]);

	return (
		<button
			type="button"
			className="size-[20px] cursor-pointer bg-transparent p-0 text-slate-700 dark:text-slate-200"
			onClick={toggle}
		>
			{isOpen ? <CloseIcon className="size-[20px]" /> : <SearchIcon className="h-[20px] w-[25px]" />}
		</button>
	);
}
