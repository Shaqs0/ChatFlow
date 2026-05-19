import type { RefObject } from 'react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useUnit } from 'effector-react';
import type { Message } from '@/entities/message/types/message.types';
import { formatMessengerDayDivider } from '@/shared/lib/messengerTime';
import { groupMessages } from '../model/groupMessages';
import { MessageItem } from './messageItem';
import { $auth } from '@/features/auth/model/auth';

type Props = {
	messages: Message[];
	chatId: string;
	isGroupChat?: boolean;
	/** Секретный E2E-чат — пересылка через меню отключена (ограничение бэка). */
	isSecretChat?: boolean;
	containerRef: RefObject<HTMLDivElement | null>;
	endRef: RefObject<HTMLDivElement | null>;
	onScroll: () => void;
	highlightedMessageId: string | null;
	onJumpToMessage?: (messageId: string) => void;
};

export function MessageList({
	messages,
	chatId,
	isGroupChat = false,
	isSecretChat = false,
	containerRef,
	endRef,
	onScroll,
	highlightedMessageId,
	onJumpToMessage,
}: Props) {
	const { i18n } = useTranslation();
	const auth = useUnit($auth);
	const messageById = useMemo(() => {
		const m = new Map<string, Message>();
		for (const msg of messages) {
			if (!msg.serviceMessage) m.set(msg.messageId, msg);
		}
		return m;
	}, [messages]);
	const groups = useMemo(() => groupMessages(messages), [messages]);

	/** Последнее своё сообщение в ленте — галочки прочитано (личка и группы). */
	const lastOwnMessageIdForReadReceipt = useMemo(() => {
		if (!auth?.personId) return null;
		let last: string | null = null;
		for (const { messages: groupMsgs } of groups) {
			for (const msg of groupMsgs) {
				if (msg.serviceMessage || msg.pending) continue;
				if (msg.senderId === auth.personId) last = msg.messageId;
			}
		}
		return last;
	}, [groups, auth?.personId]);

	return (
		<div
			ref={containerRef}
			onScroll={onScroll}
			className="h-full w-full min-h-0 min-w-0 flex-1 overflow-y-auto"
		>
			<div className="flex min-h-full flex-col justify-end gap-3 pb-1">
				{groups.map(({ dateKey, messages: groupMsgs }) => (
					<div key={dateKey} className="flex flex-col gap-3">
						<div className="relative my-3 flex items-center justify-center select-none">
							<div className="absolute h-px w-full bg-gray-300 dark:bg-slate-600" />
							<span className="relative bg-white px-3 text-xs text-gray-500 dark:bg-slate-800/95 dark:text-slate-400">
								{formatMessengerDayDivider(dateKey, i18n.language)}
							</span>
						</div>

						{groupMsgs.map((msg, idx) => {
							const prev = idx > 0 ? groupMsgs[idx - 1] : null;
							const isFirstFromSender =
								!msg.serviceMessage &&
								(!prev || Boolean(prev.serviceMessage) || prev.senderId !== msg.senderId);

							const showReadReceipt =
								msg.messageId === lastOwnMessageIdForReadReceipt &&
								!msg.pending &&
								!msg.serviceMessage;

							const rid = msg.replyMessageId?.trim();
							const replyTarget = rid ? messageById.get(rid) ?? null : null;

							return (
								<MessageItem
									key={msg.messageId}
									{...msg}
									chatId={chatId}
									isGroupChat={isGroupChat}
									isSecretChat={isSecretChat}
									isFirstFromSender={isFirstFromSender}
									showReadReceipt={showReadReceipt}
									highlightInSearch={highlightedMessageId === msg.messageId}
									replyTargetMessage={replyTarget}
									onJumpToMessage={onJumpToMessage}
								/>
							);
						})}
					</div>
				))}

				<div ref={endRef} />
			</div>
		</div>
	);
}
