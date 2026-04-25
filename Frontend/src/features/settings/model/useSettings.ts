import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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

export function useProfileData() {
	const profileQuery = useQuery({
		queryKey: profileQueryKey,
		queryFn: getMyProfile,
	});

	const summaryQuery = useQuery({
		queryKey: profileSummaryQueryKey,
		queryFn: getMyProfileSummary,
	});

	const imagesQuery = useQuery({
		queryKey: imagesQueryKey,
		queryFn: getMyImages,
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
	});

	return { sessionsQuery };
}

export function useSettingsMutations() {
	const queryClient = useQueryClient();

	const invalidateProfile = async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: profileQueryKey }),
			queryClient.invalidateQueries({ queryKey: profileSummaryQueryKey }),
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
		onSuccess: invalidateProfile,
	});

	const uploadAvatarMutation = useMutation({
		mutationFn: (file: File) => uploadMyAvatar(file),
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

	return {
		updateProfileMutation,
		uploadAvatarMutation,
		setPrimaryImageMutation,
		deleteImageMutation,
		deleteOtherSessionsMutation,
		deleteSessionMutation,
	};
}
