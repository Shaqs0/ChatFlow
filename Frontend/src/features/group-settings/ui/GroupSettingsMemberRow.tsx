import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import type { GroupMember, GroupMemberRole } from '@/entities/group';
import { removeGroupMember, setGroupMemberRole } from '@/entities/group';
import { usePerson } from '@/entities/person/model/usePerson';
import { formatPersonName } from '@/shared/lib/formatPersonName';
import { canRemoveMember, getAssignableRoles } from '../model/permissions';
import { chatsRefreshed } from '@/entities/chat/model/store';

type Props = {
	member: GroupMember;
	actorRole: GroupMemberRole | null;
	myId: string;
	chatId: string;
	onChatInfoRefresh: () => Promise<unknown>;
};

export function GroupSettingsMemberRow({ member, actorRole, myId, chatId, onChatInfoRefresh }: Props) {
	const { t } = useTranslation();
	const person = usePerson(member.personId);
	const display = formatPersonName(person, member.personId);
	const assignable = actorRole ? getAssignableRoles(actorRole, member) : [];
	const roleOptions = useMemo(
		() => [...new Set([member.role, ...assignable])] as GroupMemberRole[],
		[assignable, member.role]
	);
	const showRoleSelect = assignable.length > 0 && member.personId !== myId;
	const showKick = actorRole && canRemoveMember(actorRole, member) && member.personId !== myId;
	const [busy, setBusy] = useState(false);

	const afterRefresh = useCallback(async () => {
		await onChatInfoRefresh();
		chatsRefreshed();
	}, [onChatInfoRefresh]);

	const onRoleChange = async (next: GroupMemberRole) => {
		if (next === member.role) return;
		setBusy(true);
		try {
			await setGroupMemberRole(chatId, member.personId, next);
			toast.success(t('groupSettings.roleUpdated'));
			await afterRefresh();
		} catch (e: unknown) {
			const msg =
				(e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
				t('groupSettings.actionFailed');
			toast.error(msg);
		} finally {
			setBusy(false);
		}
	};

	const onKick = async () => {
		setBusy(true);
		try {
			await removeGroupMember(chatId, member.personId);
			toast.success(t('groupSettings.memberRemoved'));
			await afterRefresh();
		} catch (e: unknown) {
			const msg =
				(e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
				t('groupSettings.actionFailed');
			toast.error(msg);
		} finally {
			setBusy(false);
		}
	};

	return (
		<div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e4e4e4] bg-white px-3 py-2.5 text-sm shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:border-[#3390ec]/35 dark:border-slate-600 dark:bg-slate-800/60 dark:hover:border-[#3390ec]/45">
			<div className="min-w-0">
				<div className="truncate font-semibold text-slate-900 dark:text-slate-100">{display}</div>
				<div className="text-xs text-[#707579] dark:text-slate-400">
					{t('groupSettings.role')}: {member.role}
				</div>
			</div>
			<div className="flex flex-wrap items-center gap-2">
				{showRoleSelect && (
					<select
						disabled={busy}
						value={member.role}
						onChange={(e) => onRoleChange(e.target.value as GroupMemberRole)}
						className="rounded-lg border border-[#e4e4e4] bg-[#f7f8fa] px-2 py-1 text-xs text-slate-900 outline-none focus:border-[#3390ec] focus:ring-1 focus:ring-[#3390ec]/30 dark:border-slate-500 dark:bg-slate-900/80 dark:text-slate-100 dark:[color-scheme:dark]"
					>
						{roleOptions.map((r) => (
							<option key={r} value={r} className="bg-[#f7f8fa] text-slate-900 dark:bg-slate-900 dark:text-slate-100">
								{r}
							</option>
						))}
					</select>
				)}
				{showKick && (
					<button
						type="button"
						disabled={busy}
						onClick={onKick}
						className="text-xs font-semibold text-[#e53935] transition hover:underline"
					>
						{t('groupSettings.kick')}
					</button>
				)}
			</div>
		</div>
	);
}
