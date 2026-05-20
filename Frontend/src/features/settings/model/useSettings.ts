import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { $auth } from '@/features/auth/model/auth';
import { ROUTES } from '@/shared/config/routes';
import { logoutUser } from '@/features/auth/model/logoutUser';
import { patchAccountPassword, patchAccountPhone, deleteAccount } from '@/features/account/api/accountApi';
import type { Profile } from '@/features/auth/types/profile.types';
import type { PersonSummary } from '@/entities/person/types/person.types';
import { personQueryKeys } from '@/entities/person/api/personQueryKeys';
import {
	deleteMyImage,
	deleteOtherSessions,
	deleteSession,
	getMyImages,
	getMyProfile,
	getMyProfileSummary,
	getSessions,
	setPrimaryImage,
	updateMyProfile,
	uploadMyAvatar,
	type ProfileUpdatePayload,
} from '../api/settingsApi';

export const profileQueryKey = ['me', 'profile'] as const;
export const profileSummaryQueryKey = ['me', 'profileSummary'] as const;
export const imagesQueryKey = ['me', 'images'] as const;
export const sessionsQueryKey = ['me', 'sessions'] as const;

const profileStaleMs = 60_000;

export function useProfileData() {
	const profileQuery = useQuery({
		queryKey: profileQueryKey,
		queryFn: getMyProfile,
		staleTime: profileStaleMs,
	});

	const summaryQuery = useQuery({
		queryKey: profileSummaryQueryKey,
		queryFn: getMyProfileSummary,
		staleTime: profileStaleMs,
	});

	const imagesQuery = useQuery({
		queryKey: imagesQueryKey,
		queryFn: getMyImages,
		staleTime: profileStaleMs,
	});

	return {
		profileQuery,
		summaryQuery,
		imagesQuery,
	};
}

export function useSessionsData() {
	const sessionsQuery = useQuery({
		queryKey: sessionsQueryKey,
		queryFn: getSessions,
		staleTime: profileStaleMs,
	});

	return { sessionsQuery };
}

export function useSettingsMutations() {
	const queryClient = useQueryClient();
	const navigate = useNavigate();

	const invalidateMyPersonProfileQueries = async () => {
		const me = $auth.getState()?.personId;
		if (me) {
			await queryClient.invalidateQueries({ queryKey: personQueryKeys.byPersonId(me) });
		}
	};

	const invalidateProfile = async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: profileQueryKey }),
			queryClient.invalidateQueries({ queryKey: profileSummaryQueryKey }),
			invalidateMyPersonProfileQueries(),
		]);
	};

	const invalidateImages = async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: imagesQueryKey }),
			invalidateProfile(),
		]);
	};

	const invalidateSessions = async () => {
		await queryClient.invalidateQueries({ queryKey: sessionsQueryKey });
	};

	const updateProfileMutation = useMutation({
		mutationFn: (payload: ProfileUpdatePayload) => updateMyProfile(payload),
		onSuccess: async (_, variables) => {
			const me = $auth.getState()?.personId;
			queryClient.setQueryData<Profile>(profileQueryKey, (prev) =>
				prev ? { ...prev, ...variables } : prev
			);
			queryClient.setQueryData<PersonSummary>(profileSummaryQueryKey, (prev) =>
				prev
					? { ...prev, name: variables.name, surname: variables.surname, image: prev.image }
					: { name: variables.name, surname: variables.surname, image: undefined }
			);
			if (me) {
				queryClient.setQueryData<PersonSummary>(personQueryKeys.summary(me), (prev) => {
					if (prev) {
						return { ...prev, name: variables.name, surname: variables.surname, image: prev.image };
					}
					return { name: variables.name, surname: variables.surname, image: undefined };
				});
			}
			await invalidateProfile();
		},
	});

	const uploadAvatarMutation = useMutation({
		mutationFn: (payload: { file: File; top: number; left: number }) =>
			uploadMyAvatar(payload.file, payload.top, payload.left),
		onSuccess: invalidateImages,
	});

	const setPrimaryImageMutation = useMutation({
		mutationFn: (imageId: string) => setPrimaryImage(imageId),
		onSuccess: invalidateImages,
	});

	const deleteImageMutation = useMutation({
		mutationFn: (imageId: string) => deleteMyImage(imageId),
		onSuccess: invalidateImages,
	});

	const deleteOtherSessionsMutation = useMutation({
		mutationFn: deleteOtherSessions,
		onSuccess: invalidateSessions,
	});

	const deleteSessionMutation = useMutation({
		mutationFn: (sessionId: string) => deleteSession(sessionId),
		onSuccess: invalidateSessions,
	});

	const updatePhoneMutation = useMutation({
		mutationFn: (phoneNumber: string) => patchAccountPhone(phoneNumber),
	});

	const updatePasswordMutation = useMutation({
		mutationFn: (payload: { oldPassword: string; newPassword: string }) =>
			patchAccountPassword(payload.oldPassword, payload.newPassword),
	});

	const deleteAccountMutation = useMutation({
		mutationFn: (password: string) => deleteAccount(password),
		onSuccess: async () => {
			await logoutUser();
			navigate({ to: ROUTES.login });
		},
	});

	return {
		updateProfileMutation,
		uploadAvatarMutation,
		setPrimaryImageMutation,
		deleteImageMutation,
		deleteOtherSessionsMutation,
		deleteSessionMutation,
		updatePhoneMutation,
		updatePasswordMutation,
		deleteAccountMutation,
	};
}
