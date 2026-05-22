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

/** Как в ответе `GET /sessions` (`DataSession` на бэке): один объект с `count` и `sessions`. */
export type SessionListGroup = {
	count: number;
	sessions: SessionInfo[];
};

function asRecord(value: unknown): Record<string, unknown> {
	return value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function toIsoString(value: unknown): string {
	if (value == null) return '';
	if (typeof value === 'string') return value;
	if (typeof value === 'number' && Number.isFinite(value)) return new Date(value).toISOString();
	return String(value);
}

export function normalizeSessionInfo(raw: unknown): SessionInfo {
	const r = asRecord(raw);
	return {
		ipAddress: String(r.ipAddress ?? r.IpAddress ?? ''),
		city: String(r.city ?? r.City ?? ''),
		country: String(r.country ?? r.Country ?? ''),
		device: String(r.device ?? r.Device ?? ''),
		os: String(r.os ?? r.Os ?? ''),
		browser: String(r.browser ?? r.Browser ?? ''),
		createAt: toIsoString(r.createAt ?? r.CreateAt),
		lastUsedAt: toIsoString(r.lastUsedAt ?? r.LastUsedAt),
		sessionId: String(r.sessionId ?? r.SessionId ?? ''),
		isYou: Boolean(r.isYou ?? r.IsYou),
	};
}

export type UserImage = {
	imageId: string;
	url: string;
};

export type ProfileUpdatePayload = Pick<Profile, 'name' | 'surname' | 'tag' | 'description'>;

export async function getMyProfile(): Promise<Profile> {
	const { data } = await api.get<ApiResponse<Profile>>('/profiles');
	return data.data;
}

export async function getMyProfileSummary(): Promise<PersonSummary> {
	const { data } = await api.get<ApiResponse<PersonSummary>>('/profiles/me/summary');
	return data.data;
}

export async function updateMyProfile(payload: ProfileUpdatePayload): Promise<void> {
	await api.put('/profiles', payload);
}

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
	const { data } = await api.get<ApiResponse<unknown>>('/sessions');
	if (!data.successfully) {
		const errType = String((data as { type?: string }).type ?? '');
		if (errType.includes('SessionNotFound') || data.status === 404) {
			return [];
		}
		throw new Error(data.message || 'sessions load failed');
	}
	if (data.data == null) return [];

	const body = data.data;
	const groups: unknown[] = Array.isArray(body) ? body : [body];
	const merged: SessionInfo[] = [];
	for (const g of groups) {
		const gr = asRecord(g);
		const arr = gr.sessions ?? gr.Sessions;
		if (!Array.isArray(arr)) continue;
		for (const item of arr) {
			merged.push(normalizeSessionInfo(item));
		}
	}

	const seen = new Set<string>();
	return merged.filter((s) => {
		if (!s.sessionId || seen.has(s.sessionId)) return false;
		seen.add(s.sessionId);
		return true;
	});
}

export async function deleteOtherSessions(): Promise<void> {
	await api.delete('/sessions');
}

export async function deleteSession(sessionId: string): Promise<void> {
	await api.delete(`/sessions/${sessionId}`);
}

