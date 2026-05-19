import { GroupReadMeta } from '@/features/chatRead/ui/groupReadMeta';
import { MessageBubble } from '@/entities/message/ui/messageBubble';
import { openPersonInfo } from '@/features/viewPersonInfo/model/viewPersonStore';
import type { useMessageItemViewModel } from '../model/useMessageItemViewModel';

type ViewModel = ReturnType<typeof useMessageItemViewModel>;

type Props = Pick<
	ViewModel,
	| 'text'
	| 'isMine'
	| 'isGroupChat'
	| 'pending'
	| 'error'
	| 'errorMessage'
	| 'created'
	| 'updated'
	| 'messageType'
	| 'stretchGroupBubble'
	| 'chatId'
	| 'messageId'
	| 'attachments'
	| 'showReadReceipt'
	| 'highlightInSearch'
	| 'forwardedBubbleMeta'
	| 'replyQuoteVm'
	| 'onJumpToMessage'
>;

export function MessageItemBubble({
	text,
	isMine,
	isGroupChat,
	pending,
	error,
	errorMessage,
	created,
	updated,
	messageType,
	stretchGroupBubble,
	chatId,
	messageId,
	attachments,
	showReadReceipt,
	highlightInSearch,
	forwardedBubbleMeta,
	replyQuoteVm,
	onJumpToMessage,
}: Props) {
	return (
		<MessageBubble
			text={text}
			isMine={isMine}
			isGroupChat={isGroupChat}
			pending={pending}
			error={error}
			errorMessage={errorMessage}
			created={created}
			updated={updated}
			messageType={messageType}
			appearance={isGroupChat && !isMine ? 'groupIncoming' : 'default'}
			stretchToColumn={stretchGroupBubble}
			chatId={chatId}
			messageId={messageId}
			attachments={attachments}
			readMeta={
				isMine && showReadReceipt ? (
					<GroupReadMeta chatId={chatId} messageId={messageId} pending={!!pending} />
				) : null
			}
			highlightSearchMatch={highlightInSearch}
			forwardedMeta={forwardedBubbleMeta}
			replyQuote={replyQuoteVm}
			onForwardSenderClick={(personId) => openPersonInfo(personId)}
			onReplyQuoteClick={replyQuoteVm && onJumpToMessage ? onJumpToMessage : undefined}
		/>
	);
}
