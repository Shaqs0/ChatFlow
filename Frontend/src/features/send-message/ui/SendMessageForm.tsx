import { useState, useEffect, useRef } from 'react';
import { useUnit } from 'effector-react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import type { DirectMessageStatus } from '@/features/privacy';
import { useDirectMessageStatusQuery } from '@/features/privacy';
import { AttachIcon, CheckIcon, CloseIcon, EditIcon, SendIcon } from '@/shared/ui/icons/ActionIcons';
import { sendMessage } from '../model/sendMessageFx';
import { sendMediaMessage } from '../model/sendMediaMessageFx';
import { $replyDraft, clearReplyDraft } from '../model/replyDraft';
import { editMessage } from '../../edit-message/model/editMessageFx';
import { $editingMessage, cancelEditing } from '../../edit-message/model/editing';
import {
	CHAT_MEDIA_MAX_FILES,
	validateMediaFiles,
} from '../config/mediaLimits';
import { usePerson } from '@/entities/person/model/usePerson';
import { formatPersonName } from '@/shared/lib/formatPersonName';

type Props = {
	chatId: string;
	onUserInteraction?: () => void;
	isPrivateChat?: boolean;
	peerPersonId?: string | null;
	/** Секретный E2E-чат — текст шифруется перед отправкой/редактированием. */
	isSecret?: boolean;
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
	isSecret = false,
}: Props) {
	const { t } = useTranslation();
	const [text, setText] = useState('');
	const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
	const fileInputRef = useRef<HTMLInputElement>(null);

	const send = useUnit(sendMessage);
	const sendMedia = useUnit(sendMediaMessage);
	const replyDraft = useUnit($replyDraft);
	const edit = useUnit(editMessage);
	const editing = useUnit($editingMessage);
	const cancel = useUnit(cancelEditing);

	const dmStatusQuery = useDirectMessageStatusQuery(
		isPrivateChat && peerPersonId ? peerPersonId : null,
	);

	const clearFiles = () => setAttachedFiles([]);

	const onFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
		const list = e.target.files;
		if (!list?.length) return;
		const incoming = Array.from(list);
		const merged = [...attachedFiles, ...incoming].slice(0, CHAT_MEDIA_MAX_FILES);
		const err = validateMediaFiles(merged);
		if (err) {
			toast.error(t(`chat.mediaError.${err}`));
			e.target.value = '';
			return;
		}
		setAttachedFiles(merged);
		e.target.value = '';
	};

	const removeFileAt = (idx: number) => {
		setAttachedFiles((prev) => prev.filter((_, i) => i !== idx));
	};

	const handleSubmit = (e?: React.FormEvent) => {
		e?.preventDefault();

		if (editing) {
			if (!text.trim()) return;
			onUserInteraction?.();
			if (isSecret) {
				if (isPrivateChat && peerPersonId) {
					edit({
						kind: 'secret-private',
						chatId: editing.chatId,
						messageId: editing.messageId,
						text,
						peerPersonId,
					});
				} else if (!isPrivateChat) {
					edit({
						kind: 'secret-group',
						chatId: editing.chatId,
						messageId: editing.messageId,
						text,
					});
				} else {
					toast.error(t('chat.secret.sendFailedToast'));
					return;
				}
			} else {
				edit({
					kind: 'plain',
					chatId: editing.chatId,
					messageId: editing.messageId,
					text,
				});
			}
			cancel();
			setText('');
			return;
		}

		const hasFiles = attachedFiles.length > 0;
		const hasText = Boolean(text.trim());

		if (!hasFiles && !hasText) return;

		onUserInteraction?.();

		if (hasFiles) {
			clearReplyDraft();
			if (isSecret) {
				/** Слой 4 закроет шифрование медиа. Пока — блокируем отправку файлов в секрет. */
				toast.error(t('chat.secret.mediaNotSupportedToast'));
				return;
			}
			const err = validateMediaFiles(attachedFiles);
			if (err) {
				toast.error(t(`chat.mediaError.${err}`));
				return;
			}
			sendMedia({ chatId, text, files: attachedFiles });
			setText('');
			clearFiles();
			return;
		}

		const replyToMessageId =
			replyDraft && replyDraft.chatId === chatId ? replyDraft.messageId : undefined;

		if (isSecret) {
			if (isPrivateChat && peerPersonId) {
				send({ kind: 'secret-private', chatId, text, peerPersonId, replyToMessageId });
			} else if (!isPrivateChat) {
				send({ kind: 'secret-group', chatId, text, replyToMessageId });
			} else {
				toast.error(t('chat.secret.sendFailedToast'));
				return;
			}
		} else {
			send({ kind: 'plain', chatId, text, replyToMessageId });
		}
		setText('');
	};

	useEffect(() => {
		if (editing) {
			setText(editing.text);
			clearFiles();
		}
	}, [editing]);

	useEffect(() => {
		const d = $replyDraft.getState();
		if (d && d.chatId !== chatId) clearReplyDraft();
	}, [chatId]);

	const activeReply = replyDraft && replyDraft.chatId === chatId ? replyDraft : null;
	const replyToPerson = usePerson(activeReply?.senderId ?? null);
	const replySenderLabel = activeReply
		? formatPersonName(replyToPerson, activeReply.senderId).trim() || activeReply.senderId.slice(0, 8)
		: '';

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

	const canSend = editing ? Boolean(text.trim()) : Boolean(text.trim()) || attachedFiles.length > 0;

	return (
		<div className="relative">
			<input
				ref={fileInputRef}
				type="file"
				multiple
				className="hidden"
				onChange={onFilePick}
			/>

			{activeReply && !editing && (
				<div className="mb-2 flex min-w-0 items-stretch gap-0 overflow-hidden rounded-xl border border-sky-200/90 bg-sky-50/95 dark:border-sky-500/25 dark:bg-[#1e3a5f]/55">
					<div className="w-[3px] shrink-0 bg-sky-500 dark:bg-sky-400" aria-hidden />
					<div className="flex min-w-0 flex-1 items-start justify-between gap-2 py-2 pr-2 pl-2.5">
						<div className="min-w-0 flex-1">
							<div className="text-[13px] font-semibold text-sky-800 dark:text-sky-200">
								{t('chat.replyingTo')} <span className="font-semibold">{replySenderLabel}</span>
							</div>
							<div className="truncate text-[13px] text-slate-600 dark:text-slate-300/95">{activeReply.textPreview}</div>
						</div>
						<button
							type="button"
							onClick={() => clearReplyDraft()}
							className="mt-0.5 shrink-0 rounded-full p-1 text-sky-700 hover:bg-sky-100 dark:text-sky-300 dark:hover:bg-sky-900/50"
							aria-label={t('common.close')}
						>
							<CloseIcon className="h-4 w-4" />
						</button>
					</div>
				</div>
			)}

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

			{attachedFiles.length > 0 && !editing && (
				<ul className="mb-2 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
					{attachedFiles.map((f, idx) => (
						<li
							key={`${f.name}-${f.size}-${idx}`}
							className="flex max-w-[min(100%,14rem)] items-center gap-1 rounded-full bg-slate-200/90 px-2.5 py-1 text-xs text-slate-800 dark:bg-slate-700/90 dark:text-slate-100"
						>
							<span className="min-w-0 flex-1 truncate">{f.name}</span>
							<button
								type="button"
								onClick={() => removeFileAt(idx)}
								className="shrink-0 rounded-full p-0.5 hover:bg-slate-300/80 dark:hover:bg-slate-600"
								aria-label={t('common.close')}
							>
								<CloseIcon className="h-3.5 w-3.5" />
							</button>
						</li>
					))}
				</ul>
			)}

			<form
				onSubmit={handleSubmit}
				className={`flex touch-manipulation items-end gap-2 transition-all ${editing ? 'pt-2 pb-2' : 'py-2 pb-2'
				}`}
			>
				{!editing && (
					<button
						type="button"
						onClick={() => fileInputRef.current?.click()}
						className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-gray-50 text-slate-600 transition hover:bg-gray-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
						aria-label={t('chat.attachFileAria')}
					>
						<AttachIcon className="h-5 w-5" />
					</button>
				)}
				<div className="relative min-w-0 flex-1">
					<input
						type="text"
						value={text}
						onChange={(e) => setText(e.target.value)}
						placeholder={editing ? t('chat.editingMessagePlaceholder') : t('chat.writeMessage')}
						autoComplete="off"
						autoCorrect="off"
						spellCheck={false}
						enterKeyHint="send"
						inputMode="text"
						className={`touch-input-16 w-full rounded-2xl border px-4 py-2.5 text-[16px] leading-snug text-slate-900 transition-all focus:ring-2 focus:outline-none dark:text-slate-100 ${editing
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
							disabled={!canSend}
							className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-500 text-white transition-colors hover:bg-blue-600 active:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-blue-600 dark:hover:bg-blue-500"
						>
							<CheckIcon className="h-5 w-5" />
						</button>
					</>
				) : (
					<button
						type="submit"
						disabled={!canSend}
						className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-500 text-white transition-colors hover:bg-blue-600 active:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-blue-600 dark:hover:bg-blue-500"
					>
						<SendIcon className="h-5 w-5" />
					</button>
				)}
			</form>
		</div>
	);
}
