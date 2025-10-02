import { useState } from 'react';
import { addMessage } from '../../../entities/message/model/store';
import { sendChatMessage } from '../../../shared/api/chat';
import { nanoid } from 'nanoid';
import { useUnit } from 'effector-react';
import { $session } from '../../auth/model/auth';

export function useSendMessage(chatId?: string, scrollToBottom?: () => void) {
	const [text, setText] = useState('');
	const session = useUnit($session);

	const handleSend = async (e?: React.FormEvent) => {
		e?.preventDefault();
		if (!chatId || !text.trim() || !session?.personId) return;

		const tempId = nanoid();


		addMessage({
			messageId: tempId,
			chatId,
			text,
			senderId: session.personId,
			created: new Date().toISOString(),
			pending: true,
			error: false,
		});

		try {
			await sendChatMessage(chatId, { text });
		} catch {
			// можно пометить сообщение как ошибку
		}

		setText('');
		scrollToBottom?.();
	};

	return { text, setText, handleSend };
}
