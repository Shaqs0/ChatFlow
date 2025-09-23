import { useUnit } from 'effector-react';
import { useEffect } from 'react';
import { $loading, $messages, fetchMessagesFx } from './model';
import { useParams } from '@tanstack/react-router';

export function ChatArea({ chatId: propChatId }: { chatId?: string }) {
	const params = useParams({ strict: false });
	const chatId = propChatId ?? params.chatId;

	const [messages, loading] = useUnit([$messages, $loading]);

	useEffect(() => {
		if (chatId) fetchMessagesFx({ chatId });
	}, [chatId]);

	if (!chatId) {
		return (
			<div className="flex h-[100vh] items-center justify-center">
				<button className="h-[30px] w-[300px] rounded-[20px] bg-[#E8E8E8] text-[13px] font-bold text-[#4361EE]">
          Выберите, кому вы бы хотели написать
				</button>
			</div>
		);
	}

	if (loading) {
		return (
			<div className="flex h-[100vh] items-center justify-center text-gray-500">
        Загрузка сообщений...
			</div>
		);
	}

	return (
		<div className="flex h-[100vh] flex-col gap-2 overflow-y-auto p-4">
			{messages.map((msg) => (
				<div
					key={msg.messageId}
					className="w-max max-w-[60%] rounded bg-blue-100 p-2"
				>
					<span className="text-sm">{msg.text}</span>
					<div className="text-xs text-gray-400">
						{new Date(msg.created).toLocaleTimeString()}
					</div>
				</div>
			))}
		</div>
	);
}
