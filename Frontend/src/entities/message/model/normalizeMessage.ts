import type { Message, MessageAttachment } from '../types/message.types';

type AnyRecord = Record<string, unknown>;

function normalizeAttachment(raw: AnyRecord): MessageAttachment {
	return {
		attachmentId: String(raw.attachmentId ?? raw.AttachmentId ?? ''),
		originalFileName: String(raw.originalFileName ?? raw.OriginalFileName ?? ''),
		contentType: String(raw.contentType ?? raw.ContentType ?? 'application/octet-stream'),
		mediaKind: (raw.mediaKind ?? raw.MediaKind) as string | undefined,
		sizeBytes: (raw.sizeBytes ?? raw.SizeBytes) as number | undefined,
		encryptedSizeBytes: (raw.encryptedSizeBytes ?? raw.EncryptedSizeBytes) as number | undefined,
		encryption: (raw.encryption ?? raw.Encryption) as string | undefined,
		chunkSizeBytes: (raw.chunkSizeBytes ?? raw.ChunkSizeBytes) as number | undefined,
		noncePrefix: (raw.noncePrefix ?? raw.NoncePrefix) as string | undefined,
		createdAt: (raw.createdAt ?? raw.CreatedAt) as string | undefined,
		width: (raw.width ?? raw.Width) as number | undefined,
		height: (raw.height ?? raw.Height) as number | undefined,
		durationMs: (raw.durationMs ?? raw.DurationMs) as number | undefined,
	};
}

export function normalizeMessage(raw: Message | AnyRecord): Message {
	const msg = raw as AnyRecord;
	const senderId =
		(msg.senderId as string | undefined) ??
		(msg.OwnerId as string | undefined) ??
		(msg.ownerId as string | undefined);

	const serviceMessage =
		(msg.serviceMessage as Message['serviceMessage']) ??
		(msg.ServiceMessage as Message['serviceMessage']);

	const rawAtt = msg.attachments ?? msg.Attachments;
	let attachments: MessageAttachment[] | undefined;
	if (Array.isArray(rawAtt)) {
		attachments = rawAtt.map((a) => normalizeAttachment(a as AnyRecord));
	}

	const base: Message = {
		...(raw as Message),
		senderId: senderId ?? (raw as Message).senderId,
	};
	if (serviceMessage !== undefined && serviceMessage !== null) {
		base.serviceMessage = serviceMessage;
	}
	if (attachments !== undefined) {
		base.attachments = attachments;
	}
	return base;
}

