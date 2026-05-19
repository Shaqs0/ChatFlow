import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useUnit } from 'effector-react';
import { $auth } from '@/features/auth/model/auth';
import type { MessageReplyQuoteVM } from '@/entities/message/ui/messageBubble';
import { MESSAGE_BUBBLE_WIDTH_CLASSNAME } from '@/entities/message/ui/messageBubbleSizing';
import { usePerson } from '@/entities/person/model/usePerson';
import { formatPersonName } from '@/shared/lib/formatPersonName';
import { buildForwardedMeta } from '../lib/buildForwardedMeta';
import { buildReplyQuote } from '../lib/buildReplyQuote';
import type { MessageItemProps } from './messageItemTypes';
import { useMessageItemHandlers } from './useMessageItemHandlers';
import type { Message } from '@/entities/message/types/message.types';

export function useMessageItemViewModel(props: MessageItemProps) {
	const { t } = useTranslation();
	const auth = useUnit($auth);

	const {
		chatId,
		messageId,
		text,
		created,
		updated,
		pending,
		error,
		errorMessage,
		senderId,
		messageType,
		serviceMessage,
		attachments,
		forwardedFrom,
		replyMessageId,
		isGroupChat = false,
		isSecretChat = false,
		isFirstFromSender = true,
		showReadReceipt = false,
		highlightInSearch = false,
		replyTargetMessage = null,
		onJumpToMessage,
	} = props;

	const isMine = Boolean(pending || auth?.personId === senderId);

	const senderPerson = usePerson(!isMine && isGroupChat ? senderId : null);
	const forwardPid = forwardedFrom?.originalSenderId?.trim() || null;
	const forwardPerson = usePerson(forwardPid);
	const quotedPerson = usePerson(
		replyTargetMessage && !replyTargetMessage.serviceMessage ? replyTargetMessage.senderId : null,
	);

	const handlers = useMessageItemHandlers({
		chatId,
		messageId,
		text,
		senderId,
		isMine,
		isSecretChat,
		pending,
		serviceMessage,
		attachments,
	});

	const serviceMessagePayload: Message | null = serviceMessage
		? {
				messageId,
				chatId,
				text,
				senderId,
				messageType,
				serviceMessage,
				created,
				updated,
			}
		: null;

	const forwardedBubbleMeta = useMemo(
		() =>
			buildForwardedMeta({
				forwardedFrom,
				forwardPersonLabel: formatPersonName(forwardPerson, forwardPid ?? ''),
			}),
		[forwardedFrom, forwardPerson, forwardPid],
	);

	const replyQuoteVm: MessageReplyQuoteVM | null = useMemo(
		() =>
			buildReplyQuote({
				replyMessageId,
				replyTargetMessage,
				quotedSenderLabel:
					replyTargetMessage && !replyTargetMessage.serviceMessage
						? formatPersonName(quotedPerson, replyTargetMessage.senderId).trim() ||
							replyTargetMessage.senderId.slice(0, 8)
						: '',
				labels: {
					serviceMessagePreview: t('chat.serviceMessagePreview'),
					emptyMessagePreview: t('chat.emptyMessagePreview'),
				},
			}),
		[replyMessageId, replyTargetMessage, quotedPerson, t],
	);

	const stretchGroupBubble = Boolean(isGroupChat && !isMine && isFirstFromSender);
	const senderDisplayName = formatPersonName(senderPerson, senderId).trim() || '…';

	const bubbleInteractiveClass = `${handlers.bubbleInteractionClass} touch-manipulation`.trim();
	const bubbleHitboxClass =
		`flex flex-col ${MESSAGE_BUBBLE_WIDTH_CLASSNAME} ${bubbleInteractiveClass}`.trim();

	const bubbleRootProps = {
		ref: handlers.messageRef,
		'data-message-root': '1' as const,
		'data-message-id': messageId,
		role: 'presentation' as const,
		...handlers.bubbleHandlers,
	};

	return {
		chatId,
		messageId,
		text,
		created,
		updated,
		pending,
		error,
		errorMessage,
		senderId,
		messageType,
		attachments,
		isMine,
		isGroupChat,
		isFirstFromSender,
		showReadReceipt,
		highlightInSearch,
		onJumpToMessage,
		serviceMessagePayload,
		forwardedBubbleMeta,
		replyQuoteVm,
		stretchGroupBubble,
		senderDisplayName,
		handlers,
		bubbleRootProps,
		bubbleHitboxClass,
		bubbleInteractiveClass,
	};
}
