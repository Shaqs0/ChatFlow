import { useEffect, useState } from 'react';
import { CloseIcon } from '@/shared/ui/icons/actionIcons';
import { Button } from '@/shared/ui/button/button';
import type { UserReportItem, UserReportStatus } from '@/modules/admin/model/types';

type Props = {
	open: boolean;
	report: UserReportItem | null;
	onClose: () => void;
	onSave: (reportId: string, status: UserReportStatus, resolution: string) => Promise<void>;
};

const statuses: { value: UserReportStatus; label: string }[] = [
	{ value: 'Open', label: 'Открыта (в очереди)' },
	{ value: 'InProgress', label: 'В работе' },
	{ value: 'Closed', label: 'Решено' },
];

export function AdminReportReviewModal({ open, report, onClose, onSave }: Props) {
	const [status, setStatus] = useState<UserReportStatus>('Open');
	const [resolution, setResolution] = useState('');
	const [loading, setLoading] = useState(false);
	const [err, setErr] = useState<string | null>(null);

	useEffect(() => {
		if (open && report) {
			setStatus(report.status);
			setResolution(report.resolution ?? '');
			setErr(null);
		}
	}, [open, report]);

	if (!open || !report) return null;

	const handleSave = async () => {
		setErr(null);
		setLoading(true);
		try {
			await onSave(report.reportId, status, resolution.trim());
			onClose();
		} catch {
			setErr('Не удалось сохранить статус.');
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-3 py-6 sm:p-4" role="dialog">
			<div className="relative my-auto w-full max-w-lg max-h-[min(90dvh,calc(100dvh-1.5rem))] overflow-y-auto rounded-2xl bg-white p-4 shadow-xl ring-1 ring-slate-200/80 sm:p-6">
				<button
					type="button"
					className="absolute right-4 top-4 rounded-lg p-1 text-slate-500 hover:bg-slate-100"
					onClick={onClose}
					aria-label="Закрыть"
				>
					<CloseIcon className="h-5 w-5" />
				</button>

				<h2 className="pr-8 text-lg font-bold text-slate-900">Жалоба</h2>
				<p className="mt-1 text-sm text-slate-600">ID: {report.reportId}</p>

				<div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3 text-sm leading-relaxed text-slate-900 ring-1 ring-slate-100">
					<p>
						<span className="font-medium text-slate-600">Причина:</span> {report.reason}
					</p>
					{report.text ? (
						<p>
							<span className="font-medium text-slate-600">Текст:</span>{' '}
							<span className="whitespace-pre-wrap break-words">{report.text}</span>
						</p>
					) : null}
				</div>

				<label className="mt-5 block text-sm font-semibold text-slate-900">
					Статус
					<select
						value={status}
						onChange={(e) => setStatus(e.target.value as UserReportStatus)}
						className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-sky-500/30"
					>
						{statuses.map((s) => (
							<option key={s.value} value={s.value}>
								{s.label}
							</option>
						))}
					</select>
				</label>

				<label className="mt-4 block text-sm font-semibold text-slate-900">
					Решение (комментарий)
					<textarea
						value={resolution}
						onChange={(e) => setResolution(e.target.value)}
						rows={3}
						className="mt-1.5 w-full resize-none rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-sky-500/30"
						placeholder="Опционально"
					/>
				</label>

				{err ? <p className="mt-3 text-sm text-red-600">{err}</p> : null}

				<div className="mt-6 flex flex-wrap justify-end gap-2">
					<Button variant="secondary" type="button" onClick={onClose}>
						Отмена
					</Button>
					<Button type="button" isLoading={loading} onClick={() => void handleSave()}>
						Сохранить
					</Button>
				</div>
			</div>
		</div>
	);
}
