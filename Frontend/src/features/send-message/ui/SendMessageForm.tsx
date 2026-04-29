import { useState, useEffect } from 'react';
import { useUnit } from 'effector-react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import type { DirectMessageStatus } from '@/features/privacy';
import { useDirectMessageStatusQuery } from '@/features/privacy';
import { CheckIcon, CloseIcon, EditIcon, SendIcon } from '@/shared/ui/icons/ActionIcons';
import { sendMessage } from '../model/sendMessageFx';
import { editMessage } from '../../edit-message/model/editMessageFx';
import { $editingMessage, cancelEditing } from '../../edit-message/model/editing';

type Props = {
	chatId: string;
	onUserInteraction?: () => void;
	/** Личный чат: проверка /privacy/direct-messages/.../status */
	isPrivateChat?: boolean;
	peerPersonId?: string | null;
};

function dmBlockedMessage(status: DirectMessageStatus, t: (k: string) => string): string {
	const reason = (status.reason ?? '').trim();
	if (reason === 'BlockedByUser' || status.hasBlockedMe) {
		return t('chat.dmBlocked.blockedByUser');
	}
	if (reason === 'UserBlocked' || status.isBlockedByMe) {
		return t('chat.dmBlocked.userBlocked');
	}
	if (reason === 'PrivacyDenied' || status.directMessagesAllowed === false) {
		return t('chat.dmBlocked.privacyDenied');
	}
	return t('chat.dmBlocked.generic');
}

export function SendMessageForm({
	chatId,
	onUserInteraction,
	isPrivateChat = false,
	peerPersonId = null,
}: Props) {
	const { t } = useTranslation();
	const [text, setText] = useState('');

	const send = useUnit(sendMessage);
	const edit = useUnit(editMessage);
	const editing = useUnit($editingMessage);
	const cancel = useUnit(cancelEditing);

	const dmStatusQuery = useDirectMessageStatusQuery(
		isPrivateChat && peerPersonId ? peerPersonId : null,
	);

	const handleSubmit = (e?: React.FormEvent) => {
		e?.preventDefault();
		if (!text.trim()) return;

		onUserInteraction?.();

		if (editing) {
			edit({
				chatId: editing.chatId,
				messageId: editing.messageId,
				text,
			});
			cancel();
		} else {
			send({ text, chatId });
		}

		setText('');
	};

	useEffect(() => {
		if (editing) setText(editing.text);
	}, [editing]);

	if (isPrivateChat && peerPersonId) {
		if (dmStatusQuery.isPending) {
			return (
				<div className="flex min-h-[52px] items-center justify-center py-2 text-sm text-slate-500 dark:text-slate-400">
					{t('chat.dmBlocked.checking')}
				</div>
			);
		}
		if (dmStatusQuery.isError) {
			return (
				<div className="rounded-xl border border-rose-500/30 bg-rose-950/40 px-4 py-3 text-center text-sm text-rose-100">
					{t('chat.dmBlocked.loadError')}
				</div>
			);
		}
		const st = dmStatusQuery.data;
		if (st && !st.canWrite) {
			return (
				<div className="rounded-xl border border-slate-600/50 bg-slate-800/60 px-4 py-3 text-center text-sm leading-relaxed text-slate-200 dark:bg-slate-800/80">
					{dmBlockedMessage(st, t)}
				</div>
			);
		}
	}

	return (
		<div className="relative">
			{editing && (
				<motion.div
					initial={{ opacity: 0, y: -8 }}
					animate={{ opacity: 1, y: 0 }}
					exit={{ opacity: 0, y: -8 }}
					transition={{ duration: 0.15, ease: 'easeOut' }}
					className="absolute -top-12 left-0 right-0 flex items-center justify-between rounded-lg border border-blue-200/50 bg-blue-50/95 px-4 py-2.5 shadow-[0_2px_8px_rgba(0,0,0,0.08)] backdrop-blur-sm dark:border-blue-500/30 dark:bg-slate-800/95"
				>
					<div className="flex items-center gap-2.5">
						<EditIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
						<span className="text-sm font-medium text-blue-700 dark:text-slate-200">
							{t('chat.editingMessageLabel')}
						</span>
					</div>
					<button
						type="button"
						onClick={cancel}
						className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-blue-600/70 transition-colors hover:bg-blue-100/50 hover:text-blue-700 active:bg-blue-200/50 dark:text-blue-300 dark:hover:bg-slate-700 dark:hover:text-blue-200"
					>
						<CloseIcon className="h-4 w-4" />
					</button>
				</motion.div>
			)}
			<form
				onSubmit={handleSubmit}
				className={`flex items-end gap-2 transition-all ${editing ? 'pt-2 pb-2' : 'py-2 pb-2'
					}`}
			>
				<div className="relative flex-1">
					<input
						type="text"
						value={text}
						onChange={(e) => setText(e.target.value)}
						placeholder={editing ? t('chat.editingMessagePlaceholder') : t('chat.writeMessage')}
						className={`w-full rounded-2xl border px-4 py-2.5 text-sm text-slate-900 transition-all focus:ring-2 focus:outline-none dark:text-slate-100 ${editing
							? 'border-blue-300 bg-blue-50/50 focus:border-blue-400 focus:ring-blue-300/50 dark:border-blue-500/40 dark:bg-slate-800/80 dark:focus:border-blue-400'
							: 'border-gray-300 bg-gray-50 focus:border-blue-400 focus:ring-blue-400 dark:border-slate-600 dark:bg-slate-800/60 dark:placeholder:text-slate-500 dark:focus:border-blue-500 dark:focus:ring-blue-500/30'
							}`}
					/>
				</div>
				{editing ? (
					<>
						<button
							type="button"
							onClick={cancel}
							className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-200 text-gray-600 transition-colors hover:bg-gray-300 active:bg-gray-400 dark:bg-slate-600 dark:text-slate-200 dark:hover:bg-slate-500"
						>
							<CloseIcon className="h-5 w-5" />
						</button>
						<button
							type="submit"
							disabled={!text.trim()}
							className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-500 text-white transition-colors hover:bg-blue-600 active:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-blue-600 dark:hover:bg-blue-500"
						>
							<CheckIcon className="h-5 w-5" />
						</button>
					</>
				) : (
					<button
						type="submit"
						disabled={!text.trim()}
						className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-500 text-white transition-colors hover:bg-blue-600 active:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-blue-600 dark:hover:bg-blue-500"
					>
						<SendIcon className="h-5 w-5" />
					</button>
				)}
			</form>
		</div>
	);
}
