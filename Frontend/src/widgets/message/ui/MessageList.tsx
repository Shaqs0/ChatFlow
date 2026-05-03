import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import type { Message } from '@/entities/message/types/message.types';
import { formatMessengerDayDivider } from '@/shared/lib/messengerTime';
import { groupMessages } from '../model/groupMessages';
import { MessageItem } from './MessageItem';

type Props = {
	messages: Message[];
	chatId: string;
	isGroupChat?: boolean;
	containerRef: RefObject<HTMLDivElement | null>;
	endRef: RefObject<HTMLDivElement | null>;
	onScroll: () => void;
};

export function MessageList({
	messages,
	chatId,
	isGroupChat = false,
	containerRef,
	endRef,
	onScroll,
}: Props) {
	const { i18n } = useTranslation();
	const groups = groupMessages(messages);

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

							return (
								<MessageItem
									key={msg.messageId}
									{...msg}
									chatId={chatId}
									isGroupChat={isGroupChat}
									isFirstFromSender={isFirstFromSender}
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
