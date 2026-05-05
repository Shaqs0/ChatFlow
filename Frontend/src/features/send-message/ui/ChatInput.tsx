import { useEffect, useState } from 'react';
import { useUnit } from 'effector-react';
import { useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { sendMessage } from '../model/sendMessageFx';
import { editMessage } from '../../edit-message/model/editMessageFx';
import { $editingMessage, cancelEditing, finishEditing } from '../../edit-message/model/editing';

export function ChatInput() {
	const { t } = useTranslation();
	const [text, setText] = useState('');

	const [editing, send, edit, cancel, finish] = useUnit([
		$editingMessage,
		sendMessage,
		editMessage,
		cancelEditing,
		finishEditing,
	]);

	const search = useSearch({ from: '/' });
	const chatId = (search as { chatId?: string }).chatId;

	useEffect(() => {
		if (editing) setText(editing.text);
	}, [editing]);

	const handleSend = (e?: React.FormEvent) => {
		e?.preventDefault();
		if (!text.trim()) return;

		if (editing && chatId) {
			edit({ kind: 'plain', chatId, messageId: editing.messageId, text });
			finish();
		} else if (chatId) {
			send({ kind: 'plain', text, chatId });
		}
		setText('');
	};

	return (
		<form onSubmit={handleSend} className="relative flex items-center gap-2 border-t p-2 dark:border-slate-600/50">
			{editing && (
				<div className="absolute -top-8 right-0 left-0 flex items-center justify-between rounded-t-md bg-gray-100 px-3 py-1 text-sm text-gray-700 dark:bg-slate-800 dark:text-slate-200">
					<span>{t('chat.editingMessageLabel')}</span>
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
				placeholder={editing ? t('chat.editingMessagePlaceholder') : t('chat.writeMessage')}
				className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-slate-900 focus:ring-2 focus:ring-blue-400 focus:outline-none dark:border-slate-600 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500"
			/>

			{editing ? (
				<>
					<button
						type="submit"
						className="rounded-xl bg-blue-500 px-4 py-2 text-white hover:bg-blue-600"
					>
						{t('common.save')}
					</button>
					<button
						type="button"
						onClick={() => {
							cancel();
							setText('');
						}}
						className="rounded-xl border border-slate-200 px-4 py-2 text-gray-600 hover:bg-gray-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
					>
						{t('common.cancel')}
					</button>
				</>
			) : (
				<button
					type="submit"
					disabled={!text.trim()}
					className="rounded-xl bg-blue-500 px-4 py-2 text-white hover:bg-blue-600 disabled:opacity-50"
				>
					{t('common.send')}
				</button>
			)}
		</form>
	);
}