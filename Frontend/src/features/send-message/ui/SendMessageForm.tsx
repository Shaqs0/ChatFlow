import { useState, useEffect } from 'react';
import { useUnit } from 'effector-react';
import { sendMessage } from '../model/sendMessageFx';
import { editMessageFx } from '../../edit-message/model/editMessageFx';
import { $editingMessage, cancelEditing } from '../../edit-message/model/editing';

type Props = {
  senderId: string;
  chatId: string;
  onUserInteraction?: () => void;
};

export function SendMessageForm({ senderId, chatId, onUserInteraction }: Props) {
	const [text, setText] = useState('');

	const send = useUnit(sendMessage);
	const editMessage = useUnit(editMessageFx);
	const editing = useUnit($editingMessage);
	const cancel = useUnit(cancelEditing);

	const handleSubmit = (e?: React.FormEvent) => {
		e?.preventDefault();
		if (!text.trim()) return;

		onUserInteraction?.();

		if (editing) {
			editMessage({
				chatId: editing.chatId,
				messageId: editing.messageId,
				text,
			});
			cancel();
		} else {
			send({ chatId, text, senderId });
		}

		setText('');
	};

	useEffect(() => {
		if (editing) setText(editing.text);
	}, [editing]);

	return (
		<form onSubmit={handleSubmit} className="flex items-center gap-2 py-2 pb-2">
			<input
				type="text"
				value={text}
				onChange={(e) => setText(e.target.value)}
				placeholder={editing ? 'Редактирование сообщения...' : 'Напишите сообщение...'}
				className="flex-1 rounded-xl border px-3 py-2 focus:ring-2 focus:ring-blue-400 focus:outline-none"
			/>
			{editing && (
				<button
					type="button"
					onClick={cancel}
					className="rounded-xl bg-gray-400 px-4 py-2 text-white hover:bg-gray-500"
				>
          Отмена
				</button>
			)}
			<button
				type="submit"
				disabled={!text.trim()}
				className={`rounded-xl px-4 py-2 text-white disabled:opacity-50 ${
					editing ? 'bg-green-500 hover:bg-green-600' : 'bg-blue-500 hover:bg-blue-600'
				}`}
			>
				{editing ? 'Сохранить' : 'Отправить'}
			</button>
		</form>
	);
}
