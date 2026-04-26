import { Sidebar } from '@/widgets/sidebar/ui/Sidebar';
import { ChatArea } from '@/widgets/chatarea';
import { useRouterState } from '@tanstack/react-router';
import { getChatIdFromSearch } from '@/shared/lib/getChatIdFromSearch';
import { useTranslation } from 'react-i18next';

export function MainPage() {
	const { t } = useTranslation();
	const search = useRouterState({ select: (state) => state.location.search });
	const chatId = getChatIdFromSearch(search);

	return (
		<div className="flex h-[100dvh] min-h-0 w-full max-w-full overflow-hidden bg-white dark:bg-slate-950">
			<div
				className={
					chatId
						? 'hidden h-full min-h-0 w-full min-w-0 border-r border-slate-200/70 dark:border-slate-700/50 max-md:overflow-hidden md:flex md:w-[350px] md:shrink-0'
						: 'flex h-full min-h-0 w-full min-w-0 border-r border-slate-200/70 dark:border-slate-700/50 max-md:overflow-hidden md:shrink-0 md:w-[350px]'
				}
			>
				<Sidebar />
			</div>
			<div
				className={
					!chatId
						? 'hidden min-h-0 flex-1 dark:bg-slate-950 max-md:min-w-0 md:flex md:min-w-0'
						: 'flex min-h-0 min-w-0 flex-1 flex-col dark:bg-slate-950'
				}
			>
				{chatId ? (
					<ChatArea />
				) : (
					<div className="flex h-full min-h-0 items-center justify-center px-4 text-center text-sm text-gray-500 dark:text-slate-400 sm:text-base">
						{t('chat.selectChat')}
					</div>
				)}
			</div>
		</div>
	);
}