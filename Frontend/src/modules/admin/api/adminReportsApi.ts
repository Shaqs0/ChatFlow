import { adminApi } from '@/shared/api/adminApi';
import type { AdminPaged, UserReportItem, UserReportStatus } from '@/modules/admin/model/types';

/** Нормализует ответ списка: status как число/строка, camelCase / PascalCase. */
function normalizeUserReportStatus(raw: unknown): UserReportStatus {
	if (raw === 'Open' || raw === 0 || raw === '0') return 'Open';
	if (raw === 'InProgress' || raw === 1 || raw === '1') return 'InProgress';
	if (raw === 'Closed' || raw === 2 || raw === '2') return 'Closed';
	if (typeof raw === 'string') {
		const s = raw.trim().toLowerCase();
		if (s === 'open') return 'Open';
		if (s === 'inprogress') return 'InProgress';
		if (s === 'closed') return 'Closed';
	}
	return 'Open';
}

function readStr(obj: Record<string, unknown>, camel: string, pascal: string): string {
	const a = obj[camel];
	const b = obj[pascal];
	if (typeof a === 'string' && a.length) return a;
	if (typeof b === 'string' && b.length) return b;
	return '';
}

function readOptStr(obj: Record<string, unknown>, camel: string, pascal: string): string | null {
	const v = readStr(obj, camel, pascal);
	return v.length ? v : null;
}

function coerceCreatedAt(raw: unknown): string {
	if (typeof raw === 'string' && raw.length) return raw;
	if (typeof raw === 'number' && Number.isFinite(raw)) return new Date(raw).toISOString();
	return '';
}

function normalizeUserReportItem(raw: unknown): UserReportItem {
	const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
	return {
		reportId: readStr(o, 'reportId', 'ReportId'),
		fromPersonId: readStr(o, 'fromPersonId', 'FromPersonId'),
		targetPersonId: readStr(o, 'targetPersonId', 'TargetPersonId'),
		chatId: readOptStr(o, 'chatId', 'ChatId'),
		messageId: readOptStr(o, 'messageId', 'MessageId'),
		reason: readStr(o, 'reason', 'Reason') || '—',
		text: readOptStr(o, 'text', 'Text'),
		createdAt: coerceCreatedAt(o.createdAt ?? o.CreatedAt) || '',
		status: normalizeUserReportStatus(o.status ?? o.Status),
		resolution: readOptStr(o, 'resolution', 'Resolution'),
	};
}

function normalizePagedReports(data: unknown): AdminPaged<UserReportItem> {
	const d = data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
	const itemsRaw = d.items ?? d.Items;
	const items = Array.isArray(itemsRaw) ? itemsRaw.map(normalizeUserReportItem) : [];
	const total = Number(d.total ?? d.Total ?? 0);
	const limit = Number(d.limit ?? d.Limit ?? 50);
	const offset = Number(d.offset ?? d.Offset ?? 0);
	return { total, limit, offset, items };
}

export async function adminListReports(params: {
	limit?: number;
	offset?: number;
	status?: UserReportStatus | '';
}): Promise<AdminPaged<UserReportItem>> {
	const { data } = await adminApi.get<unknown>('/admin/v1/reports', {
		params: {
			limit: params.limit ?? 50,
			offset: params.offset ?? 0,
			...(params.status ? { status: params.status } : {}),
		},
	});
	return normalizePagedReports(data);
}

export async function adminPatchReport(
	reportId: string,
	body: { status: UserReportStatus; resolution?: string | null },
): Promise<void> {
	await adminApi.patch(`/admin/v1/reports/${encodeURIComponent(reportId)}/status`, body);
}
