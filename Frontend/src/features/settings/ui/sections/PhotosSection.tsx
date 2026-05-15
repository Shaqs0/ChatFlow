import type { UserImage } from '@/features/settings/api/settingsApi';
import { PROFILE_PHOTO_MIN_SIDE_PX } from '@/shared/lib/prepareProfilePhotoForUpload';
import { Button } from '@/shared/ui/Button/Button';
import { useTranslation } from 'react-i18next';

type PhotosSectionProps = {
	images: UserImage[];
	imagesCount: number;
	primaryImageId?: string;
	onSelectFile: (file: File | null) => void;
	onSetPrimary: (imageId: string) => void;
	onDeleteRequest: (imageId: string) => void;
};

export function PhotosSection({
	images,
	imagesCount,
	primaryImageId,
	onSelectFile,
	onSetPrimary,
	onDeleteRequest,
}: PhotosSectionProps) {
	const { t } = useTranslation();

	return (
		<div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-600/50 dark:bg-slate-900/70">
			<div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
				<h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 sm:text-lg">
					{t('settings.photos')} ({imagesCount})
				</h2>
				<label className="w-full cursor-pointer sm:w-auto">
					<input
						type="file"
						accept="image/jpeg,image/jpg,image/png,image/webp"
						className="hidden"
						onChange={(e) => onSelectFile(e.target.files?.[0] ?? null)}
					/>
					<span className="inline-flex w-full items-center justify-center rounded-lg bg-brand-primary px-3 py-2 text-sm font-semibold text-white hover:bg-brand-primary-hover sm:w-auto">
						{t('settings.uploadPhoto')}
					</span>
				</label>
			</div>
			<p className="mb-3 text-xs text-[#707579] dark:text-slate-400">
				{t('settings.photosUploadHint', { min: PROFILE_PHOTO_MIN_SIDE_PX })}
			</p>

			<div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
				{images.map((image) => {
					const isPrimary = primaryImageId === image.imageId;
					return (
						<div
							key={image.imageId}
							className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-600 dark:bg-slate-800/50"
						>
							<img src={image.url} alt="" className="h-28 w-full object-cover" />
							<div className="flex gap-1 p-2">
								<Button
									size="sm"
									variant={isPrimary ? 'secondary' : 'ghost'}
									className="flex-1"
									onClick={() => onSetPrimary(image.imageId)}
								>
									{isPrimary ? t('settings.mainPhoto') : t('settings.setMainPhoto')}
								</Button>
								<Button
									size="sm"
									variant="ghostDanger"
									onClick={() => onDeleteRequest(image.imageId)}
								>
									{t('settings.delete')}
								</Button>
							</div>
						</div>
					);
				})}
			</div>
		</div>
	);
}

