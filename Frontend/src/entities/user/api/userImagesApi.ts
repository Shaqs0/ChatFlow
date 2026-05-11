import { api } from '@/shared/api/baseQuery';

type ApiEnvelope<T> = {
	message: string;
	successfully: boolean;
	status: number;
	type: string;
	errors?: string;
	data: T;
};

export type ImageCountPayload = { count?: number; Count?: number };

export async function fetchMyProfileImagesCount(): Promise<number> {
	const { data } = await api.get<ApiEnvelope<ImageCountPayload>>('/users/me/images/count');
	const raw = data.data as ImageCountPayload | undefined;
	const n = raw?.count ?? raw?.Count;
	return typeof n === 'number' ? n : 0;
}

export async function fetchPersonProfileImagesCount(personId: string): Promise<number> {
	const { data } = await api.get<ApiEnvelope<ImageCountPayload>>(
		`/users/${encodeURIComponent(personId)}/images/count`,
	);
	const raw = data.data as ImageCountPayload | undefined;
	const n = raw?.count ?? raw?.Count;
	return typeof n === 'number' ? n : 0;
}

export type PrimaryImagePayload = {
	imageId?: string;
	ImageId?: string;
	url?: string;
	Url?: string;
};

export async function fetchMyPrimaryProfileImage(): Promise<PrimaryImagePayload | null> {
	const { data } = await api.get<ApiEnvelope<PrimaryImagePayload>>('/users/me/images/primary');
	return data.data ?? null;
}

export async function fetchPersonPrimaryProfileImage(personId: string): Promise<PrimaryImagePayload | null> {
	const { data } = await api.get<ApiEnvelope<PrimaryImagePayload>>(
		`/users/${encodeURIComponent(personId)}/images/primary`,
	);
	return data.data ?? null;
}
