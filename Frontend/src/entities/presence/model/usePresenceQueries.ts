import { useQuery } from '@tanstack/react-query';
import { fetchMyPresence, fetchPresence } from '../api/presenceApi';
import { presenceQueryKeys } from './presenceQueryKeys';

const STALE_MS = 30_000;

export function usePresenceQuery(personId: string | null | undefined) {
	return useQuery({
		queryKey: presenceQueryKeys.byPerson(personId ?? ''),
		queryFn: () => fetchPresence(personId as string),
		enabled: Boolean(personId),
		staleTime: STALE_MS,
	});
}

export function useMyPresenceQuery(options?: { enabled?: boolean }) {
	return useQuery({
		queryKey: presenceQueryKeys.me(),
		queryFn: fetchMyPresence,
		enabled: options?.enabled ?? true,
		staleTime: STALE_MS,
	});
}
