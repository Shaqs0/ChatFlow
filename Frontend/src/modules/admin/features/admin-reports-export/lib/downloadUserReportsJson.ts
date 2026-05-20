import type { UserReportItem } from '@/modules/admin/model/types';

export function downloadUserReportsJson(rows: UserReportItem[], filenamePrefix = 'reports'): void {
	const blob = new Blob([JSON.stringify(rows, null, 2)], { type: 'application/json;charset=utf-8' });
	const a = document.createElement('a');
	a.href = URL.createObjectURL(blob);
	a.download = `${filenamePrefix}-${new Date().toISOString().slice(0, 10)}.json`;
	a.click();
	URL.revokeObjectURL(a.href);
}
