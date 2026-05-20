import { api } from '@/shared/api/baseQuery';
import { BASE_URL } from '@/shared/config/env';

export function buildGroupMainPhotoUrl(chatId: string, mainPhotoId?: string | null): string {
	const base = BASE_URL.replace(/\/+$/, '');
	const path = `${base}/groups/${encodeURIComponent(chatId)}/photos/main`;
	if (mainPhotoId == null || mainPhotoId === '') return path;
	return `${path}?v=${encodeURIComponent(mainPhotoId)}`;
}

type ApiEnvelope<T> = {
	message: string;
	successfully: boolean;
	status: number;
	type: string;
	errors?: string;
	data: T;
};

export async function fetchGroupPhotoIds(chatId: string): Promise<string[]> {
	const { data } = await api.get<ApiEnvelope<string[]>>(`/groups/${encodeURIComponent(chatId)}/photos`);
	return data.data ?? [];
}

export async function fetchGroupMainPhotoBlob(chatId: string): Promise<Blob> {
	const res = await api.get(`/groups/${encodeURIComponent(chatId)}/photos/main`, { responseType: 'blob' });
	return res.data as Blob;
}

export async function fetchGroupPhotoBlob(chatId: string, photoId: string): Promise<Blob> {
	const res = await api.get(`/groups/${encodeURIComponent(chatId)}/photos/${encodeURIComponent(photoId)}`, {
		responseType: 'blob',
	});
	return res.data as Blob;
}

export async function setGroupMainPhoto(chatId: string, photoId: string): Promise<void> {
	await api.put(`/groups/${encodeURIComponent(chatId)}/photos/${encodeURIComponent(photoId)}/main`);
}

export async function uploadGroupPhoto(chatId: string, file: File, top = 0, left = 0): Promise<void> {
	const form = new FormData();
	form.append('file', file);
	await api.post(`/groups/${encodeURIComponent(chatId)}/photos`, form, {
		params: { top, left },
	});
}

export async function deleteGroupPhoto(chatId: string, photoId: string): Promise<void> {
	await api.delete(`/groups/${encodeURIComponent(chatId)}/photos/${encodeURIComponent(photoId)}`);
}
