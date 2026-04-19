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
		<div className="flex h-[100vh]">
			<div className="w-[350px] border-r border-slate-200/70">
				<Sidebar />
			</div>
			<div className="flex-1">
				{chatId ? (
					<ChatArea />
				) : (
					<div className="flex h-full items-center justify-center text-gray-500">
						{t('chat.selectChat')}
					</div>
				)}
			</div>
		</div>
	);
}