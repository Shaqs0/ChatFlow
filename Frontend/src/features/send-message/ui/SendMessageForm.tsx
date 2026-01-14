import { memo, useCallback, useEffect, useState } from 'react';
import { useUnit } from 'effector-react';
import { sendMessage } from '@/features/send-message/model/sendMessageFx';
import { editMessageFx } from '@/features/edit-message/model/editMessageFx';
import { $editingMessage, cancelEditing } from '@/features/edit-message/model/editing';

interface SendMessageFormProps {
  senderId: string;
  chatId: string;
  onUserInteraction?: () => void;
}

interface MessageInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  disabled?: boolean;
}

interface ActionButtonsProps {
  isEditing: boolean;
  onCancel: () => void;
  onSubmit: () => void;
  disabled: boolean;
}

const MessageInput = memo<MessageInputProps>(({ 
	value, 
	onChange, 
	placeholder, 
	disabled = false 
}) => (
	<input
		type="text"
		value={value}
		onChange={(e) => onChange(e.target.value)}
		placeholder={placeholder}
		disabled={disabled}
		className="flex-1 rounded-xl border px-3 py-2 focus:ring-2 focus:ring-blue-400 focus:outline-none disabled:opacity-50"
	/>
));

MessageInput.displayName = 'MessageInput';

const ActionButtons = memo<ActionButtonsProps>(({ 
	isEditing, 
	onCancel, 
	disabled 
}) => (
	<>
		{isEditing && (
			<button
				type="button"
				onClick={onCancel}
				className="rounded-xl bg-gray-400 px-4 py-2 text-white transition-colors hover:bg-gray-500"
			>
        Отмена
			</button>
		)}
		<button
			type="submit"
			disabled={disabled}
			className={`rounded-xl px-4 py-2 text-white transition-colors disabled:opacity-50 ${
				isEditing 
					? 'bg-green-500 hover:bg-green-600' 
					: 'bg-blue-500 hover:bg-blue-600'
			}`}
		>
			{isEditing ? 'Сохранить' : 'Отправить'}
		</button>
	</>
));

ActionButtons.displayName = 'ActionButtons';

export const SendMessageForm = memo<SendMessageFormProps>(({ 
	senderId, 
	chatId, 
	onUserInteraction 
}) => {
	const [text, setText] = useState('');

	const send = useUnit(sendMessage);
	const editMessage = useUnit(editMessageFx);
	const editing = useUnit($editingMessage);
	const cancel = useUnit(cancelEditing);

	const handleTextChange = useCallback((value: string) => {
		setText(value);
	}, []);

	const handleCancel = useCallback(() => {
		cancel();
	}, [cancel]);

	const handleSubmit = useCallback((e?: React.FormEvent) => {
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
	}, [text, editing, editMessage, cancel, send, chatId, senderId, onUserInteraction]);

	useEffect(() => {
		if (editing) {
			setText(editing.text);
		}
	}, [editing]);

	const placeholder = editing ? 'Редактирование сообщения...' : 'Напишите сообщение...';
	const isDisabled = !text.trim();

	return (
		<form onSubmit={handleSubmit} className="flex items-center gap-2 py-2 pb-2">
			<MessageInput
				value={text}
				onChange={handleTextChange}
				placeholder={placeholder}
			/>
			<ActionButtons
				isEditing={!!editing}
				onCancel={handleCancel}
				onSubmit={handleSubmit}
				disabled={isDisabled}
			/>
		</form>
	);
});

SendMessageForm.displayName = 'SendMessageForm';
