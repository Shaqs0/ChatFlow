import { createEvent, createStore, createEffect, sample } from 'effector';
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

export const connectWsFx = createEffect(() =>
	new Promise<WebSocket>((resolve, reject) => {
		const ws = new WebSocket('wss://api.chatflowonline.ru/ws');

		ws.onopen = () => resolve(ws);
		ws.onerror = (err) => reject(err);

		ws.onmessage = (event) => {
			try {
				const data = JSON.parse(event.data);

				switch (data.Type) {
				case 'message': {
					const currentMessages = $messages.getState();
					const tempMessageId =
						data.Payload.tempId ||
						findTempMessageByContent(
							currentMessages,
							data.Payload.Text,
							data.Payload.OwnerId
						);
					const serverMessageId = data.Payload.MessageId;

					if (tempMessageId && tempMessageId !== serverMessageId) {
						reconcileTempMessageWithServer({
							tempMessageId,
							serverMessageId,
							senderId: data.Payload.OwnerId,
							text: data.Payload.Text,
							created: data.Payload.Created,
							updated: data.Payload.Created,
							messageType: 'Send',
							editing: $editingMessage.getState(),
						});
					} else if (!tempMessageId) {
						addMessage({
							messageId: serverMessageId,
							chatId: data.Payload.ChatId,
							text: data.Payload.Text,
							created: data.Payload.Created,
							updated: data.Payload.Created,
							senderId: data.Payload.OwnerId,
							messageType: 'Receive',
							pending: false,
							error: false,
						});
					}
					break;
				}
				case 'new-chat':
					chatsRefreshed();
					break;
				case 'migration-chat': {
					const currentChatId = getChatIdFromSearch(router.state.location.search);
					if (currentChatId === data.OldChatId) {
						router.navigate({ to: '/', search: { chatId: data.NewChatId } });
					}
					chatsRefreshed();
					break;
				}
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
