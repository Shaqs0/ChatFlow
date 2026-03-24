import { createEvent, createStore, createEffect, sample } from 'effector';
import { addMessage, updateMessage, replaceMessageId, $messages } from '../../entities/message/model/store';
import { chatsRefreshed } from '../../entities/chat/model/store';
import { router } from '../../app/providers/router.instance';
import { $editingMessage, startEditing } from '../../features/edit-message/model/editing';

export const connectWs = createEvent();
export const disconnectWs = createEvent();
export const setWs = createEvent<WebSocket | null>();

export const $ws = createStore<WebSocket | null>(null).on(setWs, (_, ws) => ws);

function findTempMessageByContent(messages: any[], text: string, senderId: string): string | null {
	const now = new Date();
	const timeThreshold = 5000; 
	
	for (const msg of messages) {
		if (
			msg.pending && 
			msg.text === text && 
			msg.senderId === senderId &&
			Math.abs(now.getTime() - new Date(msg.created).getTime()) < timeThreshold
		) {
			return msg.messageId;
		}
	}
	return null;
}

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
					const tempMessageId = data.Payload.tempId || 
						findTempMessageByContent(currentMessages, data.Payload.Text, data.Payload.OwnerId);
					const serverMessageId = data.Payload.MessageId;

					if (tempMessageId && tempMessageId !== serverMessageId) {
			
						updateMessage({
							messageId: tempMessageId,
							text: data.Payload.Text,
							created: data.Payload.Created,
							updated: data.Payload.Created,
							senderId: data.Payload.OwnerId,
							messageType: 'Send',
							pending: false,
							error: false,
							serverId: serverMessageId,
						});

				
						replaceMessageId({
							oldId: tempMessageId,
							newId: serverMessageId,
						});

			
						const editing = $editingMessage.getState();
						if (editing && editing.messageId === tempMessageId) {
							startEditing({
								chatId: editing.chatId,
								messageId: serverMessageId,
								text: editing.text,
							});
						}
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
