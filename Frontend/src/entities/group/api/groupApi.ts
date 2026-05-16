import { api } from '@/shared/api/baseQuery';
import type {
	ApiEnvelope,
	CreateGroupPayload,
	GroupDetails,
	GroupInviteInfo,
	UpdateGroupPayload,
	UpsertInvitePayload,
	GroupMemberRole,
} from '../model/types';

/**
 * GET /groups/{id} отдаёт `ChatData`: есть `type` (`Group` | `SecretGroup`), часто без `typeGroup`.
 * Приватная (секретная) группа на бэке — `ChatType.SecretGroup` ⇔ `GroupTypeChat.Pri`.
 */
function normalizeGroupDetails(raw: unknown): GroupDetails {
	if (raw == null || typeof raw !== 'object') {
		return raw as GroupDetails;
	}
	const o = raw as Record<string, unknown>;
	const base: GroupDetails = { ...(raw as GroupDetails) };
	const tg = o.typeGroup ?? o.TypeGroup;
	if (tg !== undefined && base.typeGroup === undefined) {
		if (tg === 'Pri' || tg === 0) base.typeGroup = 'Pri';
		else if (tg === 'Pub' || tg === 1) base.typeGroup = 'Pub';
	}
	const chatType = o.type ?? o.Type;
	if (base.typeGroup === undefined && chatType !== undefined) {
		if (chatType === 'SecretGroup' || chatType === 5) base.typeGroup = 'Pri';
		else if (chatType === 'Group' || chatType === 4) base.typeGroup = 'Pub';
	}
	return base;
}

export async function createGroup(payload: CreateGroupPayload) {
	const { data } = await api.post<ApiEnvelope<{ chatId: string }>>('/groups', payload);
	return data;
}

export async function getGroup(chatId: string) {
	const { data } = await api.get<ApiEnvelope<GroupDetails>>(`/groups/${chatId}`);
	return normalizeGroupDetails(data.data);
}

export async function updateGroup(chatId: string, payload: UpdateGroupPayload) {
	const { data } = await api.put<ApiEnvelope<string>>(`/groups/${chatId}`, payload);
	return data;
}

export async function deleteGroup(chatId: string) {
	const { data } = await api.delete<ApiEnvelope<string>>(`/groups/${chatId}`);
	return data;
}

export async function addGroupMember(chatId: string, personId: string) {
	const { data } = await api.post<ApiEnvelope<string>>(`/groups/${chatId}/members/${personId}`);
	return data;
}

export async function removeGroupMember(chatId: string, personId: string) {
	const { data } = await api.delete<ApiEnvelope<string>>(`/groups/${chatId}/members/${personId}`);
	return data;
}

export async function joinPublicGroup(chatId: string) {
	const { data } = await api.post<ApiEnvelope<string>>(`/groups/${chatId}/members/me`);
	return data;
}

export async function leaveGroup(chatId: string) {
	const { data } = await api.delete<ApiEnvelope<string>>(`/groups/${chatId}/members/me`);
	return data;
}

export async function setGroupMemberRole(chatId: string, personId: string, role: GroupMemberRole) {
	const { data } = await api.put<ApiEnvelope<string>>(
		`/groups/${chatId}/members/${personId}/role`,
		role,
		{ headers: { 'Content-Type': 'application/json' } }
	);
	return data;
}

export async function getGroupInvites(chatId: string) {
	const { data } = await api.get<ApiEnvelope<GroupInviteInfo>>(`/groups/${chatId}/invites`);
	return data.data;
}

export async function upsertGroupInvite(chatId: string, payload: UpsertInvitePayload) {
	const { data } = await api.post<ApiEnvelope<GroupInviteInfo>>(`/groups/${chatId}/invites`, payload);
	return data.data;
}
