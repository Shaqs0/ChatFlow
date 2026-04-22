export type GroupChatType = 'Pri' | 'Pub';

export type GroupMemberRole = 'User' | 'Admin' | 'Owner';

export interface GroupMemberPermissions {
	iCanWriteToChat: boolean;
}

export interface GroupMember {
	personId: string;
	role: GroupMemberRole;
	joinedAt: string;
	permissions: GroupMemberPermissions;
}

export interface GroupDetails {
	chatId: string;
	title: string;
	description: string;
	personIds: GroupMember[];
	imageIds: string[];
	mainPhotoId: string;
	inviteUrl?: string;
	expiresUrl?: string;
	maxPersonUrl?: number;
	currentPersonUrl?: number;
	typeGroup?: GroupChatType;
	iCanReadIsOldMessage?: boolean;
}

export interface GroupInviteInfo {
	inviteUrl: string;
	expiresUrl: string;
	maxPersonUrl: number;
	currentPersonUrl: number;
}

export interface CreateGroupPayload {
	title: string;
	personIds: string[];
	chatType: GroupChatType;
}

export interface UpdateGroupPayload {
	title?: string;
	description?: string;
	iCanReadIsOldMessage?: boolean;
	typeGroup?: GroupChatType;
}

export interface UpsertInvitePayload {
	expiresUrl?: string;
	maxPersonUrl?: number;
}

export interface ApiEnvelope<T> {
	message: string;
	successfully: boolean;
	status: number;
	type: string;
	errors?: string;
	data: T;
}
