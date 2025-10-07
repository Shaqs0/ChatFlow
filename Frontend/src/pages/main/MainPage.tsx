import { Sidebar } from '../../widgets/sidebar/ui/Sidebar';
import { ChatArea } from '../../widgets/chatarea/ChatArea';
import { useSearch } from '@tanstack/react-router';
import { fetchChatInfoFx } from '../../features/chat/model/chatInfo';

export function MainPage() {
	const search = useSearch({ from: '/' });
	const chatId = search.chatId;
	console.log(`Sender Id from MainPage ${chatId}`);
	fetchChatInfoFx(chatId);

	return (
		<div className="flex h-[100vh]">
			<div className="w-[350px] border-r">
				<Sidebar />
			</div>
			<div className="flex-1">
				{chatId ? (
					<ChatArea chatId={chatId} />
				) : (
					<div className="flex h-full items-center justify-center text-gray-500">
            Выберите чат
					</div>
				)}
			</div>
		</div>
	);
}