import { adminApi } from '@/shared/api/adminApi';
import type { AdminPaged } from '@/modules/admin/model/types';
import type { SupportTicketItem, SupportTicketKind, SupportTicketStatus } from '@/modules/admin/model/supportTicketTypes';

function normalizeSupportTicketStatus(raw: unknown): SupportTicketStatus {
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

function normalizeSupportTicketKind(raw: unknown): SupportTicketKind {
	if (raw === 'ForgotPassword' || raw === 0 || raw === '0') return 'ForgotPassword';
	if (raw === 'Help' || raw === 1 || raw === '1') return 'Help';
	if (raw === 'Other' || raw === 2 || raw === '2') return 'Other';
	if (typeof raw === 'string') {
		const s = raw.trim().toLowerCase();
		if (s === 'forgotpassword') return 'ForgotPassword';
		if (s === 'help') return 'Help';
		if (s === 'other') return 'Other';
	}
	return 'Other';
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

function readOptNum(obj: Record<string, unknown>, camel: string, pascal: string): number | null {
	const a = obj[camel];
	const b = obj[pascal];
	const v = a ?? b;
	if (typeof v === 'number' && Number.isFinite(v)) return v;
	if (typeof v === 'string' && v.trim() && Number.isFinite(Number(v))) return Number(v);
	return null;
}

function coerceCreatedAt(raw: unknown): string {
	if (typeof raw === 'string' && raw.length) return raw;
	if (typeof raw === 'number' && Number.isFinite(raw)) return new Date(raw).toISOString();
	return '';
}

function normalizeSupportTicketItem(raw: unknown): SupportTicketItem {
	const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
	return {
		ticketId: readStr(o, 'ticketId', 'TicketId'),
		fromPersonId: readStr(o, 'fromPersonId', 'FromPersonId'),
		kind: normalizeSupportTicketKind(o.kind ?? o.Kind),
		subject: readStr(o, 'subject', 'Subject') || '—',
		text: readStr(o, 'text', 'Text') || '',
		createdAt: coerceCreatedAt(o.createdAt ?? o.CreatedAt) || '',
		status: normalizeSupportTicketStatus(o.status ?? o.Status),
		assignedAdminId: readOptNum(o, 'assignedAdminId', 'AssignedAdminId'),
		lastReplyAt: readOptStr(o, 'lastReplyAt', 'LastReplyAt'),
	};
}

function normalizePagedTickets(data: unknown): AdminPaged<SupportTicketItem> {
	const d = data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
	const itemsRaw = d.items ?? d.Items;
	const items = Array.isArray(itemsRaw) ? itemsRaw.map(normalizeSupportTicketItem) : [];
	const total = Number(d.total ?? d.Total ?? 0);
	const limit = Number(d.limit ?? d.Limit ?? 50);
	const offset = Number(d.offset ?? d.Offset ?? 0);
	return { total, limit, offset, items };
}

export async function adminListSupportTickets(params: {
	limit?: number;
	offset?: number;
	status?: SupportTicketStatus | '';
}): Promise<AdminPaged<SupportTicketItem>> {
	const { data } = await adminApi.get<unknown>('/admin/v1/support/tickets', {
		params: {
			limit: params.limit ?? 50,
			offset: params.offset ?? 0,
			...(params.status ? { status: params.status } : {}),
		},
	});
	return normalizePagedTickets(data);
}

export async function adminPatchSupportTicket(
	ticketId: string,
	body: { status: SupportTicketStatus; assignedAdminId?: number | null },
): Promise<void> {
	await adminApi.patch(`/admin/v1/support/tickets/${encodeURIComponent(ticketId)}/status`, {
		status: body.status,
		assignedAdminId: body.assignedAdminId ?? null,
	});
}
