import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/Button/Button';
import type { GroupMemberRole } from '@/entities/group';
import { canEditGroupMeta } from '../../model/permissions';

type Props = {
	myRole: GroupMemberRole | null;
	isPublicGroup: boolean;
	editTitle: string;
	setEditTitle: (v: string) => void;
	editDescription: string;
	setEditDescription: (v: string) => void;
	editReadOld: boolean;
	setEditReadOld: (v: boolean) => void;
	editType: 'Pri' | 'Pub';
	setEditType: (v: 'Pri' | 'Pub') => void;
	saveBusy: boolean;
	onSave: () => void;
};

export function GroupSettingsMetaSection({
	myRole,
	isPublicGroup,
	editTitle,
	setEditTitle,
	editDescription,
	setEditDescription,
	editReadOld,
	setEditReadOld,
	editType,
	setEditType,
	saveBusy,
	onSave,
}: Props) {
	const { t } = useTranslation();
	if (!canEditGroupMeta(myRole)) return null;

	return (
		<section className="rounded-2xl border border-[#e4e4e4] bg-white p-4 shadow-sm dark:border-slate-600 dark:bg-slate-900/70">
			<h3 className="mb-3 text-[12px] font-semibold uppercase tracking-wide text-[#707579] dark:text-slate-400">
				{t('groupSettings.sectionGeneral')}
			</h3>
			<label className="mb-1 block text-xs font-medium text-[#707579] dark:text-slate-400">
				{t('groupCreate.titleLabel')}
			</label>
			<input
				value={editTitle}
				onChange={(e) => setEditTitle(e.target.value)}
				className="mb-2 w-full rounded-xl border border-[#e4e4e4] bg-[#f7f8fa] px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#3390ec] focus:bg-white focus:ring-2 focus:ring-[#3390ec]/15 dark:border-slate-600 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800 dark:focus:ring-[#3390ec]/20"
			/>
			<label className="mb-1 block text-xs font-medium text-[#707579] dark:text-slate-400">
				{t('settings.description')}
			</label>
			<textarea
				value={editDescription}
				onChange={(e) => setEditDescription(e.target.value)}
				rows={3}
				className="mb-2 w-full rounded-xl border border-[#e4e4e4] bg-[#f7f8fa] px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#3390ec] focus:bg-white focus:ring-2 focus:ring-[#3390ec]/15 dark:border-slate-600 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800 dark:focus:ring-[#3390ec]/20"
			/>
			<label className="mb-2 flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200">
				<input type="checkbox" checked={editReadOld} onChange={(e) => setEditReadOld(e.target.checked)} />
				{t('groupSettings.readOldMessages')}
			</label>
			{!isPublicGroup && (
				<label className="mb-2 flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200">
					<input
						type="checkbox"
						checked={editType === 'Pub'}
						onChange={(e) => setEditType(e.target.checked ? 'Pub' : 'Pri')}
					/>
					{t('groupSettings.makePublic')}
				</label>
			)}
			{isPublicGroup && (
				<p className="mb-2 text-xs text-amber-700 dark:text-amber-400/90">{t('groupSettings.publicLocked')}</p>
			)}
			<Button type="button" size="sm" onClick={onSave} disabled={saveBusy}>
				{saveBusy ? t('common.loading') : t('common.save')}
			</Button>
		</section>
	);
}
