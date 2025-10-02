import { useState } from 'react';
import { useUnit } from 'effector-react';
import { sendMessage } from '../model/sendMessageFx';
import { useSearch } from '@tanstack/react-router';

export function ChatInput({ senderId }: { senderId: string }) {
	const [text, setText] = useState('');
	const send = useUnit(sendMessage);

	const search = useSearch({ from: '/' });
	const chatId = search.chatId as string | undefined;

	const handleSend = (e?: React.FormEvent) => {
		e?.preventDefault();
		if (!text.trim()) return;

		send({ chatId, text, senderId }); 
	};

	console.log('ChatInput chatId =', chatId);

	return (
		<form onSubmit={handleSend} className="flex items-center gap-2 border-t p-2">
			<input
				type="text"
				value={text}
				onChange={(e) => setText(e.target.value)}
				onKeyDown={(e) => e.key === 'Enter' && handleSend(e)}
				placeholder="Напишите сообщение..."
				className="flex-1 rounded-xl border px-3 py-2 focus:ring-2 focus:ring-blue-400 focus:outline-none"
			/>
			<button
				type="submit"
				disabled={!text.trim()}
				className="rounded-xl bg-blue-500 px-4 py-2 text-white hover:bg-blue-600 disabled:opacity-50"
			>
        Отправить
			</button>
		</form>
	);
}
