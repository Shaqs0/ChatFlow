import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button/button';
import type { GroupDetails, GroupMemberRole } from '@/entities/group';

type Props = {
	myRole: GroupMemberRole | null;
	iAmMember: boolean;
	details: GroupDetails;
	onDeleteGroup: () => void;
	onLeave: () => void;
	onJoinPublic: () => void;
};

export function GroupSettingsOwnerActionsSection({
	myRole,
	iAmMember,
	details,
	onDeleteGroup,
	onLeave,
	onJoinPublic,
}: Props) {
	const { t } = useTranslation();
	return (
		<div className="flex flex-col gap-2 rounded-2xl border border-[#e4e4e4] bg-white p-4 shadow-sm dark:border-slate-600 dark:bg-slate-900/70">
			{myRole === 'Owner' && (
				<Button type="button" variant="danger" size="sm" onClick={onDeleteGroup}>
					{t('groupSettings.deleteGroup')}
				</Button>
			)}
			{myRole && myRole !== 'Owner' && iAmMember && (
				<Button type="button" variant="secondary" size="sm" onClick={onLeave}>
					{t('groupSettings.leave')}
				</Button>
			)}
			{!iAmMember && details.typeGroup === 'Pub' && (
				<Button type="button" size="sm" onClick={onJoinPublic}>
					{t('groupSettings.joinPublic')}
				</Button>
			)}
		</div>
	);
}
