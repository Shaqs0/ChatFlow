import { useTranslation } from 'react-i18next';
import { formatPersonName } from '@/shared/lib/formatPersonName';
import type { GroupMemberRole } from '@/entities/group';
import { canManageMembers } from '../../model/permissions';

type SearchUser = {
	personId: string;
	name: string;
	surname: string;
	tag: string;
};

type Props = {
	myRole: GroupMemberRole | null;
	memberSearch: string;
	setMemberSearch: (v: string) => void;
	isSearchFetching: boolean;
	searchUsers: SearchUser[];
	memberIds: Set<string>;
	onAddMember: (personId: string) => void;
};

export function GroupSettingsAddMemberSection({
	myRole,
	memberSearch,
	setMemberSearch,
	isSearchFetching,
	searchUsers,
	memberIds,
	onAddMember,
}: Props) {
	const { t } = useTranslation();
	if (!canManageMembers(myRole)) return null;

	return (
		<section className="rounded-2xl border border-[#e4e4e4] bg-white p-4 shadow-sm dark:border-slate-600 dark:bg-slate-900/70">
			<h3 className="mb-3 text-[12px] font-semibold uppercase tracking-wide text-[#707579] dark:text-slate-400">
				{t('groupSettings.addMember')}
			</h3>
			<input
				value={memberSearch}
				onChange={(e) => setMemberSearch(e.target.value)}
				placeholder={t('groupCreate.searchPlaceholder')}
				className="mb-2 w-full rounded-xl border border-[#e4e4e4] bg-[#f7f8fa] px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#3390ec] focus:bg-white focus:ring-2 focus:ring-[#3390ec]/15 dark:border-slate-600 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:bg-slate-800 dark:focus:ring-[#3390ec]/20"
			/>
			<div className="max-h-36 overflow-y-auto rounded-xl border border-[#e4e4e4] bg-[#f7f8fa] dark:border-slate-600 dark:bg-slate-800/50">
				{isSearchFetching && (
					<div className="p-2 text-xs text-[#707579] dark:text-slate-400">{t('common.loading')}</div>
				)}
				{!isSearchFetching &&
					searchUsers
						.filter((u) => !memberIds.has(u.personId))
						.map((u) => (
							<button
								key={u.personId}
								type="button"
								onClick={() => onAddMember(u.personId)}
								className="flex w-full justify-between border-b border-[#e4e4e4]/80 px-3 py-2.5 text-left text-sm text-slate-900 last:border-b-0 hover:bg-white dark:border-slate-600/50 dark:text-slate-100 dark:hover:bg-slate-800"
							>
								<span>{formatPersonName({ name: u.name, surname: u.surname }, u.personId)}</span>
								<span className="text-xs text-slate-500 dark:text-slate-400">{u.tag}</span>
							</button>
						))}
			</div>
		</section>
	);
}
