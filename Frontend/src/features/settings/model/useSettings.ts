import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
	deleteMyImage,
	deleteOtherSessions,
	deleteSession,
	getMyImages,
	getMyImagesCount,
	getMyPrimaryImage,
	getMyProfile,
	getSessions,
	setPrimaryImage,
	updateMyProfile,
	uploadMyAvatar,
	type ProfileUpdatePayload,
} from '../api/settingsApi';

const profileKey = ['settings', 'profile'];
const imagesKey = ['settings', 'images'];
const imageCountKey = ['settings', 'imagesCount'];
const primaryImageKey = ['settings', 'primaryImage'];
const sessionsKey = ['settings', 'sessions'];

export function useSettingsData() {
	const profileQuery = useQuery({
		queryKey: profileKey,
		queryFn: getMyProfile,
	});

	const imagesQuery = useQuery({
		queryKey: imagesKey,
		queryFn: getMyImages,
	});

	const imageCountQuery = useQuery({
		queryKey: imageCountKey,
		queryFn: getMyImagesCount,
	});

	const primaryImageQuery = useQuery({
		queryKey: primaryImageKey,
		queryFn: getMyPrimaryImage,
	});

	const sessionsQuery = useQuery({
		queryKey: sessionsKey,
		queryFn: getSessions,
	});

	return {
		profileQuery,
		imagesQuery,
		imageCountQuery,
		primaryImageQuery,
		sessionsQuery,
	};
}

export function useSettingsMutations() {
	const queryClient = useQueryClient();

	const invalidateProfile = async () => {
		await queryClient.invalidateQueries({ queryKey: profileKey });
	};

	const invalidateImages = async () => {
		await Promise.all([
			queryClient.invalidateQueries({ queryKey: imagesKey }),
			queryClient.invalidateQueries({ queryKey: imageCountKey }),
			queryClient.invalidateQueries({ queryKey: primaryImageKey }),
		]);
	};

	const invalidateSessions = async () => {
		await queryClient.invalidateQueries({ queryKey: sessionsKey });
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

