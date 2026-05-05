import { api } from '@/shared/api/baseQuery';

/**
 * Совпадает с `Models/Response/PublicKeyResponse.cs` на бэке.
 */
export type DevicePublicKey = {
	deviceId: string;
	publicKey: string;
};

/**
 * Совпадает с `Models/Response/GroupPublicKeyResponse.cs`.
 */
export type GroupMemberPublicKeys = {
	personId: string;
	keys: DevicePublicKey[];
};

type ApiEnvelope<T> = {
	message: string;
	successfully: boolean;
	status: number;
	type: string;
	errors?: string;
	data: T;
};

/**
 * Активные публичные ключи пользователя — по одному на каждое его устройство.
 * Endpoint: `GET /v1/users/{personId}/public-keys`.
 */
export async function getUserPublicKeys(personId: string): Promise<DevicePublicKey[]> {
	const { data } = await api.get<ApiEnvelope<DevicePublicKey[]>>(
		`/users/${personId}/public-keys`,
	);
	return Array.isArray(data?.data) ? data.data : [];
}

/**
 * Все публичные ключи всех участников секретной группы.
 * Endpoint: `GET /v1/groups/{chatId}/public-keys`.
 */
export async function getGroupPublicKeys(chatId: string): Promise<GroupMemberPublicKeys[]> {
	const { data } = await api.get<ApiEnvelope<GroupMemberPublicKeys[]>>(
		`/groups/${chatId}/public-keys`,
	);
	return Array.isArray(data?.data) ? data.data : [];
}

export const publicKeysQueryKeys = {
	all: ['publicKeys'] as const,
	user: (personId: string) => ['publicKeys', 'user', personId] as const,
	group: (chatId: string) => ['publicKeys', 'group', chatId] as const,
};
