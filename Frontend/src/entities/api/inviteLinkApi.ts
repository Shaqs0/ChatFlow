import { api } from '@/shared/api/baseQuery';

export type InvitePreviewInfo = {
	title: string;
	description?: string | null;
	imageId?: string | null;
	personCount: number;
};

type ApiEnvelope<T> = {
	message: string;
	successfully: boolean;
	status: number;
	type: string;
	errors?: string;
	data: T;
};

function mapInvitePreview(raw: Record<string, unknown>): InvitePreviewInfo {
	return {
		title: String(raw.title ?? raw.Title ?? ''),
		description: (raw.description ?? raw.Description ?? null) as string | null | undefined,
		imageId: (raw.imageId ?? raw.ImageId ?? null) as string | null | undefined,
		personCount: Number(raw.personCount ?? raw.PersonCount ?? 0),
	};
}

export async function fetchInvitePreview(inviteCode: string): Promise<InvitePreviewInfo> {
	const res = await api.get<ApiEnvelope<Record<string, unknown>>>(
		`/invites/${encodeURIComponent(inviteCode)}`,
	);
	const env = res.data;
	if (!env.successfully || !env.data) {
		throw new Error(env.message || 'invite preview failed');
	}
	return mapInvitePreview(env.data as Record<string, unknown>);
}

/** После успеха список чатов нужно обновить: chatId в ответе не всегда есть — навигация на главную. */
export async function joinChatByInviteCode(inviteCode: string): Promise<void> {
	await api.post(`/invites/${encodeURIComponent(inviteCode)}`);
}
