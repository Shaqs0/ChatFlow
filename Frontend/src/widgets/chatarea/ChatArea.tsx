import { useUnit } from 'effector-react';
import { sendMessage } from '../../features/send-message/model/sendMessageFx';
import { useChatMessages } from '../../entities/message/model/useChatMessages';
import { useState, useEffect } from 'react';
import { MessageList } from '../../entities/message/ui/MessageList';
import { SendMessageForm } from '../../features/send-message/ui/SendMessageForm';
import { $chatInfo, loadChatInfo } from '../../features/chat/model/chatInfo';
import { PinnedMessagesPanel } from '../../features/pin-message/ui/PinnedMessagesPanel';

export function ChatArea() {
	const chatInfo = useUnit($chatInfo);
	const chatId = chatInfo?.chatId;

	const { messages, containerRef, endRef, handleScroll, scrollToBottom } =
		useChatMessages(chatId);

	const loadInfo = useUnit(loadChatInfo);
	const [text, setText] = useState('');

	useEffect(() => {
		if (chatId) loadInfo(chatId);
	}, [chatId, loadInfo]);

	const handleSend = (e?: React.FormEvent) => {
		e?.preventDefault();
		if (!text.trim() || !chatId) return;

		sendMessage({ chatId, text });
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

			<div className="flex flex-1 flex-col-reverse overflow-y-auto p-4">
				<MessageList
					messages={messages}
					containerRef={containerRef}
					endRef={endRef}
					chatId={chatId}
					onScroll={handleScroll}
				/>
			</div>

			{chatId && <PinnedMessagesPanel chatId={chatId} />}

			<div className="flex-shrink-0 border-t bg-white p-4">
				<SendMessageForm text={text} setText={setText} onSend={handleSend} />
			</div>
		</div>
	);
}
