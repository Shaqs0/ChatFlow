import { createEvent, createStore, createEffect, sample } from 'effector';
import { addMessage, updateMessage } from '../../entities/message/model/store';
import { chatsRefreshed } from '../../entities/chat/model/store';
import { router } from '../../app/providers/router.instance';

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
					addMessage({
						messageId: data.Payload.MessageId,
						chatId: data.Payload.ChatId,
						text: data.Payload.Text,
						created: data.Payload.Created,
						senderId: data.Payload.OwnerId,
						pending: false,
						error: false,
					});

					if (data.Payload.tempId) {
						updateMessage({
							messageId: data.Payload.tempId,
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
					const currentChatId = (router.state.location.search as any)?.chatId;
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
