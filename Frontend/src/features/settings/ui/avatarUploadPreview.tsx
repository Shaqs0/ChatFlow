import { useTranslation } from 'react-i18next';
import { AvatarCropModal } from '@/shared/ui/avatarCropModal/avatarCropModal';

type AvatarUploadPreviewProps = {
	previewUrl: string;
	isLoading: boolean;
	onCancel: () => void;
	onConfirm: (result: { file: File }) => void | Promise<void>;
};

export function AvatarUploadPreview({
	previewUrl,
	isLoading,
	onCancel,
	onConfirm,
}: AvatarUploadPreviewProps) {
	const { t } = useTranslation();

	return (
		<AvatarCropModal
			imageUrl={previewUrl}
			title={t('settings.avatarPreviewTitle')}
			hint={t('settings.avatarCropHint')}
			cancelLabel={t('common.cancel')}
			confirmLabel={t('settings.upload')}
			isLoading={isLoading}
			onCancel={onCancel}
			onConfirm={onConfirm}
		/>
	);
}
