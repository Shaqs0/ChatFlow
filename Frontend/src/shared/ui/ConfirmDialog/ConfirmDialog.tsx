import { Button } from '@/shared/ui/Button/Button';
import { useTranslation } from 'react-i18next';

type ConfirmDialogProps = {
	isOpen: boolean;
	title: string;
	description?: string;
	confirmLabel?: string;
	cancelLabel?: string;
	isLoading?: boolean;
	onConfirm: () => void;
	onCancel: () => void;
};

export function ConfirmDialog({
	isOpen,
	title,
	description,
	confirmLabel,
	cancelLabel,
	isLoading = false,
	onConfirm,
	onCancel,
}: ConfirmDialogProps) {
	const { t } = useTranslation();

	if (!isOpen) return null;

	return (
		<div className="fixed inset-0 z-[81] flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
			<div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
				<h3 className="mb-2 text-base font-semibold text-slate-900">{title}</h3>
				{description ? <p className="mb-4 text-sm text-slate-600">{description}</p> : null}
				<div className="flex justify-end gap-2">
					<Button variant="secondary" size="sm" onClick={onCancel}>
						{cancelLabel ?? t('common.cancel')}
					</Button>
					<Button variant="danger" size="sm" onClick={onConfirm} isLoading={isLoading}>
						{confirmLabel ?? t('common.confirm')}
					</Button>
				</div>
			</div>
		</div>
	);
}

