import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { useGroupSettingsPanel } from '../model/useGroupSettingsPanel';
import type { GroupSettingsPanelProps } from '../model/types';
import { GroupSettingsMetaSection } from './sections/GroupSettingsMetaSection';
import { GroupSettingsInviteSection } from './sections/GroupSettingsInviteSection';
import { GroupSettingsAddMemberSection } from './sections/GroupSettingsAddMemberSection';
import { GroupSettingsMembersSection } from './sections/GroupSettingsMembersSection';
import { GroupSettingsOwnerActionsSection } from './sections/GroupSettingsOwnerActionsSection';
import { GroupSettingsPhotosSection } from './sections/GroupSettingsPhotosSection';
import { canEditGroupMeta } from '../model/permissions';

export function GroupSettingsPanel({ chatId, details, isOpen, onClose, onChatInfoRefresh }: GroupSettingsPanelProps) {
	const { t } = useTranslation();
	const s = useGroupSettingsPanel({ chatId, details, isOpen, onClose, onChatInfoRefresh });

	return (
		<AnimatePresence>
			{isOpen && (
				<>
					<motion.button
						type="button"
						aria-label={t('common.close')}
						className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[2px]"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						onClick={onClose}
					/>
					<motion.aside
						className="fixed right-0 top-0 z-50 flex h-full w-full max-w-[420px] flex-col border-l border-[#dadce0] bg-[#f0f2f5] shadow-[-8px_0_32px_rgba(0,0,0,0.12)] dark:border-slate-600 dark:bg-slate-950"
						initial={{ x: '100%' }}
						animate={{ x: 0 }}
						exit={{ x: '100%' }}
						transition={{ type: 'spring', damping: 28, stiffness: 320 }}
					>
						<div className="flex items-center justify-between border-b border-[#e4e4e4] bg-white px-4 py-3.5 dark:border-slate-600 dark:bg-slate-900">
							<h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
								{t('groupSettings.title')}
							</h2>
							<button
								type="button"
								onClick={onClose}
								className="rounded-full px-3 py-1 text-[15px] font-medium text-[#3390ec] transition hover:bg-[#3390ec]/10 dark:text-sky-400 dark:hover:bg-sky-500/15"
							>
								{t('common.close')}
							</button>
						</div>

						<div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
							{!details && (
								<p className="rounded-xl bg-white px-4 py-6 text-center text-sm text-[#707579] shadow-sm dark:bg-slate-900 dark:text-slate-400">
									{t('common.loading')}
								</p>
							)}

							{details && (
								<div className="flex flex-col gap-4">
									<GroupSettingsPhotosSection chatId={chatId} canManage={canEditGroupMeta(s.myRole)} />

									<GroupSettingsMetaSection
										myRole={s.myRole}
										editTitle={s.editTitle}
										setEditTitle={s.setEditTitle}
										editDescription={s.editDescription}
										setEditDescription={s.setEditDescription}
										editReadOld={s.editReadOld}
										setEditReadOld={s.setEditReadOld}
										saveBusy={s.saveBusy}
										onSave={s.onSaveMeta}
									/>

									<GroupSettingsInviteSection
										myRole={s.myRole}
										details={details}
										invitePreview={s.invitePreview}
										inviteExpires={s.inviteExpires}
										setInviteExpires={s.setInviteExpires}
										inviteMax={s.inviteMax}
										setInviteMax={s.setInviteMax}
										inviteBusy={s.inviteBusy}
										onLoadInvite={s.loadInvite}
										onSaveInvite={s.onCreateInvite}
									/>

									<GroupSettingsAddMemberSection
										myRole={s.myRole}
										memberSearch={s.memberSearch}
										setMemberSearch={s.setMemberSearch}
										isSearchFetching={s.isSearchFetching}
										searchUsers={s.searchUsers}
										memberIds={s.memberIds}
										onAddMember={s.onAddMember}
									/>

									<GroupSettingsMembersSection
										details={details}
										myRole={s.myRole}
										myId={s.myId}
										chatId={chatId}
										onChatInfoRefresh={onChatInfoRefresh}
									/>

									<GroupSettingsOwnerActionsSection
										myRole={s.myRole}
										iAmMember={s.iAmMember}
										details={details}
										onDeleteGroup={s.onDeleteGroup}
										onLeave={s.onLeave}
										onJoinPublic={s.onJoinPublic}
									/>
								</div>
							)}
						</div>
					</motion.aside>
				</>
			)}
		</AnimatePresence>
	);
}
