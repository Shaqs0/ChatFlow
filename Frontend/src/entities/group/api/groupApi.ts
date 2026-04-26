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

export async function createGroup(payload: CreateGroupPayload) {
	const { data } = await api.post<ApiEnvelope<{ chatId: string }>>('/groups', payload);
	return data;
}

export async function getGroup(chatId: string) {
	const { data } = await api.get<ApiEnvelope<GroupDetails>>(`/groups/${chatId}`);
	return data.data;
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
