import type { AdminUserListItem } from '@/modules/admin/model/types';

export function formatAdminUserDisplayName(row: AdminUserListItem): string {
	const n = [row.name, row.surname].filter(Boolean).join(' ').trim();
	if (n) return n;
	if (row.tag) return `@${row.tag}`;
	return row.personId.slice(0, 12);
}

export function formatAdminUserSecondLine(row: AdminUserListItem): string {
	return row.numberPhone?.trim() || '—';
}

export function isAdminUserBlocked(accountState: string): boolean {
	const s = accountState.toLowerCase();
	return s.includes('block') || s.includes('ban');
}

export function formatAdminUserRole(row: AdminUserListItem): { text: string; highlight: boolean } {
	const t = (row.tag ?? '').toLowerCase();
	if (t.includes('mod') || t === 'moderator' || t === 'модератор') {
		return { text: 'Модератор', highlight: true };
	}
	return { text: 'Пользователь', highlight: false };
}
