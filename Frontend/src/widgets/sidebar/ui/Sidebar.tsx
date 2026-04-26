import { sidebarToggled } from '../../../features/sidebar/model/sidebar';
import { ChatsList } from '../../../features/sidebar/ui/ChatList';
import { SearchPanel } from '../../../features/sidebar/ui/SearchPanel';
import { SearchToggle } from '../../../features/sidebar/ui/SearchToggle';
import { SidebarMenu } from '../../../features/sidebar/ui/SidebarMenu';
import { BurgerMenu } from '../../../shared/assets';
import { BrandedLogo } from '@/shared/ui/BrandedLogo/BrandedLogo';
import { useUnit } from 'effector-react';
import { useIsFetching } from '@tanstack/react-query';
import { chatQueryKeys } from '@/entities/chat/api/chatQueryKeys';
import { LoadingIndicator } from '@/entities';
import { useTranslation } from 'react-i18next';

export function Sidebar() {
	const { t } = useTranslation();
	const [toggle] = useUnit([sidebarToggled]);
	const chatsLoading = useIsFetching({ queryKey: chatQueryKeys.list() }) > 0;

	return (
		<div className="relative flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden border-r border-slate-200/70 bg-gradient-to-b from-slate-50 via-[#E9EEF5] to-slate-100 dark:border-slate-700/50 dark:from-slate-900 dark:via-slate-900/95 dark:to-slate-950">
			<div className="sticky top-0 z-20 border-b border-slate-200/60 bg-white/75 px-3 py-3 backdrop-blur-md dark:border-slate-700/50 dark:bg-slate-900/90">
				<div className="grid w-full min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1.5 sm:gap-2">
					<button
						type="button"
						onClick={toggle}
						className="shrink-0 rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 dark:bg-slate-800 dark:ring-slate-600 dark:hover:bg-slate-700 sm:p-2"
						aria-label={t('sidebar.openMenu')}
					>
						<BurgerMenu className="cursor-pointer text-slate-700 dark:text-slate-200" />
					</button>
					<div className="flex min-w-0 items-center justify-center gap-1.5 sm:gap-2">
						<BrandedLogo className="h-7 w-[7.1rem] shrink-0 sm:h-8 sm:w-[8.1rem] md:h-[2.3125rem] md:w-[9.5625rem] md:max-w-full" />
						<LoadingIndicator isLoading={chatsLoading} />
					</div>
					<div className="shrink-0 p-0.5 sm:p-1">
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
