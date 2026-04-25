import { useCallback, useEffect, useMemo, useState } from 'react';
import { useUnit } from 'effector-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import type { GroupDetails, GroupMember, GroupMemberRole } from '@/entities/group';
import {
	addGroupMember,
	deleteGroup,
	getGroupInvites,
	leaveGroup,
	removeGroupMember,
	setGroupMemberRole,
	updateGroup,
	upsertGroupInvite,
	joinPublicGroup,
} from '@/entities/group';
import { $auth } from '@/features/auth/model/auth';
import { loadChatInfo } from '@/features/chat/model/chatInfo';
import { chatsRefreshed } from '@/entities/chat/model/store';
import { useSearchResults } from '@/features/search/model/search';
import { usePerson } from '@/entities/person/model/usePerson';
import { formatPersonName } from '@/shared/lib/formatPersonName';
import { Button } from '@/shared/ui/Button/Button';
import { router } from '@/app/providers/router.instance';
import {
	canEditGroupMeta,
	canManageInviteLinks,
	canRemoveMember,
	canManageMembers,
	findMember,
	getAssignableRoles,
} from '../model/permissions';

interface GroupSettingsPanelProps {
	chatId: string;
	details: GroupDetails | null;
	isOpen: boolean;
	onClose: () => void;
}

