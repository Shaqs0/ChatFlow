import { api } from '@/shared/api/baseQuery';
import { prepareProfilePhotoForUpload } from '@/shared/lib/prepareProfilePhotoForUpload';
import type { Profile } from '@/features/auth/types/profile.types';
import type { PersonSummary } from '@/entities/person/types/person.types';

type ApiResponse<T> = {
	message: string;
	successfully: boolean;
	status: number;
	type: string;
	errors?: string;
	data: T;
};

export type SessionInfo = {
	ipAddress: string;
	city: string;
	country: string;
	device: string;
	os: string;
	browser: string;
	createAt: string;
	lastUsedAt: string;
	sessionId: string;
	isYou: boolean;
};

export type SessionListGroup = {
	count: number;
	sessions: SessionInfo[];
};

export type UserImage = {
	imageId: string;
	url: string;
};

export type ProfileUpdatePayload = Pick<Profile, 'name' | 'surname' | 'tag' | 'description'>;

/** GET /v1/profiles — полный профиль текущего пользователя */
export async function getMyProfile(): Promise<Profile> {
	const { data } = await api.get<ApiResponse<Profile>>('/profiles');
	return data.data;
}

/** GET /v1/profiles/me/summary — краткая карточка (имя, фамилия, аватар) */
export async function getMyProfileSummary(): Promise<PersonSummary> {
	const { data } = await api.get<ApiResponse<PersonSummary>>('/profiles/me/summary');
	return data.data;
}

export async function updateMyProfile(payload: ProfileUpdatePayload): Promise<void> {
	await api.put('/profiles', payload);
}

/** GET /v1/profiles/me/images — все фото пользователя */
export async function getMyImages(): Promise<UserImage[]> {
	const { data } = await api.get<ApiResponse<UserImage[]>>('/profiles/me/images');
	return data.data ?? [];
}

export async function uploadMyAvatar(file: File, top = 0, left = 0): Promise<void> {
	const jpegFile = await prepareProfilePhotoForUpload(file);
	const formData = new FormData();
	formData.append('file', jpegFile);

	await api.post('/users/me/avatar', formData, {
		params: { top, left },
	});
}

export async function setPrimaryImage(imageId: string): Promise<void> {
	await api.put(`/users/me/images/${imageId}/primary`);
}

export async function deleteMyImage(imageId: string): Promise<void> {
	await api.delete(`/users/me/images/${imageId}`);
}

export async function getSessions(): Promise<SessionInfo[]> {
	const { data } = await api.get<ApiResponse<SessionListGroup[]>>('/sessions');
	const sessions = data.data?.flatMap((group) => group.sessions ?? []) ?? [];
	return sessions;
}

export async function deleteOtherSessions(): Promise<void> {
	await api.delete('/sessions');
}

export async function deleteSession(sessionId: string): Promise<void> {
	await api.delete(`/sessions/${sessionId}`);
}

