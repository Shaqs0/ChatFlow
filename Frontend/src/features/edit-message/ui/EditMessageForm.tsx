import { useState } from 'react';
import { useUnit } from 'effector-react';
import { useTranslation } from 'react-i18next';
import { editMessage } from '../model/editMessageFx';

interface EditMessageFormProps {
  chatId: string;
  messageId: string;
  initialText: string;
  onCancel: () => void;
}

export function EditMessageForm({
	chatId,
	messageId,
	initialText,
	onCancel,
}: EditMessageFormProps) {
	const { t } = useTranslation();
	const [text, setText] = useState(initialText);
	const edit = useUnit(editMessage);

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		if (!text.trim() || text === initialText) return;

		edit({ chatId, messageId, text });
		onCancel();
	};

	return (
		<form onSubmit={handleSubmit} className="flex gap-2 py-2">
			<input
				type="text"
				value={text}
				onChange={(e) => setText(e.target.value)}
				className="flex-1 rounded-xl border px-3 py-2 focus:ring-2 focus:ring-blue-400 focus:outline-none"
			/>
			<button
				type="submit"
				className="rounded-xl bg-blue-500 px-4 py-2 text-white hover:bg-blue-600"
			>
				{t('common.save')}
			</button>
			<button
				type="button"
				onClick={onCancel}
				className="rounded-xl border px-4 py-2 text-gray-600 hover:bg-gray-100"
			>
				{t('common.cancel')}
			</button>
		</form>
	);
}
