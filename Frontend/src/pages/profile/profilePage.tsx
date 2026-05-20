import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import {
	AvatarUploadPreview,
	ProfileSection,
	PhotosSection,
	getConfirmMeta,
	type ConfirmState,
	useProfileData,
	useSettingsMutations,
} from '@/features/settings';
import { ConfirmDialog } from '@/shared/ui/confirmDialog/confirmDialog';
import { Sidebar } from '@/widgets/sidebar/ui/sidebar';
import { MobileBackToChatsHeader } from '@/widgets/sidebar/ui/mobileBackToChatsHeader';
import {
	ProfilePhotoDecodeError,
	ProfilePhotoTooLargeError,
	ProfilePhotoTooSmallError,
	PROFILE_PHOTO_MIN_SIDE_PX,
} from '@/shared/lib/prepareProfilePhotoForUpload';

export function ProfilePage() {
	const { t } = useTranslation();
	const [name, setName] = useState('');
	const [surname, setSurname] = useState('');
	const [tag, setTag] = useState('');
	const [description, setDescription] = useState('');
	const [confirmState, setConfirmState] = useState<ConfirmState>(null);
	const [avatarCandidate, setAvatarCandidate] = useState<{ file: File; previewUrl: string } | null>(null);

	const { profileQuery, summaryQuery, imagesQuery } = useProfileData();
	const {
		updateProfileMutation,
		uploadAvatarMutation,
		setPrimaryImageMutation,
		deleteImageMutation,
	} = useSettingsMutations();

	const profile = profileQuery.data;
	const images = imagesQuery.data ?? [];
	const imagesCount = images.length;
	const primaryImageId = profile?.images?.[0]?.imageId;

	const isLoading =
		profileQuery.isLoading || imagesQuery.isLoading || summaryQuery.isLoading;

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
			if (confirmState.type === 'deleteImage') {
				await deleteImageMutation.mutateAsync(confirmState.imageId);
				showSuccess(t('settings.toasts.imageDeleted'));
			}
		} catch {
			showError(t('settings.toasts.actionFailed'));
		} finally {
			setConfirmState(null);
		}
	};

	const handleConfirmAvatarUpload = async (crop: { top: number; left: number }) => {
		if (!avatarCandidate) return;
		try {
			await uploadAvatarMutation.mutateAsync({
				file: avatarCandidate.file,
				top: crop.top,
				left: crop.left,
			});
			showSuccess(t('settings.toasts.imageUploaded'));
			URL.revokeObjectURL(avatarCandidate.previewUrl);
			setAvatarCandidate(null);
		} catch (e) {
			if (e instanceof ProfilePhotoTooSmallError) {
				showError(
					t('settings.toasts.photoTooSmall', {
						min: PROFILE_PHOTO_MIN_SIDE_PX,
						width: e.width,
						height: e.height,
					}),
				);
				return;
			}
			if (e instanceof ProfilePhotoTooLargeError) {
				showError(t('settings.toasts.photoTooLarge'));
				return;
			}
			if (e instanceof ProfilePhotoDecodeError) {
				showError(t('settings.toasts.photoDecodeError'));
				return;
			}
			showError(t('settings.toasts.imageUploadError'));
		}
	};

	const closeAvatarPreview = () => {
		if (!avatarCandidate) return;
		URL.revokeObjectURL(avatarCandidate.previewUrl);
		setAvatarCandidate(null);
	};

	const { title: localizedConfirmTitle, text: localizedConfirmText } = getConfirmMeta(confirmState, t);

	const isActionPending = deleteImageMutation.isPending;

	const handleSetPrimaryImage = async (imageId: string) => {
		try {
			await setPrimaryImageMutation.mutateAsync(imageId);
			showSuccess(t('settings.toasts.primaryImageUpdated'));
		} catch {
			showError(t('settings.toasts.primaryImageUpdateError'));
		}
	};

	return (
		<div className="flex h-[100dvh] min-h-0 w-full max-w-full flex-col overflow-hidden md:flex-row">
			<div className="hidden h-full min-h-0 w-full shrink-0 overflow-hidden border-slate-200/70 dark:border-slate-700/50 md:flex md:w-[350px] md:shrink-0 md:border-r">
				<Sidebar />
			</div>

			<div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
				<MobileBackToChatsHeader />
				<div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-gradient-to-b from-slate-50 via-slate-100 to-slate-100 px-3 py-4 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 sm:px-4 sm:py-6">
					<div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-4">
					<ProfileSection
						sectionTitle={t('personInfo.title')}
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
						imagesCount={imagesCount}
						primaryImageId={primaryImageId}
						onSelectFile={handleUploadAvatar}
						onSetPrimary={handleSetPrimaryImage}
						onDeleteRequest={(imageId) => setConfirmState({ type: 'deleteImage', imageId })}
					/>
					</div>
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
