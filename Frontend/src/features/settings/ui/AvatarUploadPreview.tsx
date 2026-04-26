import { Button } from '@/shared/ui/Button/Button';
import { useTranslation } from 'react-i18next';

type AvatarUploadPreviewProps = {
	previewUrl: string;
	isLoading: boolean;
	onCancel: () => void;
	onConfirm: () => void;
};

export function AvatarUploadPreview({
	previewUrl,
	isLoading,
	onCancel,
	onConfirm,
}: AvatarUploadPreviewProps) {
	const { t } = useTranslation();

	return (
		<div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
			<div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-600 dark:bg-slate-900">
				<h3 className="mb-2 text-base font-semibold text-slate-900 dark:text-slate-100">{t('settings.avatarPreviewTitle')}</h3>
				<img src={previewUrl} alt={t('settings.avatarPreviewTitle')} className="mb-4 h-64 w-full rounded-xl object-cover" />
				<div className="flex justify-end gap-2">
					<Button variant="secondary" size="sm" onClick={onCancel}>
						{t('common.cancel')}
					</Button>
					<Button variant="primary" size="sm" onClick={onConfirm} isLoading={isLoading}>
						{t('settings.upload')}
					</Button>
				</div>
			</div>
		</div>
	);
}