function MemberRow({
	member,
	actorRole,
	myId,
	chatId,
	onAfterAction,
}: {
	member: GroupMember;
	actorRole: GroupMemberRole | null;
	myId: string;
	chatId: string;
	onAfterAction: () => void;
}) {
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

	const reload = useUnit(loadChatInfo);

	const refresh = useCallback(async () => {
		await reload({ chatId, isGroup: true });
		onAfterAction();
	}, [reload, chatId, onAfterAction]);

	const onRoleChange = async (next: GroupMemberRole) => {
		if (next === member.role) return;
		setBusy(true);
		try {
			await setGroupMemberRole(chatId, member.personId, next);
			toast.success(t('groupSettings.roleUpdated'));
			await refresh();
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
			await refresh();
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
						className="rounded-lg border border-[#e4e4e4] bg-[#f7f8fa] px-2 py-1 text-xs text-slate-900 outline-none focus:border-[#3390ec] focus:ring-1 focus:ring-[#3390ec]/30 dark:border-slate-500 dark:bg-slate-900/80 dark:text-slate-100"
					>
						{roleOptions.map((r) => (
							<option key={r} value={r}>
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

export function GroupSettingsPanel({ chatId, details, isOpen, onClose }: GroupSettingsPanelProps) {
	const { t } = useTranslation();
	const auth = useUnit($auth);
	const reload = useUnit(loadChatInfo);
	const myId = auth?.personId ?? '';

	const myRole = useMemo(
		() => (details ? findMember(details.personIds, myId)?.role ?? null : null),
		[details, myId]
	);

	const [memberSearch, setMemberSearch] = useState('');
	const { data: searchData, isFetching } = useSearchResults(memberSearch.trim());
	const searchUsers = useMemo(() => searchData?.data.search.user ?? [], [searchData]);

	const [inviteExpires, setInviteExpires] = useState('');
	const [inviteMax, setInviteMax] = useState('');
	const [inviteBusy, setInviteBusy] = useState(false);
	const [invitePreview, setInvitePreview] = useState<{
		inviteUrl: string;
		expiresUrl: string;
		maxPersonUrl: number;
		currentPersonUrl: number;
	} | null>(null);

	const [editTitle, setEditTitle] = useState('');
	const [editDescription, setEditDescription] = useState('');
	const [editReadOld, setEditReadOld] = useState(true);
	const [editType, setEditType] = useState<'Pri' | 'Pub'>('Pri');
	const [saveBusy, setSaveBusy] = useState(false);

	const isPublicGroup = details?.typeGroup === 'Pub';

	const refresh = useCallback(async () => {
		await reload({ chatId, isGroup: true });
		chatsRefreshed();
	}, [reload, chatId]);

	const loadInvite = useCallback(async () => {
		if (!canManageInviteLinks(myRole)) return;
		setInviteBusy(true);
		try {
			const inv = await getGroupInvites(chatId);
			setInvitePreview(inv);
		} catch {
			setInvitePreview(null);
		} finally {
			setInviteBusy(false);
		}
	}, [chatId, myRole]);

	useEffect(() => {
		if (!isOpen || !details) return;
		setEditTitle(details.title);
		setEditDescription(details.description ?? '');
		setEditReadOld(details.iCanReadIsOldMessage ?? true);
		setEditType(details.typeGroup ?? 'Pri');
		const r = findMember(details.personIds, myId)?.role;
		if (r === 'Owner' || r === 'Admin') {
			void getGroupInvites(chatId).then(setInvitePreview).catch(() => setInvitePreview(null));
		}
	}, [isOpen, details, chatId, myId]);

	const onSaveMeta = async () => {
		if (!details || !canEditGroupMeta(myRole)) return;
		setSaveBusy(true);
		try {
			const payload: Parameters<typeof updateGroup>[1] = {
				title: editTitle.trim(),
				description: editDescription.trim(),
				iCanReadIsOldMessage: editReadOld,
			};
			if (!isPublicGroup && editType === 'Pub') {
				payload.typeGroup = 'Pub';
			}
			await updateGroup(chatId, payload);
			toast.success(t('groupSettings.saved'));
			await refresh();
		} catch (e: unknown) {
			const msg =
				(e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
				t('groupSettings.actionFailed');
			toast.error(msg);
		} finally {
			setSaveBusy(false);
		}
	};

	const onCreateInvite = async () => {
		setInviteBusy(true);
		try {
			const body: { expiresUrl?: string; maxPersonUrl?: number } = {};
			if (inviteExpires) {
				const d = new Date(inviteExpires);
				if (!Number.isNaN(d.getTime())) body.expiresUrl = d.toISOString();
			}
			if (inviteMax.trim() !== '') {
				const n = Number(inviteMax);
				if (!Number.isNaN(n)) body.maxPersonUrl = n;
			}
			const inv = await upsertGroupInvite(chatId, body);
			setInvitePreview(inv);
			toast.success(t('groupSettings.inviteUpdated'));
			await refresh();
		} catch (e: unknown) {
			const msg =
				(e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
				t('groupSettings.actionFailed');
			toast.error(msg);
		} finally {
			setInviteBusy(false);
		}
	};

	const onAddMember = async (personId: string) => {
		try {
			await addGroupMember(chatId, personId);
			toast.success(t('groupSettings.memberAdded'));
			setMemberSearch('');
			await refresh();
		} catch (e: unknown) {
			const msg =
				(e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
				t('groupSettings.actionFailed');
			toast.error(msg);
		}
	};

	const onLeave = async () => {
		try {
			await leaveGroup(chatId);
			toast.success(t('groupSettings.left'));
			onClose();
			chatsRefreshed();
			router.navigate({ to: '/', search: {} });
		} catch (e: unknown) {
			const msg =
				(e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
				t('groupSettings.actionFailed');
			toast.error(msg);
		}
	};

	const onJoinPublic = async () => {
		try {
			await joinPublicGroup(chatId);
			toast.success(t('groupSettings.joined'));
			await refresh();
		} catch (e: unknown) {
			const msg =
				(e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
				t('groupSettings.actionFailed');
			toast.error(msg);
		}
	};

	const onDeleteGroup = async () => {
		if (!window.confirm(t('groupSettings.confirmDelete'))) return;
		try {
			await deleteGroup(chatId);
			toast.success(t('groupSettings.deleted'));
			onClose();
			chatsRefreshed();
			router.navigate({ to: '/', search: {} });
		} catch (e: unknown) {
			const msg =
				(e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
				t('groupSettings.actionFailed');
			toast.error(msg);
		}
	};

	const memberIds = useMemo(() => new Set(details?.personIds.map((m) => m.personId) ?? []), [details]);
	const iAmMember = myId && memberIds.has(myId);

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
							<h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">{t('groupSettings.title')}</h2>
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
									{canEditGroupMeta(myRole) && (
										<section className="rounded-2xl border border-[#e4e4e4] bg-white p-4 shadow-sm dark:border-slate-600 dark:bg-slate-900/70">
											<h3 className="mb-3 text-[12px] font-semibold uppercase tracking-wide text-[#707579] dark:text-slate-400">
												{t('groupSettings.sectionGeneral')}
											</h3>
											<label className="mb-1 block text-xs font-medium text-[#707579] dark:text-slate-400">{t('groupCreate.titleLabel')}</label>
											<input
												value={editTitle}
												onChange={(e) => setEditTitle(e.target.value)}
												className="mb-2 w-full rounded-xl border border-[#e4e4e4] bg-[#f7f8fa] px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#3390ec] focus:bg-white focus:ring-2 focus:ring-[#3390ec]/15 dark:border-slate-600 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800 dark:focus:ring-[#3390ec]/20"
											/>
											<label className="mb-1 block text-xs font-medium text-[#707579] dark:text-slate-400">{t('settings.description')}</label>
											<textarea
												value={editDescription}
												onChange={(e) => setEditDescription(e.target.value)}
												rows={3}
												className="mb-2 w-full rounded-xl border border-[#e4e4e4] bg-[#f7f8fa] px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#3390ec] focus:bg-white focus:ring-2 focus:ring-[#3390ec]/15 dark:border-slate-600 dark:bg-slate-800/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-800 dark:focus:ring-[#3390ec]/20"
											/>
											<label className="mb-2 flex items-center gap-2 text-sm text-slate-800 dark:text-slate-200">
												<input
													type="checkbox"
													checked={editReadOld}
													onChange={(e) => setEditReadOld(e.target.checked)}
												/>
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
											<Button type="button" size="sm" onClick={onSaveMeta} disabled={saveBusy}>
												{saveBusy ? t('common.loading') : t('common.save')}
											</Button>
										</section>
									)}

									{canManageInviteLinks(myRole) && (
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
												<Button type="button" size="sm" variant="secondary" onClick={loadInvite} disabled={inviteBusy}>
													{t('groupSettings.loadInvite')}
												</Button>
												<Button type="button" size="sm" onClick={onCreateInvite} disabled={inviteBusy}>
													{t('groupSettings.saveInvite')}
												</Button>
											</div>
										</section>
									)}

									{canManageMembers(myRole) && (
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
												{isFetching && (
													<div className="p-2 text-xs text-[#707579] dark:text-slate-400">{t('common.loading')}</div>
												)}
												{!isFetching &&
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
									)}

									<section className="rounded-2xl border border-[#e4e4e4] bg-white p-4 shadow-sm dark:border-slate-600 dark:bg-slate-900/70">
										<h3 className="mb-3 text-[12px] font-semibold uppercase tracking-wide text-[#707579] dark:text-slate-400">
											{t('groupSettings.members')}
										</h3>
										{details.personIds.map((m) => (
											<MemberRow
												key={m.personId}
												member={m}
												actorRole={myRole}
												myId={myId}
												chatId={chatId}
												onAfterAction={refresh}
											/>
										))}
									</section>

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
								</div>
							)}
						</div>
					</motion.aside>
				</>
			)}
		</AnimatePresence>
	);
}
