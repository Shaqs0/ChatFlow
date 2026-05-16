import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
	blockPerson,
	fetchDirectMessageStatus,
	fetchPrivacySettings,
	unblockPerson,
	updatePrivacySettings,
	type PrivacyUpdatePayload,
} from '../api/privacyApi';
import { privacyQueryKeys } from './privacyQueryKeys';

export function usePrivacySettingsQuery(options?: { enabled?: boolean }) {
	return useQuery({
		queryKey: privacyQueryKeys.settings(),
		queryFn: fetchPrivacySettings,
		enabled: options?.enabled ?? true,
	});
}

export function useDirectMessageStatusQuery(personId: string | null | undefined) {
	return useQuery({
		queryKey: privacyQueryKeys.dmStatus(personId ?? ''),
		queryFn: () => fetchDirectMessageStatus(personId as string),
		enabled: Boolean(personId),
	});
}

export function useUpdatePrivacyMutation() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (payload: PrivacyUpdatePayload) => updatePrivacySettings(payload),
		onSuccess: () => {
			/* Политики и списки влияют на все статусы ЛС — сбрасываем кеш целиком. */
			void qc.invalidateQueries({ queryKey: privacyQueryKeys.all });
		},
	});
}

export function useBlockPersonMutation() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (personId: string) => blockPerson(personId),
		onSuccess: (_d, personId) => {
			void qc.invalidateQueries({ queryKey: privacyQueryKeys.settings() });
			void qc.invalidateQueries({ queryKey: privacyQueryKeys.dmStatus(personId) });
		},
	});
}

export function useUnblockPersonMutation() {
	const qc = useQueryClient();
	return useMutation({
		mutationFn: (personId: string) => unblockPerson(personId),
		onSuccess: (_d, personId) => {
			void qc.invalidateQueries({ queryKey: privacyQueryKeys.settings() });
			void qc.invalidateQueries({ queryKey: privacyQueryKeys.dmStatus(personId) });
		},
	});
}
