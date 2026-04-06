import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { ROUTES } from '@/shared/config/routes';
import { logoutUser } from '@/features/auth/model/logoutUser';
import {
	AvatarUploadPreview,
	LogoutSection,
	PhotosSection,
	ProfileSection,
	SessionsSection,
	getConfirmMeta,
	type ConfirmState,
	useSettingsData,
	useSettingsMutations,
} from '@/features/settings';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog/ConfirmDialog';
import { Sidebar } from '@/widgets/sidebar/ui/Sidebar';

function formatDate(value: string) {
	const date = new Date(value);
	return date.toLocaleString('ru-RU');
}

export function SettingsPage() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const [name, setName] = useState('');
	const [surname, setSurname] = useState('');
	const [tag, setTag] = useState('');
	const [description, setDescription] = useState('');
	const [confirmState, setConfirmState] = useState<ConfirmState>(null);
	const [avatarCandidate, setAvatarCandidate] = useState<{ file: File; previewUrl: string } | null>(null);

	const { profileQuery, imagesQuery, imageCountQuery, primaryImageQuery, sessionsQuery } = useSettingsData();
	const {
		updateProfileMutation,
		uploadAvatarMutation,
		setPrimaryImageMutation,
		deleteImageMutation,
		deleteOtherSessionsMutation,
		deleteSessionMutation,
	} = useSettingsMutations();

	const profile = profileQuery.data;
	const images = imagesQuery.data ?? [];
	const sessions = sessionsQuery.data ?? [];
	const sessionsSorted = useMemo(
		() => [...sessions].sort((a, b) => Number(b.isYou) - Number(a.isYou)),
		[sessions]
	);

	const isLoading = profileQuery.isLoading || imagesQuery.isLoading || sessionsQuery.isLoading;

	const showSuccess = (message: string) => toast.success(message);
	const showError = (message: string) => toast.error(message);

	useEffect(() => {
		if (!profile) return;
		if (name || surname || tag || description) return;
		setName(profile.name ?? '');
		setSurname(profile.surname ?? '');
		setTag(profile.tag ?? '');
		setDescription(profile.description ?? '');
	}, [profile, name, surname, tag, description]);

	const syncProfileToForm = () => {
		if (!profile) return;
		setName(profile.name ?? '');
		setSurname(profile.surname ?? '');
		setTag(profile.tag ?? '');
		setDescription(profile.description ?? '');
	};

	const handleSaveProfile = async () => {
		try {
			await updateProfileMutation.mutateAsync({
				name: name.trim(),
				surname: surname.trim(),
				tag: tag.replace(/^@/, '').trim(),
				description: description.trim(),
			});
			showSuccess(t('settings.toasts.profileUpdated'));
		} catch {
			showError(t('settings.toasts.profileUpdateError'));
		}
	};

	const handleUploadAvatar = (file: File | null) => {
		if (!file) return;
		const previewUrl = URL.createObjectURL(file);
		setAvatarCandidate({ file, previewUrl });
	};

	const handleConfirmAction = async () => {
		if (!confirmState) return;

		try {
			switch (confirmState.type) {
			case 'logout':
				await logoutUser();
				navigate({ to: ROUTES.login });
				return;
			case 'deleteSession':
				await deleteSessionMutation.mutateAsync(confirmState.sessionId);
				showSuccess(t('settings.toasts.sessionDeleted'));
				break;
			case 'deleteAllOtherSessions':
				await deleteOtherSessionsMutation.mutateAsync();
				showSuccess(t('settings.toasts.otherSessionsDeleted'));
				break;
			case 'deleteImage':
				await deleteImageMutation.mutateAsync(confirmState.imageId);
				showSuccess(t('settings.toasts.imageDeleted'));
				break;
			}
		} catch {
			showError(t('settings.toasts.actionFailed'));
		} finally {
			setConfirmState(null);
		}
	};

	const handleConfirmAvatarUpload = async () => {
		if (!avatarCandidate) return;
		try {
			await uploadAvatarMutation.mutateAsync(avatarCandidate.file);
			showSuccess(t('settings.toasts.imageUploaded'));
			URL.revokeObjectURL(avatarCandidate.previewUrl);
			setAvatarCandidate(null);
		} catch {
			showError(t('settings.toasts.imageUploadError'));
		}
	};

	const closeAvatarPreview = () => {
		if (!avatarCandidate) return;
		URL.revokeObjectURL(avatarCandidate.previewUrl);
		setAvatarCandidate(null);
	};

	const { title: localizedConfirmTitle, text: localizedConfirmText } = getConfirmMeta(confirmState, t);

	const isActionPending =
		updateProfileMutation.isPending ||
		uploadAvatarMutation.isPending ||
		setPrimaryImageMutation.isPending ||
		deleteImageMutation.isPending ||
		deleteOtherSessionsMutation.isPending ||
		deleteSessionMutation.isPending;

	const handleSetPrimaryImage = async (imageId: string) => {
		try {
			await setPrimaryImageMutation.mutateAsync(imageId);
			showSuccess(t('settings.toasts.primaryImageUpdated'));
		} catch {
			showError(t('settings.toasts.primaryImageUpdateError'));
		}
	};

	return (
		<div className="flex h-screen">
			<div className="w-[350px] border-r border-slate-200/70">
				<Sidebar />
			</div>

			<div className="min-w-0 flex-1 overflow-y-auto bg-gradient-to-b from-slate-50 via-slate-100 to-slate-100 px-4 py-6">
				<div className="mx-auto flex w-full max-w-5xl flex-col gap-4">
					<ProfileSection
						isLoading={isLoading}
						profile={profile}
						name={name}
						surname={surname}
						tag={tag}
						description={description}
						isSaving={updateProfileMutation.isPending}
						onNameChange={setName}
						onSurnameChange={setSurname}
						onTagChange={setTag}
						onDescriptionChange={setDescription}
						onSync={syncProfileToForm}
						onSave={handleSaveProfile}
					/>

					<PhotosSection
						images={images}
						imagesCount={imageCountQuery.data ?? images.length}
						primaryImageId={primaryImageQuery.data?.imageId}
						onSelectFile={handleUploadAvatar}
						onSetPrimary={handleSetPrimaryImage}
						onDeleteRequest={(imageId) => setConfirmState({ type: 'deleteImage', imageId })}
					/>

					<SessionsSection
						sessions={sessionsSorted}
						formatDate={formatDate}
						onDeleteAllOthers={() => setConfirmState({ type: 'deleteAllOtherSessions' })}
						onDeleteSession={(sessionId) => setConfirmState({ type: 'deleteSession', sessionId })}
					/>

					<LogoutSection onLogoutRequest={() => setConfirmState({ type: 'logout' })} />
				</div>
			</div>

			{avatarCandidate && (
				<AvatarUploadPreview
					previewUrl={avatarCandidate.previewUrl}
					isLoading={uploadAvatarMutation.isPending}
					onCancel={closeAvatarPreview}
					onConfirm={handleConfirmAvatarUpload}
				/>
			)}

			<ConfirmDialog
				isOpen={Boolean(confirmState)}
				title={localizedConfirmTitle}
				description={localizedConfirmText}
				onCancel={() => setConfirmState(null)}
				onConfirm={handleConfirmAction}
				isLoading={isActionPending}
			/>
		</div>
	);
}

