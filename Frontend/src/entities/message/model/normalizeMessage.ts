import type { Message, MessageAttachment } from '../types/message.types';

type AnyRecord = Record<string, unknown>;

/** Бэк может отдавать MessageType строкой в разном регистре, числом или нестандартным значением. */
function normalizeMessageType(raw: unknown): Message['messageType'] {
	if (typeof raw === 'number' && Number.isFinite(raw)) {
		// Частые схемы: 0 Send, 1 Receive, 2 Updated (если иначе — безопасный дефолт Send).
		if (raw === 2) return 'Updated';
		if (raw === 1) return 'Receive';
		return 'Send';
	}
	const s = String(raw ?? '').trim().toLowerCase();
	if (s === 'updated' || s === 'update' || s === 'edit' || s === 'edited') return 'Updated';
	if (s === 'receive' || s === 'received' || s === 'incoming') return 'Receive';
	if (s === 'send' || s === 'sent' || s === 'outgoing') return 'Send';
	return 'Send';
}

function normalizeForwardedFrom(raw: unknown): Message['forwardedFrom'] {
	if (raw == null || typeof raw !== 'object') return null;
	const o = raw as AnyRecord;
	const originalChatId =
		o.originalChatId ??
		o.OriginalChatId ??
		o.original_chat_id ??
		o.originalChatID;
	const originalMessageId =
		o.originalMessageId ??
		o.OriginalMessageId ??
		o.original_message_id ??
		o.originalMessageID;
	const originalSenderId =
		o.originalSenderId ??
		o.OriginalSenderId ??
		o.original_sender_id ??
		o.originalSenderID;
	if (
		originalChatId == null ||
		originalMessageId == null ||
		originalSenderId == null ||
		String(originalChatId).trim() === '' ||
		String(originalMessageId).trim() === '' ||
		String(originalSenderId).trim() === ''
	) {
		return null;
	}
	return {
		originalChatId: String(originalChatId),
		originalMessageId: String(originalMessageId),
		originalSenderId: String(originalSenderId),
	};
}

function normalizeReplyMessageId(raw: unknown): string | null | undefined {
	if (raw === undefined) return undefined;
	if (raw === null || raw === '') return null;
	const s = String(raw).trim();
	return s === '' ? null : s;
}

/** E2E: бэк может отдавать `Keys` / `Signature` (PascalCase); расшифровка смотрит на camelCase. */
function normalizeKeysRecord(raw: unknown): Record<string, string> | undefined {
	if (raw == null || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
	const out: Record<string, string> = {};
	for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
		if (typeof v === 'string' && v.length > 0) {
			out[k] = v;
			continue;
		}
		if (v != null && typeof v !== 'object') {
			const s = String(v).trim();
			if (s.length > 0) out[k] = s;
		}
	}
	return Object.keys(out).length > 0 ? out : undefined;
}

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

export function normalizeAttachmentsFromPayload(msg: AnyRecord): MessageAttachment[] | undefined {
	const rawAtt = msg.attachments ?? msg.Attachments;
	if (!Array.isArray(rawAtt) || rawAtt.length === 0) return undefined;
	return rawAtt.map((a) => normalizeAttachment(a as AnyRecord));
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

	const forwardedRaw =
		(msg.forwardedFrom as unknown) ??
		(msg.ForwardedFrom as unknown) ??
		(msg.forwardInfo as unknown) ??
		(msg.ForwardInfo as unknown);
	const forwardedFrom = normalizeForwardedFrom(forwardedRaw);

	const replyRaw =
		msg.replyMessageId ??
		msg.ReplyMessageId;
	const replyMessageId = normalizeReplyMessageId(replyRaw);

	const keysNorm = normalizeKeysRecord(msg.keys ?? msg.Keys);
	const sigRaw = msg.signature ?? msg.Signature;
	const signatureNorm = typeof sigRaw === 'string' && sigRaw.length > 0 ? sigRaw : undefined;

	const base: Message = {
		...(raw as Message),
		senderId: senderId ?? (raw as Message).senderId,
		messageType: normalizeMessageType(
			(raw as AnyRecord).messageType ?? (raw as AnyRecord).MessageType ?? (raw as Message).messageType,
		),
	};
	if (keysNorm !== undefined) base.keys = keysNorm;
	else delete base.keys;
	if (signatureNorm !== undefined) base.signature = signatureNorm;
	else delete base.signature;
	delete (base as unknown as AnyRecord).Keys;
	delete (base as unknown as AnyRecord).Signature;

	if (serviceMessage !== undefined && serviceMessage !== null) {
		base.serviceMessage = serviceMessage;
	}
	if (attachments !== undefined) {
		base.attachments = attachments;
	}
	if (forwardedRaw !== undefined) {
		base.forwardedFrom = forwardedFrom;
	}
	if (replyRaw !== undefined) {
		base.replyMessageId = replyMessageId ?? null;
	}
	return base;
}

