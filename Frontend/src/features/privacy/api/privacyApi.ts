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

export type PrivacyUpdatePayload = Omit<PrivacySettings, 'blockedUsers'>;

export type DirectMessageStatus = {
	canWrite: boolean;
	isBlockedByMe: boolean;
	hasBlockedMe: boolean;
	directMessagesAllowed: boolean;
	reason?: string | null;
};

export async function fetchPrivacySettings(): Promise<PrivacySettings> {
	const { data } = await api.get<ApiResponse<PrivacySettings>>('/privacy/me');
	return data.data;
}

export async function updatePrivacySettings(payload: PrivacyUpdatePayload): Promise<PrivacySettings> {
	const { data } = await api.put<ApiResponse<PrivacySettings>>('/privacy/me', payload);
	return data.data;
}

export async function blockPerson(personId: string): Promise<void> {
	await api.post<ApiResponse<string>>(`/privacy/block/${encodeURIComponent(personId)}`);
}

export async function unblockPerson(personId: string): Promise<void> {
	await api.delete<ApiResponse<string>>(`/privacy/block/${encodeURIComponent(personId)}`);
}

export async function fetchDirectMessageStatus(personId: string): Promise<DirectMessageStatus> {
	const { data } = await api.get<ApiResponse<DirectMessageStatus>>(
		`/privacy/direct-messages/${encodeURIComponent(personId)}/status`,
	);
	return data.data;
}
