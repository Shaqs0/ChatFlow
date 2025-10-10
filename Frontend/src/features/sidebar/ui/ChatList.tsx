import { useUnit } from 'effector-react';
import { $chats, chatsRefreshed } from '../../../entities/chat/model/store';
import { useEffect } from 'react';
import { Link } from '@tanstack/react-router';
import { $messagesLoading } from '../../../entities/message/model/store';
import { DialogCard } from '../../../entities/dialog/DialogCard';

type PrivateChat = { chatId: string; targetPersonId: string };
type GroupChat = { chatId: string; title: string; imageUrl?: string };
type Chat = PrivateChat | GroupChat;

function isGroupChat(chat: Chat): chat is GroupChat {
	return 'title' in chat;
}

export function ChatsList() {
	const [chats, loading] = useUnit([$chats, $messagesLoading]);

	useEffect(() => {
		chatsRefreshed();
	}, []);

	if (loading) {
		return (
			<div className="flex flex-col gap-2 p-3">
				{Array.from({ length: 3 }).map((_, i) => (
					<div key={i} className="h-8 w-full animate-pulse rounded bg-gray-200" />
				))}
			</div>
		);
	}

	
	if (!chats.length) {
		return <div className="p-3 text-gray-500">Чатов нет</div>;
	}

	return (
		<div className="flex flex-col">
			{chats.map((chat) => (
				<Link
					key={chat.chatId}
					to="/"
					search={{ chatId: chat.chatId }}
					className="flex items-center gap-3 p-2 transition-colors hover:bg-gray-100"
				>
					{isGroupChat(chat) ? (
						<>
							{chat.imageUrl ? (
								<img
									src={chat.imageUrl}
									alt={chat.title}
									className="h-8 w-8 rounded-full object-cover"
								/>
							) : (
								<div className="h-8 w-8 rounded-full bg-gray-300" />
							)}
							<span className="font-medium">{chat.title}</span>
						</>
					) : (
						<DialogCard personId={chat.targetPersonId} />
					)}
				</Link>
			))}
		</div>
	);
}
