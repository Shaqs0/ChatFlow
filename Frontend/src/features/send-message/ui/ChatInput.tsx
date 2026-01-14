import { useEffect, useState } from 'react';
import { useUnit } from 'effector-react';
import { useSearch } from '@tanstack/react-router';
import { sendMessage } from '@/features/send-message/model/sendMessageFx';
import { editMessage } from '@/features/edit-message/model/editMessageFx';
import { $editingMessage, cancelEditing, finishEditing } from '@/features/edit-message/model/editing';

export function ChatInput({ senderId }: { senderId: string }) {
	const [text, setText] = useState('');

	const [editing, send, edit, cancel, finish] = useUnit([
		$editingMessage,
		sendMessage,
		editMessage,
		cancelEditing,
		finishEditing,
	]);

	const search = useSearch({ from: '/' });
	const chatId = search.chatId as string | undefined;

	useEffect(() => {
		if (editing) setText(editing.text);
	}, [editing]);

	const handleSend = (e?: React.FormEvent) => {
		e?.preventDefault();
		if (!text.trim()) return;

		if (editing && chatId) {
			edit({ chatId, messageId: editing.messageId, text });
			finish(); 
		} else {
			send({ chatId, text, senderId });
		}

		setText('');
	};

	return (
		<form onSubmit={handleSend} className="flex items-center gap-2 border-t p-2">
			{editing && (
				<div className="absolute -top-8 right-0 left-0 flex items-center justify-between rounded-t-md bg-gray-100 px-3 py-1 text-sm text-gray-700">
					<span>Редактирование сообщения</span>
					<button
						type="button"
						onClick={() => {
							cancel();
							setText('');
						}}
						className="text-blue-500 hover:underline"
					>
            ✕
					</button>
				</div>
			)}

			<input
				type="text"
				value={text}
				onChange={(e) => setText(e.target.value)}
				onKeyDown={(e) => e.key === 'Enter' && handleSend(e)}
				placeholder={editing ? 'Редактируйте сообщение...' : 'Напишите сообщение...'}
				className="flex-1 rounded-xl border px-3 py-2 focus:ring-2 focus:ring-blue-400 focus:outline-none"
			/>

			{editing ? (
				<>
					<button
						type="submit"
						className="rounded-xl bg-blue-500 px-4 py-2 text-white hover:bg-blue-600"
					>
            Сохранить
					</button>
					<button
						type="button"
						onClick={() => {
							cancel();
							setText('');
						}}
						className="rounded-xl border px-4 py-2 text-gray-600 hover:bg-gray-100"
					>
            Отмена
					</button>
				</>
			) : (
				<button
					type="submit"
					disabled={!text.trim()}
					className="rounded-xl bg-blue-500 px-4 py-2 text-white hover:bg-blue-600 disabled:opacity-50"
				>
          Отправить
				</button>
			)}
		</form>
	);
}
