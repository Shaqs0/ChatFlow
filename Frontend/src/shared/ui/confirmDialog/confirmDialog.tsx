import type { ReactNode } from 'react';
import { Button } from '@/shared/ui/button/button';
import { useTranslation } from 'react-i18next';

type ConfirmDialogProps = {
	isOpen: boolean;
	title: string;
	description?: ReactNode;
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
		<div className="fixed inset-0 z-[81] flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm sm:p-4">
			<div className="max-h-[min(90dvh,36rem)] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl dark:border-slate-600 dark:bg-slate-900">
				<h3 className="mb-2 text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
				{description !== undefined && description !== '' ? (
					<div className="mb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
						{typeof description === 'string' ? <p>{description}</p> : description}
					</div>
				) : null}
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

