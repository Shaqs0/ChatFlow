import { useTranslation } from 'react-i18next';
import type { GroupDetails, GroupMemberRole } from '@/entities/group';
import { GroupSettingsMemberRow } from '../groupSettingsMemberRow';

type Props = {
	details: GroupDetails;
	myRole: GroupMemberRole | null;
	myId: string;
	chatId: string;
	onChatInfoRefresh: () => Promise<unknown>;
};

export function GroupSettingsMembersSection({ details, myRole, myId, chatId, onChatInfoRefresh }: Props) {
	const { t } = useTranslation();
	return (
		<section className="rounded-2xl border border-[#e4e4e4] bg-white p-4 shadow-sm dark:border-slate-600 dark:bg-slate-900/70">
			<h3 className="mb-3 text-[12px] font-semibold uppercase tracking-wide text-[#707579] dark:text-slate-400">
				{t('groupSettings.members')}
			</h3>
			{details.personIds.map((m) => (
				<GroupSettingsMemberRow
					key={m.personId}
					member={m}
					actorRole={myRole}
					myId={myId}
					chatId={chatId}
					onChatInfoRefresh={onChatInfoRefresh}
				/>
			))}
		</section>
	);
}
