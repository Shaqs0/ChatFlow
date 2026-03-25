import { useEffect } from 'react';
import { Sidebar } from '../../widgets/sidebar/ui/Sidebar';
import { ChatArea } from '../../widgets/chatarea/ChatArea';
import { useSearch } from '@tanstack/react-router';
import { fetchChatInfoFx } from '../../features/chat/model/chatInfo';

export function MainPage() {
	const search = useSearch({ from: '/' });
	const chatId = (search as { chatId?: string }).chatId;

	useEffect(() => {
		if (chatId) {
			fetchChatInfoFx(chatId);
		}
	}, [chatId]);

	return (
		<div className="flex h-[100vh]">
			<div className="w-[350px] border-r">
				<Sidebar />
			</div>
			<div className="flex-1">
				{chatId ? (
					<ChatArea />
				) : (
					<div className="flex h-full items-center justify-center text-gray-500">
						Выберите чат
					</div>
				)}
			</div>
		</div>
	);
}