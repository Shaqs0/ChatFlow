import type { Message } from '../types/message.types';

type AnyRecord = Record<string, unknown>;

export function normalizeMessage(raw: Message | AnyRecord): Message {
	const msg = raw as AnyRecord;
	const senderId =
		(msg.senderId as string | undefined) ??
		(msg.OwnerId as string | undefined) ??
		(msg.ownerId as string | undefined);

	const serviceMessage =
		(msg.serviceMessage as Message['serviceMessage']) ??
		(msg.ServiceMessage as Message['serviceMessage']);

	const base: Message = {
		...(raw as Message),
		senderId: senderId ?? (raw as Message).senderId,
	};
	if (serviceMessage !== undefined && serviceMessage !== null) {
		base.serviceMessage = serviceMessage;
	}
	return base;
}

