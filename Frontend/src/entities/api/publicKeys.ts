import axios from 'axios';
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

function mapDeviceKey(raw: unknown): DevicePublicKey | null {
	const o = raw as Record<string, unknown>;
	const deviceId = String(o.deviceId ?? o.DeviceId ?? '');
	const publicKey = String(o.publicKey ?? o.PublicKey ?? '');
	if (!deviceId || !publicKey) return null;
	return { deviceId, publicKey };
}

function mapMemberKeys(raw: unknown): GroupMemberPublicKeys | null {
	const o = raw as Record<string, unknown>;
	const personId = String(o.personId ?? o.PersonId ?? '');
	const keysRaw = o.keys ?? o.Keys;
	if (!personId || !Array.isArray(keysRaw)) return null;
	const keys = keysRaw.map(mapDeviceKey).filter(Boolean) as DevicePublicKey[];
	return { personId, keys };
}

/**
 * Активные публичные ключи пользователя — по одному на каждое его устройство.
 * `GET /v1/users/{personId}/public-keys`.
 *
 * Бэк отдаёт **404** (`KeysNotFound`), если ключей нет — для фронта это пустой список, без шума в консоли.
 */
export async function getUserPublicKeys(personId: string): Promise<DevicePublicKey[]> {
	try {
		const { data } = await api.get<ApiEnvelope<unknown[]>>(
			`/users/${encodeURIComponent(personId)}/public-keys`,
		);
		const list = Array.isArray(data?.data) ? data.data : [];
		return list.map(mapDeviceKey).filter(Boolean) as DevicePublicKey[];
	} catch (e) {
		if (axios.isAxiosError(e) && e.response?.status === 404) {
			return [];
		}
		throw e;
	}
}

/**
 * Все публичные ключи всех участников секретной группы.
 * Endpoint: `GET /v1/groups/{chatId}/public-keys`.
 */
export async function getGroupPublicKeys(chatId: string): Promise<GroupMemberPublicKeys[]> {
	try {
		const { data } = await api.get<ApiEnvelope<unknown[]>>(
			`/groups/${encodeURIComponent(chatId)}/public-keys`,
		);
		const list = Array.isArray(data?.data) ? data.data : [];
		return list.map(mapMemberKeys).filter(Boolean) as GroupMemberPublicKeys[];
	} catch (e) {
		if (axios.isAxiosError(e) && e.response?.status === 404) {
			return [];
		}
		throw e;
	}
}

export const publicKeysQueryKeys = {
	all: ['publicKeys'] as const,
	user: (personId: string) => ['publicKeys', 'user', personId] as const,
	group: (chatId: string) => ['publicKeys', 'group', chatId] as const,
};
