import { useUnit } from 'effector-react';
import { $session } from '../../features/auth/model/auth';
import { sendMessage } from '../../features/send-message/model/sendMessageFx';
import { useParams } from '@tanstack/react-router';
import { useChatMessages } from '../../entities/message/model/useChatMessages';
import { useState, useEffect } from 'react';
import { MessageList } from '../../entities/message/ui/MessageList';
import { SendMessageForm } from '../../features/send-message/ui/SendMessageForm';
import { $chatInfo, loadChatInfo } from '../../features/chatInfo/model/store';

export function ChatArea({ chatId: propChatId }: { chatId?: string }) {
	// Получаем chatId либо из пропсов, либо из URL
	const params = useParams({ strict: false });
	const chatId = propChatId ?? params.chatId;

	// Данные сессии
	const session = useUnit($session);
	const senderId = session?.personId;

	// ⚡️ Хук для сообщений
	const { messages, containerRef, endRef, handleScroll, scrollToBottom } =
    useChatMessages(chatId);

	// ⚡️ Хук для информации о чате
	const chatInfo = useUnit($chatInfo);
	const loadInfo = useUnit(loadChatInfo);

	// Локальный state для формы
	const [text, setText] = useState('');

	// Загружаем информацию о чате при изменении chatId
	useEffect(() => {
		if (chatId) loadInfo(chatId);
	}, [chatId, loadInfo]);

	// Отправка сообщения
	const handleSend = (e?: React.FormEvent) => {
		e?.preventDefault();
		if (!text.trim() || !chatId || !senderId) return;

		sendMessage({ chatId, text, senderId });
		setText('');
		scrollToBottom();
	};

	if (!chatId) {
		return (
			<div className="flex h-full items-center justify-center text-gray-500">
        Выберите чат
			</div>
		);
	}

	return (
		<div className="flex h-screen flex-col">
			<div className="flex-shrink-0 border-b bg-gray-50 p-4">
				{chatInfo ? (
					<div className="flex items-center gap-2">
						{chatInfo.imageUrl && (
							<img
								src={chatInfo.imageUrl}
								alt={chatInfo.title}
								className="h-10 w-10 rounded-full object-cover"
							/>
						)}
						<h2 className="text-lg font-semibold">{chatInfo.title}</h2>
					</div>
				) : (
					<div>Загрузка информации о чате...</div>
				)}
			</div>

			<div className="flex-1 overflow-y-auto p-4">
				<MessageList
					messages={messages}
					containerRef={containerRef}
					endRef={endRef}
					onScroll={handleScroll}
				/>
			</div>

			<div className="border-t bg-white p-4">
				<SendMessageForm text={text} setText={setText} onSend={handleSend} />
			</div>
		</div>
	);
}
