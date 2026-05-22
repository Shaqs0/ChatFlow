import axios from 'axios';
import { api } from '@/shared/api/baseQuery';

type ApiResponse<T> = {
	message: string;
	successfully: boolean;
	status: number;
	type: string;
	errors?: string;
	data: T;
};

export const PRIVACY_POLICIES = ['Everyone', 'AllowList', 'DenyList', 'Nobody'] as const;
export type PrivacyPolicy = (typeof PRIVACY_POLICIES)[number];

export type PrivacySettings = {
	directMessagesPolicy: PrivacyPolicy;
	groupInvitesPolicy: PrivacyPolicy;
	profilePhotosPolicy: PrivacyPolicy;
	directMessagesAllowList: string[];
	directMessagesDenyList: string[];
	groupInvitesAllowList: string[];
	groupInvitesDenyList: string[];
	profilePhotosAllowList: string[];
	profilePhotosDenyList: string[];
	blockedUsers: string[];
};

export function privacyPairForPolicy(
	policy: PrivacyPolicy,
	allowRaw: string[],
	denyRaw: string[],
): { allow: string[]; deny: string[] } {
	const uniq = (xs: string[]) => [...new Set(xs.map((x) => String(x).trim()).filter(Boolean))];
	if (policy === 'AllowList') return { allow: uniq(allowRaw), deny: [] };
	if (policy === 'Everyone' || policy === 'DenyList') return { allow: [], deny: uniq(denyRaw) };
	return { allow: [], deny: [] };
}

export type PrivacyUpdatePayload = Omit<PrivacySettings, 'blockedUsers'>;

export type DirectMessageStatus = {
	canWrite: boolean;
	isBlockedByMe: boolean;
	hasBlockedMe: boolean;
	directMessagesAllowed: boolean;
	reason?: string | null;
};

/** Совпадает с `PrivacyPolicy` на бэке (Everyone=0 … Nobody=3). */
const POLICY_BY_NUM: Record<number, PrivacyPolicy> = {
	0: 'Everyone',
	1: 'AllowList',
	2: 'DenyList',
	3: 'Nobody',
};

function pick(raw: Record<string, unknown>, camel: string, pascal: string): unknown {
	return raw[camel] ?? raw[pascal];
}

function asStringList(value: unknown): string[] {
	if (!Array.isArray(value)) return [];
	return value.map((x) => String(x).trim()).filter(Boolean);
}

function normalizePolicy(value: unknown): PrivacyPolicy {
	if (typeof value === 'number' && value in POLICY_BY_NUM) {
		return POLICY_BY_NUM[value]!;
	}
	const s = String(value ?? '').trim();
	if ((PRIVACY_POLICIES as readonly string[]).includes(s)) return s as PrivacyPolicy;
	return 'Everyone';
}

/** Приводит ответ к camelCase и массивам — совместимо с `PrivacySettingsResponse` бэка. */
export function normalizePrivacySettings(raw: Record<string, unknown>): PrivacySettings {
	return {
		directMessagesPolicy: normalizePolicy(pick(raw, 'directMessagesPolicy', 'DirectMessagesPolicy')),
		groupInvitesPolicy: normalizePolicy(pick(raw, 'groupInvitesPolicy', 'GroupInvitesPolicy')),
		profilePhotosPolicy: normalizePolicy(pick(raw, 'profilePhotosPolicy', 'ProfilePhotosPolicy')),
		directMessagesAllowList: asStringList(pick(raw, 'directMessagesAllowList', 'DirectMessagesAllowList')),
		directMessagesDenyList: asStringList(pick(raw, 'directMessagesDenyList', 'DirectMessagesDenyList')),
		groupInvitesAllowList: asStringList(pick(raw, 'groupInvitesAllowList', 'GroupInvitesAllowList')),
		groupInvitesDenyList: asStringList(pick(raw, 'groupInvitesDenyList', 'GroupInvitesDenyList')),
		profilePhotosAllowList: asStringList(pick(raw, 'profilePhotosAllowList', 'ProfilePhotosAllowList')),
		profilePhotosDenyList: asStringList(pick(raw, 'profilePhotosDenyList', 'ProfilePhotosDenyList')),
		blockedUsers: asStringList(pick(raw, 'blockedUsers', 'BlockedUsers')),
	};
}

export async function fetchPrivacySettings(): Promise<PrivacySettings> {
	const { data } = await api.get<ApiResponse<Record<string, unknown>>>('/privacy/me');
	if (!data.successfully || data.data == null || typeof data.data !== 'object') {
		throw new Error(data.message || 'privacy settings load failed');
	}
	return normalizePrivacySettings(data.data);
}

export async function updatePrivacySettings(payload: PrivacyUpdatePayload): Promise<PrivacySettings> {
	const { data } = await api.put<ApiResponse<Record<string, unknown>>>('/privacy/me', payload);
	if (!data.successfully || data.data == null || typeof data.data !== 'object') {
		throw new Error(data.message || 'privacy settings update failed');
	}
	return normalizePrivacySettings(data.data);
}

export async function blockPerson(personId: string): Promise<void> {
	const { data } = await api.post<ApiResponse<string>>(`/privacy/block/${encodeURIComponent(personId)}`);
	if (!data.successfully) {
		throw new Error(data.message || 'block failed');
	}
}

export async function unblockPerson(personId: string): Promise<void> {
	const { data } = await api.delete<ApiResponse<string>>(`/privacy/block/${encodeURIComponent(personId)}`);
	if (!data.successfully) {
		throw new Error(data.message || 'unblock failed');
	}
}

/** Если ручка статуса ЛС на бэке отсутствует (404), не блокируем ввод — сервер всё равно проверит при отправке. */
const DM_STATUS_WHEN_ENDPOINT_MISSING: DirectMessageStatus = {
	canWrite: true,
	isBlockedByMe: false,
	hasBlockedMe: false,
	directMessagesAllowed: true,
	reason: null,
};

function normalizeDirectMessageStatus(raw: unknown): DirectMessageStatus {
	const r = raw as Record<string, unknown>;
	return {
		canWrite: Boolean(r.canWrite ?? r.CanWrite),
		isBlockedByMe: Boolean(r.isBlockedByMe ?? r.IsBlockedByMe),
		hasBlockedMe: Boolean(r.hasBlockedMe ?? r.HasBlockedMe),
		directMessagesAllowed: Boolean(r.directMessagesAllowed ?? r.DirectMessagesAllowed),
		reason: (r.reason ?? r.Reason) as string | null | undefined,
	};
}

export async function fetchDirectMessageStatus(personId: string): Promise<DirectMessageStatus> {
	try {
		const { data } = await api.get<ApiResponse<Record<string, unknown>>>(
			`/privacy/direct-messages/${encodeURIComponent(personId)}/status`,
		);
		if (!data.successfully || data.data == null || typeof data.data !== 'object') {
			throw new Error(data.message || 'dm status failed');
		}
		return normalizeDirectMessageStatus(data.data);
	} catch (e) {
		if (axios.isAxiosError(e) && e.response?.status === 404) {
			return DM_STATUS_WHEN_ENDPOINT_MISSING;
		}
		throw e;
	}
}
