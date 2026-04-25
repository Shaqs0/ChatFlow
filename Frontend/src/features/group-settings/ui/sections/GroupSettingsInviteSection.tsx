import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/Button/Button';
import type { GroupDetails, GroupMemberRole } from '@/entities/group';
import { canManageInviteLinks } from '../../model/permissions';
import type { GroupInvitePreview } from '../../model/types';

type Props = {
	myRole: GroupMemberRole | null;
	details: GroupDetails;
	invitePreview: GroupInvitePreview | null;
	inviteExpires: string;
	setInviteExpires: (v: string) => void;
	inviteMax: string;
	setInviteMax: (v: string) => void;
	inviteBusy: boolean;
	onLoadInvite: () => void;
	onSaveInvite: () => void;
};

export function GroupSettingsInviteSection({
	myRole,
	details,
	invitePreview,
	inviteExpires,
	setInviteExpires,
	inviteMax,
	setInviteMax,
	inviteBusy,
	onLoadInvite,
	onSaveInvite,
}: Props) {
	const { t } = useTranslation();
	if (!canManageInviteLinks(myRole)) return null;

	return (
		<section className="rounded-2xl border border-[#e4e4e4] bg-white p-4 shadow-sm dark:border-slate-600 dark:bg-slate-900/70">
			<h3 className="mb-3 text-[12px] font-semibold uppercase tracking-wide text-[#707579] dark:text-slate-400">
				{t('groupSettings.sectionInvite')}
			</h3>
			{details.inviteUrl && !invitePreview && (
				<p className="mb-2 break-all rounded-lg bg-[#3390ec]/5 p-2 text-xs text-[#2481df] dark:bg-sky-500/10 dark:text-sky-300">
					{details.inviteUrl}
				</p>
			)}
			{invitePreview && (
				<div className="mb-2 rounded-xl border border-[#3390ec]/25 bg-[#3390ec]/5 p-3 text-xs break-all dark:border-sky-500/30 dark:bg-sky-500/10">
					<div className="font-medium text-[#2481df] dark:text-sky-300">{invitePreview.inviteUrl}</div>
					<div className="mt-1 text-[#707579] dark:text-slate-400">
						{t('groupSettings.inviteStats', {
							current: invitePreview.currentPersonUrl,
							max: invitePreview.maxPersonUrl,
						})}
					</div>
				</div>
			)}
			<label className="mb-1 block text-xs font-medium text-[#707579] dark:text-slate-400">
				{t('groupSettings.inviteExpires')}
			</label>
			<input
				type="datetime-local"
				value={inviteExpires}
				onChange={(e) => setInviteExpires(e.target.value)}
				className="mb-2 w-full rounded-xl border border-[#e4e4e4] bg-[#f7f8fa] px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#3390ec] focus:bg-white focus:ring-2 focus:ring-[#3390ec]/15 dark:border-slate-600 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:bg-slate-800 dark:focus:ring-[#3390ec]/20"
			/>
			<label className="mb-1 block text-xs font-medium text-[#707579] dark:text-slate-400">
				{t('groupSettings.inviteMax')}
			</label>
			<input
				type="number"
				min={0}
				value={inviteMax}
				onChange={(e) => setInviteMax(e.target.value)}
				className="mb-2 w-full rounded-xl border border-[#e4e4e4] bg-[#f7f8fa] px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#3390ec] focus:bg-white focus:ring-2 focus:ring-[#3390ec]/15 dark:border-slate-600 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:bg-slate-800 dark:focus:ring-[#3390ec]/20"
			/>
			<div className="flex flex-wrap gap-2">
				<Button type="button" size="sm" variant="secondary" onClick={onLoadInvite} disabled={inviteBusy}>
					{t('groupSettings.loadInvite')}
				</Button>
				<Button type="button" size="sm" onClick={onSaveInvite} disabled={inviteBusy}>
					{t('groupSettings.saveInvite')}
				</Button>
			</div>
		</section>
	);
}
