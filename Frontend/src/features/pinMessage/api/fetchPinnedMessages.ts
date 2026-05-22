import { api } from '@/shared/api/baseQuery';
import { fetchChatMessageById } from '@/entities/api/chatMessagesExtended';
import { decryptMessage } from '@/entities/crypto/decryptMessages';
import { $messages } from '@/entities/message/model/store';

export interface PinnedMessage {
	messageId: string;
	text: string;
}

export interface PinnedMessagesResponse {
	countPinnedMessage: number;
	messages: PinnedMessage[];
}

export function normalizePinnedPayload(raw: unknown): PinnedMessagesResponse {
	const root = raw as Record<string, unknown> | null;
	const data =
		(root?.data ?? root?.Data) as Record<string, unknown> | undefined;
	const inner = (data ?? root) as Record<string, unknown>;

	const rawList = (inner?.messages ?? inner?.Messages) as unknown;
	const list = Array.isArray(rawList) ? rawList : [];

	const messages: PinnedMessage[] = [];
	for (const item of list) {
		if (item == null || typeof item !== 'object') continue;
		const o = item as Record<string, unknown>;
		const messageId = String(o.messageId ?? o.MessageId ?? '').trim();
		const text = String(o.text ?? o.Text ?? '');
		if (messageId.length > 0) {
			messages.push({ messageId, text });
		}
	}

	const countRaw = inner?.countPinnedMessage ?? inner?.CountPinnedMessage;
	const count =
		typeof countRaw === 'number' && Number.isFinite(countRaw) ? countRaw : messages.length;

	return {
		countPinnedMessage: count,
		messages,
	};
}

export async function fetchPinnedMessages(chatId: string): Promise<PinnedMessagesResponse> {
	const { data } = await api.get(`/chats/${chatId}/pinned`);
	return normalizePinnedPayload(data);
}

function plaintextFromMessageStore(chatId: string, messageId: string, pinnedFallbackText: string): string | null {
	const m = $messages.getState().find((x) => x.chatId === chatId && x.messageId === messageId);
	if (!m || m.error || m.pending) return null;
	const t = (m.text ?? '').trim();
	if (!t) return null;
	if (t === pinnedFallbackText.trim()) return null;
	return m.text ?? null;
}

export async function enrichPinnedMessagesWithDecryption(
	chatId: string,
	base: PinnedMessagesResponse,
	myDeviceId: string,
): Promise<PinnedMessagesResponse> {
	const list = base.messages ?? [];
	if (list.length === 0) return base;

	const messages: PinnedMessage[] = [];
	for (const pin of list) {
		const messageId = pin.messageId.trim();
		if (!messageId) continue;

		const fromStore = plaintextFromMessageStore(chatId, messageId, pin.text);
		if (fromStore) {
			messages.push({ messageId, text: fromStore });
			continue;
		}

		try {
			const full = await fetchChatMessageById(chatId, messageId);
			const dec = await decryptMessage({ ...full, pending: false }, myDeviceId);
			messages.push({ messageId, text: dec.text });
		} catch {
			messages.push(pin);
		}
	}
	return {
		countPinnedMessage: base.countPinnedMessage ?? messages.length,
		messages,
	};
}
