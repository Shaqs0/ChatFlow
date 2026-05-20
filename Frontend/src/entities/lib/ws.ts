import { createEvent, createStore, createEffect, sample } from 'effector';
import { API_CONFIG } from '@/entities/config/constants';
import {
	addMessage,
	$messages,
	updateMessage,
	dropMessage,
	clearChatMessages,
} from '../../entities/message/model/store';
import { chatsRefreshed, refreshSidebarAfterWsMessage, refreshSidebarForChat } from '../../entities/chat/model/store';
import { router } from '../../app/providers/router.instance';
import { $editingMessage } from '../../features/editMessage/model/editing';
import {
	findLatestPendingOwnSend,
	findTempMessageByContent,
	reconcileTempMessageWithServer,
} from '../../entities/message/model/tempMessageReconciliation';
import { getChatIdFromSearch } from '@/shared/lib/getChatIdFromSearch';
import type { ServiceMessagePayload } from '@/entities/message/types/message.types';
import { queryClient } from '@/shared/api/queryClient';
import { chatReadQueryKeys } from '@/entities/chat/api/chatReadQueryKeys';
import { chatQueryKeys } from '@/entities/chat/api/chatQueryKeys';
import { $auth } from '@/features/auth/model/auth';
import { presenceQueryKeys } from '@/entities/presence';
import { publicKeysCache } from '@/entities/crypto/encryptForChat';
import { decryptIncomingMessage, looksLikeEncryptedPayload } from '@/entities/crypto/messageCrypto';
import { getCachedPrivateKey } from '@/entities/crypto/keyVault';
import { normalizeAttachmentsFromPayload } from '@/entities/message/model/normalizeMessage';
import i18n from 'i18next';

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

function wsRawData(raw: RawWsMessage): unknown {
	return raw.data ?? raw.Payload;
}

function wsPayloadObject(raw: RawWsMessage): Record<string, unknown> {
	const p = wsRawData(raw);
	if (p !== null && typeof p === 'object' && !Array.isArray(p)) {
		return p as Record<string, unknown>;
	}
	return {};
}

function wsPayloadString(raw: RawWsMessage): string | undefined {
	const p = wsRawData(raw);
	return typeof p === 'string' && p.length > 0 ? p : undefined;
}

function pickStr(obj: Record<string, unknown>, keys: string[]): string | undefined {
	for (const k of keys) {
		const v = obj[k];
		if (typeof v === 'string' && v.length > 0) return v;
	}
	return undefined;
}

function pickStringMap(
	obj: Record<string, unknown>,
	keys: string[],
): Record<string, string> | undefined {
	for (const k of keys) {
		const v = obj[k];
		if (v && typeof v === 'object' && !Array.isArray(v)) {
			const out: Record<string, string> = {};
			let hasAny = false;
			for (const [kk, vv] of Object.entries(v as Record<string, unknown>)) {
				let s = '';
				if (typeof vv === 'string') s = vv;
				else if (vv != null && typeof vv !== 'object') s = String(vv);
				if (s.length > 0) {
					out[kk] = s;
					hasAny = true;
				}
			}
			if (hasAny) return out;
		}
	}
	return undefined;
}

/**
 * Если payload похож на E2E (есть keys и signature) и в keyVault лежит
 * расшифрованный приватный ключ — расшифровываем `text`.
 * Иначе возвращаем исходный текст.
 */
