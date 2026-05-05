import { useQuery } from '@tanstack/react-query';
import { useUnit } from 'effector-react';
import { useTranslation } from 'react-i18next';
import { $auth } from '@/features/auth/model/auth';
import { chatQueryKeys } from '@/entities/chat/api/chatQueryKeys';
import { fetchChatLastMessage } from '@/entities/chat/api/fetchChatLastMessage';
import { usePerson } from '@/entities/person/model/usePerson';
import { formatPersonName } from '@/shared/lib/formatPersonName';
import type { Message } from '@/entities/message/types/message.types';
import { looksLikeEncryptedPayload } from '@/entities/crypto/messageCrypto';

type ServicePayload = Message & {
	serviceMessage?: { kind?: string };
};

function previewText(msg: Message, t: (key: string, opts?: { defaultValue?: string }) => string): string {
	const m = msg as ServicePayload;
	if (m.serviceMessage?.kind) {
		return t('chat.serviceMessagePreview', { defaultValue: m.serviceMessage.kind });
	}
	/**
	 * В секретных чатах последнее сообщение приходит ciphertext'ом — показывать
	 * сырое base64 в сайдбаре нельзя. Маркер «🔒 Зашифрованное сообщение» —
	 * как в Telegram.
	 */
	if (looksLikeEncryptedPayload({ text: msg.text ?? '', keys: msg.keys, signature: msg.signature })) {
		return t('chat.secret.lastMessagePreview');
	}
	const raw = (msg.text ?? '').replace(/\s+/g, ' ').trim();
	if (!raw) return t('chat.emptyMessagePreview');
	return raw;
}

type Props = {
	chatId: string;
	/** В группе — префикс с именем отправителя (как в Telegram), кроме своих сообщений */
	isGroup?: boolean;
};

export function ChatListLastMessageLine({ chatId, isGroup = false }: Props) {
	const { t } = useTranslation();
	const auth = useUnit($auth);
	const me = auth?.personId ?? '';

	const { data: msg, isPending } = useQuery({
		queryKey: chatQueryKeys.lastMessage(chatId),
		queryFn: () => fetchChatLastMessage(chatId),
		staleTime: 60_000,
	});

	const senderId = msg?.senderId && msg.senderId !== me ? msg.senderId : null;
	const sender = usePerson(senderId);

	if (isPending) {
		return (
			<span
				className="block min-h-[1.125rem] max-w-full truncate text-xs text-transparent"
				aria-hidden
			>
				&nbsp;
			</span>
		);
	}

	if (!msg) {
		return (
			<span className="block min-h-[1.125rem] max-w-full truncate text-xs text-slate-400 dark:text-slate-500">
				{t('chat.noMessagesYet')}
			</span>
		);
	}

	let label = previewText(msg, t);
	if (isGroup && msg.senderId && msg.senderId !== me) {
		const name = formatPersonName(sender, '').trim() || '…';
		label = `${name}: ${label}`;
	}

	return (
		<span
			className="block min-h-[1.125rem] max-w-full truncate text-xs text-slate-500 dark:text-slate-400"
			title={label}
		>
			{label}
		</span>
	);
}
