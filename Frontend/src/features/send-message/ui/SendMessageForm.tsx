import { useState, useEffect } from 'react';
import { useUnit } from 'effector-react';
import { motion } from 'framer-motion';
import { sendMessage } from '../model/sendMessageFx';
import { editMessageFx } from '../../edit-message/model/editMessageFx';
import { $editingMessage, cancelEditing } from '../../edit-message/model/editing';

type Props = {
  chatId: string;
  onUserInteraction?: () => void;
};

export function SendMessageForm({ chatId, onUserInteraction }: Props) {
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
			send({ text });
		}

		setText('');
	};

	useEffect(() => {
		if (editing) setText(editing.text);
	}, [editing]);

	return (
		<div className="relative">
			{editing && (
				<motion.div
					initial={{ opacity: 0, y: -8 }}
					animate={{ opacity: 1, y: 0 }}
					exit={{ opacity: 0, y: -8 }}
					transition={{ duration: 0.15, ease: 'easeOut' }}
					className="absolute -top-12 left-0 right-0 flex items-center justify-between rounded-lg bg-blue-50/95 backdrop-blur-sm border border-blue-200/50 px-4 py-2.5 shadow-[0_2px_8px_rgba(0,0,0,0.08)]"
				>
					<div className="flex items-center gap-2.5">
						<svg
							xmlns="http://www.w3.org/2000/svg"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2.5"
							strokeLinecap="round"
							strokeLinejoin="round"
							className="h-4 w-4 text-blue-600"
						>
							<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
							<path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
						</svg>
						<span className="text-sm font-medium text-blue-700">
							Редактирование сообщения
						</span>
					</div>
					<button
						type="button"
						onClick={cancel}
						className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-blue-600/70 transition-colors hover:bg-blue-100/50 hover:text-blue-700 active:bg-blue-200/50"
					>
						<svg
							xmlns="http://www.w3.org/2000/svg"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2.5"
							strokeLinecap="round"
							strokeLinejoin="round"
							className="h-4 w-4"
						>
							<line x1="18" y1="6" x2="6" y2="18" />
							<line x1="6" y1="6" x2="18" y2="18" />
						</svg>
					</button>
				</motion.div>
			)}
			<form 
				onSubmit={handleSubmit} 
				className={`flex items-end gap-2 transition-all ${
					editing ? 'pt-2 pb-2' : 'py-2 pb-2'
				}`}
			>
				<div className="relative flex-1">
					<input
						type="text"
						value={text}
						onChange={(e) => setText(e.target.value)}
						placeholder={editing ? 'Редактирование сообщения...' : 'Напишите сообщение...'}
						className={`w-full rounded-2xl border px-4 py-2.5 text-sm transition-all focus:ring-2 focus:outline-none ${
							editing
								? 'border-blue-300 bg-blue-50/50 focus:border-blue-400 focus:ring-blue-300/50'
								: 'border-gray-300 bg-gray-50 focus:border-blue-400 focus:ring-blue-400'
						}`}
					/>
				</div>
				{editing ? (
					<>
						<button
							type="button"
							onClick={cancel}
							className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-200 text-gray-600 transition-colors hover:bg-gray-300 active:bg-gray-400"
						>
							<svg
								xmlns="http://www.w3.org/2000/svg"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="2"
								strokeLinecap="round"
								strokeLinejoin="round"
								className="h-5 w-5"
							>
								<line x1="18" y1="6" x2="6" y2="18" />
								<line x1="6" y1="6" x2="18" y2="18" />
							</svg>
						</button>
						<button
							type="submit"
							disabled={!text.trim()}
							className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-500 text-white transition-colors hover:bg-blue-600 active:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
						>
							<svg
								xmlns="http://www.w3.org/2000/svg"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="2.5"
								strokeLinecap="round"
								strokeLinejoin="round"
								className="h-5 w-5"
							>
								<polyline points="20 6 9 17 4 12" />
							</svg>
						</button>
					</>
				) : (
					<button
						type="submit"
						disabled={!text.trim()}
						className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-500 text-white transition-colors hover:bg-blue-600 active:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
					>
						<svg
							xmlns="http://www.w3.org/2000/svg"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2"
							strokeLinecap="round"
							strokeLinejoin="round"
							className="h-5 w-5"
						>
							<line x1="22" y1="2" x2="11" y2="13" />
							<polygon points="22 2 15 22 11 13 2 9 22 2" />
						</svg>
					</button>
				)}
			</form>
		</div>
	);
}