async function maybeDecryptText(
	cipherText: string,
	keys: Record<string, string> | undefined,
	signature: string | undefined,
): Promise<{ text: string; encrypted: boolean; failed: boolean }> {
	if (!looksLikeEncryptedPayload({ text: cipherText, keys, signature })) {
		return { text: cipherText, encrypted: false, failed: false };
	}
	const myDeviceId = $auth.getState()?.deviceId ?? '';
	const myPrivateKey = getCachedPrivateKey();
	if (!myDeviceId || !myPrivateKey) {
		return { text: cipherText, encrypted: true, failed: true };
	}
	const plain = await decryptIncomingMessage(
		{ text: cipherText, keys, signature },
		myDeviceId,
		myPrivateKey,
	);
	if (plain === null) {
		return { text: cipherText, encrypted: true, failed: true };
	}
	return { text: plain, encrypted: true, failed: false };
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

let manualWsDisconnect = false;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let reconnectAttempt = 0;

const WS_RECONNECT_BASE_MS = 2000;
const WS_RECONNECT_MAX_MS = 60_000;

function clearWsReconnectTimer(): void {
	if (reconnectTimer !== null) {
		clearTimeout(reconnectTimer);
		reconnectTimer = null;
	}
}

function scheduleWsReconnect(): void {
	if (manualWsDisconnect) return;
	if (reconnectTimer !== null) return;
	const delay = Math.min(WS_RECONNECT_BASE_MS * 2 ** reconnectAttempt, WS_RECONNECT_MAX_MS);
	reconnectTimer = setTimeout(() => {
		reconnectTimer = null;
		reconnectAttempt += 1;
		connectWs();
	}, delay);
}

/** Состав / метаданные группы изменились — подтянуть шапку и ключи для следующего E2E-send. */
function invalidateGroupRelatedQueries(chatId: string): void {
	publicKeysCache.invalidateGroup(chatId);
	void queryClient.invalidateQueries({ queryKey: chatQueryKeys.info(chatId, true) });
	void queryClient.invalidateQueries({ queryKey: chatQueryKeys.info(chatId, false) });
}

function serviceMessageChangesGroupAvatar(svc: ServiceMessagePayload | undefined): boolean {
	if (!svc?.kind) return false;
	const k = svc.kind.trim().toLowerCase().replace(/_/g, '');
	return (
		k === 'groupphotoadded' || k === 'groupmainphotochanged' || k === 'groupphotodeleted'
	);
}

function invalidateChatsListIfGroupPhotoServiceMessage(svc: ServiceMessagePayload | undefined): void {
	if (serviceMessageChangesGroupAvatar(svc)) {
		void queryClient.invalidateQueries({ queryKey: chatQueryKeys.list() });
	}
}

export const connectWsFx = createEffect(() =>
	new Promise<WebSocket>((resolve, reject) => {
		manualWsDisconnect = false;
		clearWsReconnectTimer();

		const ws = new WebSocket(API_CONFIG.WS_URL);
		let opened = false;

		ws.onopen = () => {
			opened = true;
			reconnectAttempt = 0;
			resolve(ws);
		};

		ws.onerror = (event) => {
			console.warn('[WS] error', event);
		};

		ws.onclose = (event) => {
			console.warn('[WS] closed', event.code, event.reason || '');
			const wasActive = $ws.getState() === ws;
			if (wasActive) {
				setWs(null);
			}
			if (!opened) {
				reject(new Error('WebSocket closed before open'));
			}
			if (!manualWsDisconnect && (wasActive || !opened)) {
				scheduleWsReconnect();
			}
		};

		ws.onmessage = (event) => {
			try {
				const raw = JSON.parse(event.data) as RawWsMessage;
				const msgType = wsMessageType(raw);

				switch (msgType) {
					case 'message': {
						const payload = wsPayloadObject(raw);
						const rawText = pickStr(payload, ['text', 'Text']) ?? '';
						const wsKeys = pickStringMap(payload, ['keys', 'Keys']);
						const wsSignature = pickStr(payload, ['signature', 'Signature']);
						const senderId =
							pickStr(payload, ['senderId', 'SenderId', 'ownerId', 'OwnerId']) ?? '';
						const serverMessageId = pickStr(payload, ['messageId', 'MessageId']);
						if (!serverMessageId) break;

						const messageTypeRaw =
							(pickStr(payload, ['messageType', 'MessageType']) ?? '').toLowerCase();

						const { created, updated } = pickCreatedUpdated(payload);
						const chatId = pickStr(payload, ['chatId', 'ChatId']);
						if (!chatId) break;
						const replyMessageIdWs = pickStr(payload, ['replyMessageId', 'ReplyMessageId']);
						const replyPatch = replyMessageIdWs ? { replyMessageId: replyMessageIdWs } : {};

						/**
							 * Расшифровка делается асинхронно — поэтому всю обработку события заворачиваем
							 * в IIFE. Ошибки логируем, но WS-обработчик не валим.
							 */
						(async () => {
							const dec = await maybeDecryptText(rawText, wsKeys, wsSignature);
							/**
								 * Если расшифровка упала — для входящих чужих сообщений показываем
								 * локализованный маркер; для своих temp-сообщений сработает
								 * keepLocalText в reconcile (см. ниже), и пользователь видит свой plaintext.
								 */
							const me = $auth.getState()?.personId ?? '';
							const isMine = senderId === me;
							const text =
								dec.encrypted && dec.failed && !isMine
									? i18n.t('chat.secret.cannotDecrypt')
									: dec.text;
							const wsAttachments = normalizeAttachmentsFromPayload(payload);
							const attachmentsPatch =
								wsAttachments && wsAttachments.length > 0
									? { attachments: wsAttachments }
									: {};
							/**
							 * Свежее WS не должно «изменять» сообщение, если бэк не отметил его явно как Updated.
							 * Сравнение строк case-insensitive: бэк WS-сериализует enum в camelCase ("updated"),
							 * HTTP — PascalCase ("Updated").
							 */
							if (messageTypeRaw === 'updated') {
								updateMessage({
									messageId: serverMessageId,
									chatId,
									text,
									senderId,
									created,
									updated,
									messageType: 'Updated',
									...replyPatch,
									...attachmentsPatch,
									...(wsKeys ? { keys: wsKeys } : {}),
									...(wsSignature ? { signature: wsSignature } : {}),
								});
								refreshSidebarAfterWsMessage(chatId);
								return;
							}

							const svc =
								(payload.serviceMessage as ServiceMessagePayload | undefined) ??
								(payload.ServiceMessage as ServiceMessagePayload | undefined);

							const tempMessageId =
								pickStr(payload, ['tempId', 'TempId']) ||
								findTempMessageByContent($messages.getState(), text, senderId) ||
								(isMine && dec.encrypted && dec.failed
									? findLatestPendingOwnSend($messages.getState(), chatId, senderId)
									: null);

							if (tempMessageId && tempMessageId !== serverMessageId) {
								reconcileTempMessageWithServer({
									tempMessageId,
									serverMessageId,
									senderId,
									text,
									created,
									updated,
									messageType: 'Send',
									...(replyMessageIdWs ? { replyMessageId: replyMessageIdWs } : {}),
									...attachmentsPatch,
									editing: $editingMessage.getState(),
									keepLocalText: dec.encrypted && dec.failed,
								});
								refreshSidebarAfterWsMessage(chatId);
								invalidateChatsListIfGroupPhotoServiceMessage(svc);
							} else if (tempMessageId && tempMessageId === serverMessageId) {
								updateMessage({
									messageId: serverMessageId,
									chatId,
									...(dec.encrypted && dec.failed ? {} : { text }),
									senderId,
									created,
									updated,
									pending: false,
									error: false,
									messageType: 'Send',
									...replyPatch,
									...attachmentsPatch,
									...(wsKeys ? { keys: wsKeys } : {}),
									...(wsSignature ? { signature: wsSignature } : {}),
									...(svc ? { serviceMessage: svc } : {}),
								});
								refreshSidebarAfterWsMessage(chatId);
								invalidateChatsListIfGroupPhotoServiceMessage(svc);
							} else if (!tempMessageId) {
								/**
								 * isMine === true бывает для:
								 *  - форварда от меня (нет temp); — показываем как Send (это моё исходящее);
								 *  - сообщений, отправленных с другой моей сессии/устройства.
								 * Иначе входящее от другого пользователя — Receive.
								 */
								addMessage({
									messageId: serverMessageId,
									chatId,
									text,
									created,
									updated,
									senderId,
									messageType: isMine ? 'Send' : 'Receive',
									pending: false,
									error: false,
									...replyPatch,
									...attachmentsPatch,
									...(wsKeys ? { keys: wsKeys } : {}),
									...(wsSignature ? { signature: wsSignature } : {}),
									...(svc ? { serviceMessage: svc } : {}),
								});
								refreshSidebarAfterWsMessage(chatId);
								invalidateChatsListIfGroupPhotoServiceMessage(svc);
							}
						})().catch((err) => console.error('[WS] message decrypt error', err));
						break;
					}
					case 'message-delete': {
						const d = wsPayloadObject(raw);
						const chatId = pickStr(d, ['chatId', 'ChatId']);
						const messageId = pickStr(d, ['messageId', 'MessageId']);
						if (chatId && messageId) {
							dropMessage({ chatId, messageId });
						}
						if (chatId) {
							refreshSidebarForChat(chatId);
						}
						break;
					}
					case 'new-chat':
						chatsRefreshed();
						break;
					case 'new-group-chat':
					case 'new-person-in-group':
					case 'remove-person-in-group':
					case 'delete-group':
					case 'update-group': {
						const gid =
							wsPayloadString(raw) ?? pickStr(wsPayloadObject(raw), ['chatId', 'ChatId']);
						if (gid) invalidateGroupRelatedQueries(gid);
						chatsRefreshed();
						break;
					}
					case 'delete-chat': {
						const deletedId = wsPayloadString(raw);
						if (deletedId) {
							clearChatMessages({ chatId: deletedId });
						}
						chatsRefreshed();
						break;
					}
					case 'delete-history-chat': {
						const chatIdOnly =
							wsPayloadString(raw) ?? pickStr(wsPayloadObject(raw), ['chatId', 'ChatId']);
						if (chatIdOnly) {
							clearChatMessages({ chatId: chatIdOnly });
						}
						chatsRefreshed();
						break;
					}
					case 'add-photo-chat':
					case 'set-main-photo-chat':
					case 'delete-photo-chat':
					case 'change-role-chat':
					case 'transfer-role-chat':
						chatsRefreshed();
						break;
					case 'migration-chat': {
						const d = wsPayloadObject(raw);
						const oldChatId = pickStr(d, ['oldChatId', 'OldChatId']);
						const newChatId = pickStr(d, ['newChatId', 'NewChatId']);
						if (oldChatId && newChatId) {
							clearChatMessages({ chatId: oldChatId });
							clearChatMessages({ chatId: newChatId });
							const currentChatId = getChatIdFromSearch(router.state.location.search);
							if (currentChatId === oldChatId) {
								router.navigate({ to: '/', search: { chatId: newChatId } });
							}
						}
						chatsRefreshed();
						break;
					}
					case 'view-message': {
						const d = wsPayloadObject(raw);
						const cid = pickStr(d, ['chatId', 'ChatId']);
						const mid = pickStr(d, ['messageId', 'MessageId']);
						if (cid && mid) {
							/**
							 * Бэк шлёт view-message только для конкретного messageId. Каскадно инвалидируем
							 * readCount всех своих более ранних сообщений в этом чате — Telegram-style:
							 * если собеседник прочитал последнее, считаем прочитанными и предыдущие.
							 */
							const me = $auth.getState()?.personId;
							const all = $messages.getState();
							const target = all.find((m) => m.messageId === mid);
							const targetTs = target?.created ? new Date(target.created).getTime() : Number.POSITIVE_INFINITY;
							for (const m of all) {
								if (m.chatId !== cid) continue;
								if (m.serviceMessage || m.pending) continue;
								if (me && m.senderId !== me) continue;
								const t = m.created ? new Date(m.created).getTime() : 0;
								if (t > targetTs) continue;
								void queryClient.invalidateQueries({ queryKey: chatReadQueryKeys.readCount(cid, m.messageId) });
								void queryClient.invalidateQueries({ queryKey: chatReadQueryKeys.readList(cid, m.messageId) });
							}
							/** На случай если конкретного messageId ещё нет в сторе — инвалидируем точечно. */
							void queryClient.invalidateQueries({ queryKey: chatReadQueryKeys.readCount(cid, mid) });
							void queryClient.invalidateQueries({ queryKey: chatReadQueryKeys.readList(cid, mid) });
						}
						if (cid) {
							void queryClient.invalidateQueries({ queryKey: chatReadQueryKeys.unread(cid) });
						}
						break;
					}
					case 'message-pinned':
					case 'message-unpinned': {
						const d = wsPayloadObject(raw);
						const cid = pickStr(d, ['chatId', 'ChatId']);
						if (cid) {
							void queryClient.invalidateQueries({ queryKey: chatQueryKeys.pinned(cid) });
						}
						break;
					}
					case 'user-typing':
						break;
					case 'user-status-updated': {
						const d = wsPayloadObject(raw);
						const pid = pickStr(d, ['personId', 'PersonId']);
						if (pid) {
							void queryClient.invalidateQueries({ queryKey: presenceQueryKeys.byPerson(pid) });
							const me = $auth.getState()?.personId;
							if (me && me === pid) {
								void queryClient.invalidateQueries({ queryKey: presenceQueryKeys.me() });
							}
						}
						break;
					}
					default:
						if (msgType) {
							console.warn('[WS] unknown event type (ignored):', msgType);
						}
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
		manualWsDisconnect = true;
		clearWsReconnectTimer();
		reconnectAttempt = 0;
		ws.onclose = () => resolve();
		ws.close(1000, 'User logout');
	})
);

sample({ clock: connectWs, target: connectWsFx });
sample({ clock: connectWsFx.doneData, target: setWs });
sample({ clock: disconnectWs, source: $ws, filter: Boolean, target: disconnectWsFx });
sample({ clock: disconnectWsFx.done, target: $ws.reinit });
