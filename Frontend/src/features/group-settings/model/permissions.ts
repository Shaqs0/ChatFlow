import type { GroupMember, GroupMemberRole } from '@/entities/group';

export function findMember(members: GroupMember[], personId: string) {
	return members.find((m) => m.personId === personId) ?? null;
}

export function canEditGroupMeta(role: GroupMemberRole | null): boolean {
	return role === 'Owner' || role === 'Admin';
}

export function canManageInviteLinks(role: GroupMemberRole | null): boolean {
	return role === 'Owner' || role === 'Admin';
}

export function canManageMembers(role: GroupMemberRole | null): boolean {
	return role === 'Owner' || role === 'Admin';
}

export function canRemoveMember(actor: GroupMemberRole | null, target: GroupMember): boolean {
	if (!actor) return false;
	if (target.role === 'Owner') return false;
	if (actor === 'Owner') return true;
	if (actor === 'Admin' && target.role === 'User') return true;
	return actor === 'Admin' && target.role === 'Admin';
}

export function getAssignableRoles(
	actor: GroupMemberRole,
	target: GroupMember
): GroupMemberRole[] {
	if (actor === 'User') return [];
	if (target.role === 'Owner' && actor === 'Admin') return [];
	if (actor === 'Owner') {
		return ['User', 'Admin', 'Owner'];
	}
	if (actor === 'Admin') {
		return ['User', 'Admin'];
	}
	return [];
}
