import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { deleteGroupPhoto, fetchGroupPhotoIds, setGroupMainPhoto, uploadGroupPhoto } from '@/entities/group/api/groupPhotosApi';
import { chatQueryKeys } from '@/entities/chat/api/chatQueryKeys';
import { Button } from '@/shared/ui/button/button';
import { AvatarCropModal } from '@/shared/ui/avatarCropModal/avatarCropModal';
import {
	ProfilePhotoDecodeError,
	ProfilePhotoTooLargeError,
	ProfilePhotoTooSmallError,
	PROFILE_PHOTO_MIN_SIDE_PX,
	prepareProfilePhotoForUpload,
} from '@/shared/lib/prepareProfilePhotoForUpload';

type Props = {
	chatId: string;
	canManage: boolean;
};

export function GroupSettingsPhotosSection({ chatId, canManage }: Props) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const fileRef = useRef<HTMLInputElement>(null);
	const [uploadCandidate, setUploadCandidate] = useState<{ file: File; previewUrl: string } | null>(null);
	const [uploadBusy, setUploadBusy] = useState(false);

	const photosQuery = useQuery({
		queryKey: [...chatQueryKeys.all, chatId, 'groupPhotos'],
		queryFn: () => fetchGroupPhotoIds(chatId),
		enabled: Boolean(chatId),
	});

	const invalidate = async () => {
		await queryClient.invalidateQueries({ queryKey: [...chatQueryKeys.all, chatId, 'groupPhotos'] });
		await queryClient.invalidateQueries({ queryKey: chatQueryKeys.info(chatId, true) });
		await queryClient.invalidateQueries({ queryKey: chatQueryKeys.list() });
	};

	const closeUploadModal = () => {
		if (uploadCandidate) URL.revokeObjectURL(uploadCandidate.previewUrl);
		setUploadCandidate(null);
	};

	const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const f = e.target.files?.[0];
		e.target.value = '';
		if (!f) return;
		setUploadCandidate({ file: f, previewUrl: URL.createObjectURL(f) });
	};

	const handleConfirmCrop = async (crop: { top: number; left: number }) => {
		if (!uploadCandidate) return;
		setUploadBusy(true);
		try {
			const file = await prepareProfilePhotoForUpload(uploadCandidate.file);
			await uploadGroupPhoto(chatId, file, crop.top, crop.left);
			toast.success(t('groupSettings.photoUploaded'));
			closeUploadModal();
			await invalidate();
		} catch (e) {
			if (e instanceof ProfilePhotoTooSmallError) {
				toast.error(
					t('settings.toasts.photoTooSmall', {
						min: PROFILE_PHOTO_MIN_SIDE_PX,
						width: e.width,
						height: e.height,
					}),
				);
				return;
			}
			if (e instanceof ProfilePhotoTooLargeError) {
				toast.error(t('settings.toasts.photoTooLarge'));
				return;
			}
			if (e instanceof ProfilePhotoDecodeError) {
				toast.error(t('settings.toasts.photoDecodeError'));
				return;
			}
			toast.error(t('groupSettings.actionFailed'));
		} finally {
			setUploadBusy(false);
		}
	};

	const onSetMain = async (photoId: string) => {
		try {
			await setGroupMainPhoto(chatId, photoId);
			toast.success(t('groupSettings.mainSet'));
			await invalidate();
		} catch {
			toast.error(t('groupSettings.actionFailed'));
		}
	};

	const onDelete = async (photoId: string) => {
		try {
			await deleteGroupPhoto(chatId, photoId);
			toast.success(t('groupSettings.photoDeleted'));
			await invalidate();
		} catch {
			toast.error(t('groupSettings.actionFailed'));
		}
	};

	if (!canManage) return null;

	const ids = photosQuery.data ?? [];

	return (
		<section className="rounded-xl border border-[#dadce0] bg-white p-4 shadow-sm dark:border-slate-600 dark:bg-slate-900">
			<h3 className="text-[15px] font-bold text-slate-900 dark:text-slate-100">{t('groupSettings.photosSection')}</h3>
			<p className="mt-1 text-xs text-[#707579] dark:text-slate-400">{t('groupSettings.photosHint')}</p>
			<input
				ref={fileRef}
				type="file"
				accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
				className="hidden"
				onChange={onFileChange}
			/>
			<Button type="button" size="sm" className="mt-3" onClick={() => fileRef.current?.click()}>
				{t('groupSettings.uploadPhoto')}
			</Button>
			{photosQuery.isError && (
				<p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{t('groupSettings.photosLoadError')}</p>
			)}
			{photosQuery.isSuccess && ids.length === 0 && (
				<p className="mt-3 text-sm text-[#707579] dark:text-slate-400">{t('groupSettings.photosEmpty')}</p>
			)}
			<ul className="mt-3 space-y-2">
				{ids.map((id) => (
					<li
						key={id}
						className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 px-3 py-2 text-sm dark:border-slate-600"
					>
						<span className="min-w-0 truncate font-mono text-xs text-slate-600 dark:text-slate-300">{id}</span>
						<div className="flex shrink-0 gap-2">
							<Button type="button" size="sm" variant="secondary" onClick={() => void onSetMain(id)}>
								{t('groupSettings.setMain')}
							</Button>
							<Button type="button" size="sm" variant="ghostDanger" onClick={() => void onDelete(id)}>
								{t('groupSettings.deletePhoto')}
							</Button>
						</div>
					</li>
				))}
			</ul>

			{uploadCandidate ? (
				<AvatarCropModal
					imageUrl={uploadCandidate.previewUrl}
					title={t('groupSettings.avatarCropTitle')}
					hint={t('settings.avatarCropHint')}
					cancelLabel={t('common.cancel')}
					confirmLabel={t('groupSettings.uploadPhoto')}
					isLoading={uploadBusy}
					onCancel={closeUploadModal}
					onConfirm={(crop) => void handleConfirmCrop(crop)}
				/>
			) : null}
		</section>
	);
}
