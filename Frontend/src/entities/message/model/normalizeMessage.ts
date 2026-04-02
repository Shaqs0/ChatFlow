import type { Message } from '../types/message.types';

type AnyRecord = Record<string, unknown>;

export function normalizeMessage(raw: Message | AnyRecord): Message {
	const msg = raw as AnyRecord;
	const senderId =
		(msg.senderId as string | undefined) ??
		(msg.OwnerId as string | undefined) ??
		(msg.ownerId as string | undefined);

	return {
		...(raw as Message),
		senderId: senderId ?? (raw as Message).senderId,
	};
}

