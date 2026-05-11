import { useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { deleteGroupPhoto, fetchGroupPhotoIds, setGroupMainPhoto, uploadGroupPhoto } from '@/entities/group/api/groupPhotosApi';
import { chatQueryKeys } from '@/entities/chat/api/chatQueryKeys';
import { Button } from '@/shared/ui/Button/Button';

type Props = {
	chatId: string;
	canManage: boolean;
};

export function GroupSettingsPhotosSection({ chatId, canManage }: Props) {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const fileRef = useRef<HTMLInputElement>(null);

	const photosQuery = useQuery({
		queryKey: [...chatQueryKeys.all, chatId, 'groupPhotos'],
		queryFn: () => fetchGroupPhotoIds(chatId),
		enabled: Boolean(chatId),
	});

	const invalidate = async () => {
		await queryClient.invalidateQueries({ queryKey: [...chatQueryKeys.all, chatId, 'groupPhotos'] });
		await queryClient.invalidateQueries({ queryKey: chatQueryKeys.info(chatId, true) });
	};

	const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const f = e.target.files?.[0];
		e.target.value = '';
		if (!f) return;
		try {
			await uploadGroupPhoto(chatId, f);
			toast.success(t('groupSettings.photoUploaded'));
			await invalidate();
		} catch {
			toast.error(t('groupSettings.actionFailed'));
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
			<input ref={fileRef} type="file" accept="image/jpeg" className="hidden" onChange={(e) => void onUpload(e)} />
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
		</section>
	);
}
