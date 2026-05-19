import type { MessageForwardedMetaVM } from '@/entities/message/ui/messageBubble';
import type { Message } from '@/entities/message/types/message.types';

type BuildForwardedMetaParams = {
	forwardedFrom: Message['forwardedFrom'];
	forwardPersonLabel: string;
};

export function buildForwardedMeta({
	forwardedFrom,
	forwardPersonLabel,
}: BuildForwardedMetaParams): MessageForwardedMetaVM | null {
	const forwardPid = forwardedFrom?.originalSenderId?.trim() || null;
	if (!forwardPid || !forwardedFrom) return null;

	return {
		originalSenderId: forwardedFrom.originalSenderId,
		senderLabel: forwardPersonLabel.trim() || forwardPid.slice(0, 8),
	};
}
