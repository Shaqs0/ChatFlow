import { createEvent, createStore, createEffect, sample } from 'effector';
import { API_CONFIG } from '@/entities/config/constants';
import { addMessage, $messages } from '../../entities/message/model/store';
import { chatsRefreshed } from '../../entities/chat/model/store';
import { router } from '../../app/providers/router.instance';
import { $editingMessage } from '../../features/edit-message/model/editing';
import { findTempMessageByContent, reconcileTempMessageWithServer } from '../../entities/message/model/tempMessageReconciliation';
import { getChatIdFromSearch } from '@/shared/lib/getChatIdFromSearch';

export const connectWs = createEvent();
export const disconnectWs = createEvent();
export const setWs = createEvent<WebSocket | null>();

export const $ws = createStore<WebSocket | null>(null).on(setWs, (_, ws) => ws);


type RawWsMessage = {
	type?: string;
	Type?: string;
	data?: unknown;
	Payload?: unknown;
};

function wsMessageType(raw: RawWsMessage): string {
	const t = raw.type ?? raw.Type;
	return typeof t === 'string' ? t : '';
}

function wsPayloadObject(raw: RawWsMessage): Record<string, unknown> {
	const p = raw.data ?? raw.Payload;
	if (p !== null && typeof p === 'object' && !Array.isArray(p)) {
		return p as Record<string, unknown>;
	}
	return {};
}

function pickStr(obj: Record<string, unknown>, keys: string[]): string | undefined {
	for (const k of keys) {
		const v = obj[k];
		if (typeof v === 'string' && v.length > 0) return v;
	}
	return undefined;
}

function pickCreatedUpdated(payload: Record<string, unknown>): { created: string; updated: string } {
	const c = payload.created ?? payload.Created;
	const u = payload.updated ?? payload.Updated ?? c;
	const created =
		typeof c === 'string'
			? c
			: c instanceof Date
				? c.toISOString()
				: new Date().toISOString();
	const updated =
		typeof u === 'string' ? u : u instanceof Date ? u.toISOString() : created;
	return { created, updated };
}

export const connectWsFx = createEffect(() =>
	new Promise<WebSocket>((resolve, reject) => {
		const ws = new WebSocket(API_CONFIG.WS_URL);

		ws.onopen = () => resolve(ws);
		ws.onerror = (err) => reject(err);

		ws.onmessage = (event) => {
			try {
				const raw = JSON.parse(event.data) as RawWsMessage;
				const msgType = wsMessageType(raw);

				switch (msgType) {
				case 'message': {
					const payload = wsPayloadObject(raw);
					const text = pickStr(payload, ['text', 'Text']) ?? '';
					const senderId =
						pickStr(payload, ['senderId', 'SenderId', 'ownerId', 'OwnerId']) ?? '';
					const serverMessageId = pickStr(payload, ['messageId', 'MessageId']);
					if (!serverMessageId) break;

					const tempMessageId =
						pickStr(payload, ['tempId', 'TempId']) ||
						findTempMessageByContent($messages.getState(), text, senderId);

					const { created, updated } = pickCreatedUpdated(payload);
					const chatId = pickStr(payload, ['chatId', 'ChatId']);
					if (!chatId) break;

					if (tempMessageId && tempMessageId !== serverMessageId) {
						reconcileTempMessageWithServer({
							tempMessageId,
							serverMessageId,
							senderId,
							text,
							created,
							updated,
							messageType: 'Send',
							editing: $editingMessage.getState(),
						});
					} else if (!tempMessageId) {
						addMessage({
							messageId: serverMessageId,
							chatId,
							text,
							created,
							updated,
							senderId,
							messageType: 'Receive',
							pending: false,
							error: false,
						});
						chatsRefreshed();
					}
					break;
				}
				case 'new-chat':
					chatsRefreshed();
					break;
				case 'delete-chat':
				case 'delete-history-chat':
					chatsRefreshed();
					break;
				case 'migration-chat': {
					const d = wsPayloadObject(raw);
					const oldChatId = pickStr(d, ['oldChatId', 'OldChatId']);
					const newChatId = pickStr(d, ['newChatId', 'NewChatId']);
					if (oldChatId && newChatId) {
						const currentChatId = getChatIdFromSearch(router.state.location.search);
						if (currentChatId === oldChatId) {
							router.navigate({ to: '/', search: { chatId: newChatId } });
						}
					}
					chatsRefreshed();
					break;
				}
				default:
					break;
				}
			} catch (e) {
				console.error('[WS] parse error', e);
			}
		};
	})
);

export const disconnectWsFx = createEffect((ws: WebSocket) =>
	new Promise<void>((resolve) => {
		ws.onclose = () => resolve();
		ws.close(1000, 'User logout');
	})
);

sample({ clock: connectWs, target: connectWsFx });
sample({ clock: connectWsFx.doneData, target: setWs });
sample({ clock: disconnectWs, source: $ws, filter: Boolean, target: disconnectWsFx });
sample({ clock: disconnectWsFx.done, target: $ws.reinit });
