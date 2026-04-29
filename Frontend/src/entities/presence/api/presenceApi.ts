import { api } from '@/shared/api/baseQuery';

type ApiResponse<T> = {
	message: string;
	successfully: boolean;
	status: number;
	type: string;
	errors?: string;
	data: T;
};

export type PresenceState = {
	personId: string;
	status: string;
	isOnline: boolean;
	lastSeenAt: string | null;
};

function normalizePresence(raw: unknown): PresenceState {
	const r = raw as Record<string, unknown>;
	return {
		personId: String(r.personId ?? r.PersonId ?? ''),
		status: String(r.status ?? r.Status ?? ''),
		isOnline: Boolean(r.isOnline ?? r.IsOnline),
		lastSeenAt:
			typeof r.lastSeenAt === 'string'
				? r.lastSeenAt
				: typeof r.LastSeenAt === 'string'
					? r.LastSeenAt
					: null,
	};
}

export async function fetchPresence(personId: string): Promise<PresenceState> {
	const { data } = await api.get<ApiResponse<unknown>>(`/presence/${encodeURIComponent(personId)}`);
	return normalizePresence(data.data);
}

export async function fetchMyPresence(): Promise<PresenceState> {
	const { data } = await api.get<ApiResponse<unknown>>('/presence/me');
	return normalizePresence(data.data);
}
