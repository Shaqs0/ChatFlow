import { queryClient } from '@/app/providers/QueryClient';
import {
	getGroupPublicKeys,
	getUserPublicKeys,
	publicKeysQueryKeys,
	type DevicePublicKey,
	type GroupMemberPublicKeys,
} from '@/entities/api/publicKeys';
import {
	encryptMessageForRecipients,
	type EncryptedMessagePayload,
	type RecipientPublicKey,
} from './messageCrypto';

/**
 * 5 минут — кэш по умолчанию для публичных ключей.
 * После добавления нового устройства/участника бэк должен прислать WS-событие,
 * по которому мы инвалидируем кэш (доделаем при появлении конкретного события).
 */
const PUBLIC_KEYS_STALE_TIME_MS = 5 * 60 * 1000;

function toRecipients(items: DevicePublicKey[]): RecipientPublicKey[] {
	return items
		.filter((k) => k.deviceId && k.publicKey)
		.map((k) => ({ deviceId: k.deviceId, publicKeySpkiBase64: k.publicKey }));
}

async function fetchUserKeysCached(personId: string): Promise<DevicePublicKey[]> {
	return queryClient.fetchQuery({
		queryKey: publicKeysQueryKeys.user(personId),
		queryFn: () => getUserPublicKeys(personId),
		staleTime: PUBLIC_KEYS_STALE_TIME_MS,
	});
}

async function fetchGroupKeysCached(chatId: string): Promise<GroupMemberPublicKeys[]> {
	return queryClient.fetchQuery({
		queryKey: publicKeysQueryKeys.group(chatId),
		queryFn: () => getGroupPublicKeys(chatId),
		staleTime: PUBLIC_KEYS_STALE_TIME_MS,
	});
}

export type EncryptForChatParams =
	| {
		kind: 'private';
		peerPersonId: string;
		myPersonId: string;
		plaintext: string;
	}
	| {
		kind: 'group';
		chatId: string;
		plaintext: string;
	};

/**
 * Собирает список публичных ключей всех получателей и шифрует текст.
 * Бросает понятное Error при сетевой/ключевой проблеме — сверху ловится тостом.
 */
export async function encryptForChat(params: EncryptForChatParams): Promise<EncryptedMessagePayload> {
	let recipients: RecipientPublicKey[];

	if (params.kind === 'private') {
		const [peerKeys, myKeys] = await Promise.all([
			fetchUserKeysCached(params.peerPersonId),
			/**
			 * Шифруем и для своих устройств тоже: иначе с других своих сессий
			 * (или после refresh) не сможем прочитать собственные сообщения.
			 */
			fetchUserKeysCached(params.myPersonId),
		]);
		recipients = [...toRecipients(peerKeys), ...toRecipients(myKeys)];
	} else {
		const groupKeys = await fetchGroupKeysCached(params.chatId);
		recipients = groupKeys.flatMap((member) => toRecipients(member.keys));
	}

	if (recipients.length === 0) {
		throw new Error('NoRecipientKeys');
	}

	return encryptMessageForRecipients(params.plaintext, recipients);
}

export const publicKeysCache = {
	invalidateUser(personId: string) {
		void queryClient.invalidateQueries({ queryKey: publicKeysQueryKeys.user(personId) });
	},
	invalidateGroup(chatId: string) {
		void queryClient.invalidateQueries({ queryKey: publicKeysQueryKeys.group(chatId) });
	},
};
