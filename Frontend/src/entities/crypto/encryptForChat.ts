import { queryClient } from '@/shared/api/queryClient';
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

function mergeRecipientsUnique(
	a: RecipientPublicKey[],
	b: RecipientPublicKey[],
): RecipientPublicKey[] {
	const seen = new Set<string>();
	const out: RecipientPublicKey[] = [];
	for (const r of [...a, ...b]) {
		if (!r.deviceId || seen.has(r.deviceId)) continue;
		seen.add(r.deviceId);
		out.push(r);
	}
	return out;
}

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

		myPersonId: string;
	};

export async function encryptForChat(params: EncryptForChatParams): Promise<EncryptedMessagePayload> {
	let recipients: RecipientPublicKey[];

	if (params.kind === 'private') {
		const [peerKeys, myKeys] = await Promise.all([
			fetchUserKeysCached(params.peerPersonId),
			fetchUserKeysCached(params.myPersonId),
		]);
		recipients = [...toRecipients(peerKeys), ...toRecipients(myKeys)];
	} else {
		const groupKeys = await fetchGroupKeysCached(params.chatId);
		const fromGroup = groupKeys.flatMap((member) => toRecipients(member.keys));
		const myKeys = await fetchUserKeysCached(params.myPersonId);
		recipients = mergeRecipientsUnique(fromGroup, toRecipients(myKeys));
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
