import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import { useUnit } from 'effector-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { useChatsList } from '@/entities/chat/model/useChatsList';
import { useChatsSortedByLastActivity } from '@/features/sidebar/model/useChatsSortedByLastActivity';
import { isGroupChatListItem } from '@/entities/chat/model/chatList.types';
import { formatPersonName } from '@/shared/lib/formatPersonName';
import { usePerson } from '@/entities/person/model/usePerson';
import { Button } from '@/shared/ui/Button/Button';
import { $forwardDraft, closeForwardDraft } from '../model/forwardDraft';
import { forwardMessageFx } from '../model/forwardMessageFx';

function ChatPickRow({
	chatId,
	title,
	selected,
	onPick,
}: {
	chatId: string;
	title: ReactNode;
	selected: boolean;
	onPick: () => void;
}) {
	return (
		<button
			type="button"
			onClick={onPick}
			className={`w-full rounded-xl border px-3 py-2.5 text-left text-sm transition ${
				selected
					? 'border-sky-500 bg-sky-50 dark:border-sky-500/60 dark:bg-sky-950/40'
					: 'border-slate-200/90 bg-white hover:border-slate-300 dark:border-slate-600 dark:bg-slate-900 dark:hover:border-slate-500'
			}`}
		>
			<span className="line-clamp-2 font-medium text-slate-900 dark:text-slate-100">{title}</span>
			<span className="mt-0.5 block truncate text-xs text-slate-500 dark:text-slate-400">{chatId}</span>
		</button>
	);
}

function PrivateChatTitle({ personId }: { personId: string }) {
	const person = usePerson(personId);
	const name = formatPersonName(person, personId);
	return <>{name}</>;
}

export function ForwardChatModal() {
	const { t } = useTranslation();
	const draft = useUnit($forwardDraft);
	const { data: chats = [] } = useChatsList();
	const sortedChats = useChatsSortedByLastActivity(chats);
	const [targetId, setTargetId] = useState<string | null>(null);
	const [comment, setComment] = useState('');
	const pending = useUnit(forwardMessageFx.pending);

	const targets = useMemo(() => {
		if (!draft) return [];
		return sortedChats.filter((c) => {
			if (c.chatId === draft.fromChatId) return false;
			if (c.secret) return false;
			return true;
		});
	}, [sortedChats, draft]);

	if (!draft) return null;

	const handleSubmit = async () => {
		if (!targetId) {
			toast.error(t('forward.pickChatError'));
			return;
		}
		try {
			await forwardMessageFx({
				fromChatId: draft.fromChatId,
				messageId: draft.messageId,
				toChatId: targetId,
				comment: comment.trim() || undefined,
			});
			toast.success(t('forward.successToast'));
			setComment('');
			setTargetId(null);
		} catch {
			toast.error(t('forward.errorToast'));
		}
	};

	return (
		<div
			className="fixed inset-0 z-[100] flex items-end justify-center bg-black/40 p-3 sm:items-center"
			role="presentation"
			onClick={() => closeForwardDraft()}
		>
			<div
				role="dialog"
				aria-modal
				className="pointer-events-auto flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xl dark:border-slate-600 dark:bg-slate-900"
				onClick={(e) => e.stopPropagation()}
			>
				<div className="border-b border-slate-200/80 px-4 py-3 dark:border-slate-600">
					<h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{t('forward.title')}</h2>
					<p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{t('forward.hint')}</p>
				</div>
				<div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
					<div className="space-y-2">
						{targets.length === 0 ? (
							<p className="text-sm text-slate-500 dark:text-slate-400">{t('forward.noTargets')}</p>
						) : (
							targets.map((c) => {
								const title = isGroupChatListItem(c)
									? c.title
									: null;
								return (
									<ChatPickRow
										key={c.chatId}
										chatId={c.chatId}
										title={
											title ?? (
												<PrivateChatTitle personId={(c as { targetPersonId: string }).targetPersonId} />
											)
										}
										selected={targetId === c.chatId}
										onPick={() => setTargetId(c.chatId)}
									/>
								);
							})
						)}
					</div>
					<div>
						<label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
							{t('forward.commentLabel')}
						</label>
						<input
							value={comment}
							onChange={(e) => setComment(e.target.value)}
							className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
							placeholder={t('forward.commentPlaceholder')}
						/>
					</div>
				</div>
				<div className="flex justify-end gap-2 border-t border-slate-200/80 px-4 py-3 dark:border-slate-600">
					<Button type="button" variant="secondary" size="sm" onClick={() => closeForwardDraft()}>
						{t('common.cancel')}
					</Button>
					<Button type="button" size="sm" isLoading={pending} onClick={() => void handleSubmit()}>
						{t('forward.send')}
					</Button>
				</div>
			</div>
		</div>
	);
}
