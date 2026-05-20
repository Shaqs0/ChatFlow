import type { UserReportItem, UserReportStatus } from '@/modules/admin/model/types';

export function reportStatusLabel(s: UserReportStatus): { text: string; dot: string } {
	if (s === 'Open') return { text: 'В очереди', dot: 'bg-amber-500' };
	if (s === 'InProgress') return { text: 'В работе', dot: 'bg-sky-500' };
	return { text: 'Решено', dot: 'bg-emerald-500' };
}

export function ReportReasonCell({ reason }: { reason: string }) {
	const r = reason.trim();
	const isSpam = r.toUpperCase() === 'СПАМ' || r.toUpperCase() === 'SPAM';
	if (isSpam) {
		return (
			<span className="inline-flex rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-orange-800 ring-1 ring-orange-200/80">
				{r}
			</span>
		);
	}
	return <span className="text-sm font-medium text-slate-900">{r}</span>;
}

export function filterUserReportsBySearch(items: UserReportItem[], search: string): UserReportItem[] {
	const q = search.trim().toLowerCase();
	if (!q) return items;
	return items.filter((row) => {
		const blob = [
			row.reportId,
			row.fromPersonId,
			row.targetPersonId,
			row.reason,
			row.text ?? '',
			row.status,
		]
			.join(' ')
			.toLowerCase();
		return blob.includes(q);
	});
}
