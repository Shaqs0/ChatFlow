import { CloseIcon } from '@/shared/ui/icons/actionIcons';
import { Button } from '@/shared/ui/button/button';
import type { UserReportItem } from '@/modules/admin/model/types';

type Props = {
	open: boolean;
	report: UserReportItem | null;
	onClose: () => void;
};

export function AdminReportOutcomeModal({ open, report, onClose }: Props) {
	if (!open || !report) return null;

	const resolution = report.resolution?.trim();

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-3 py-6 sm:p-4" role="dialog" aria-modal="true" aria-labelledby="report-outcome-title">
			<div className="relative my-auto w-full max-w-lg max-h-[min(90dvh,calc(100dvh-1.5rem))] overflow-y-auto rounded-2xl bg-white p-4 shadow-xl ring-1 ring-slate-200/80 sm:p-6">
				<button
					type="button"
					className="absolute right-4 top-4 rounded-lg p-1 text-slate-500 hover:bg-slate-100"
					onClick={onClose}
					aria-label="Закрыть"
				>
					<CloseIcon className="h-5 w-5" />
				</button>

				<h2 id="report-outcome-title" className="pr-8 text-lg font-bold text-slate-900">
					Итог по жалобе
				</h2>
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

				<div className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
					<p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Решение</p>
					<p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-900">
						{resolution ? resolution : 'Комментарий не указан.'}
					</p>
				</div>

				<div className="mt-6 flex flex-wrap justify-end gap-2">
					<Button type="button" onClick={onClose}>
						Закрыть
					</Button>
				</div>
			</div>
		</div>
	);
}
