import type { MessageReplyQuoteVM } from '@/entities/message/ui/messageBubble';
import type { Message } from '@/entities/message/types/message.types';
import { replyPreviewLine } from './replyPreview';

type BuildReplyQuoteParams = {
	replyMessageId?: string | null;
	replyTargetMessage: Message | null;
	quotedSenderLabel: string;
	labels: {
		serviceMessagePreview: string;
		emptyMessagePreview: string;
	};
};

export function buildReplyQuote({
	replyMessageId,
	replyTargetMessage,
	quotedSenderLabel,
	labels,
}: BuildReplyQuoteParams): MessageReplyQuoteVM | null {
	if (!replyMessageId) return null;

	if (!replyTargetMessage) {
		return {
			messageId: replyMessageId,
			senderLabel: '…',
			textPreview: '',
			unavailable: true,
		};
	}

	if (replyTargetMessage.serviceMessage) {
		return {
			messageId: replyMessageId,
			senderLabel: labels.serviceMessagePreview,
			textPreview: '',
			unavailable: false,
		};
	}

	const previewRaw = replyPreviewLine(replyTargetMessage);

	return {
		messageId: replyMessageId,
		senderLabel: quotedSenderLabel,
		textPreview: previewRaw || labels.emptyMessagePreview,
		unavailable: false,
	};
}
