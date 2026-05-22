import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import {
	PRIVACY_POLICIES,
	type PrivacyPolicy,
	type PrivacyUpdatePayload,
	privacyPairForPolicy,
	usePrivacySettingsQuery,
	useUnblockPersonMutation,
	useUpdatePrivacyMutation,
	BlockedUserRow,
	PrivacyUserPicker,
} from '@/features/privacy';
import { Sidebar } from '@/widgets/sidebar/ui/sidebar';
import { MobileBackToChatsHeader } from '@/widgets/sidebar/ui/mobileBackToChatsHeader';

function policyUsesAllowList(policy: PrivacyPolicy): boolean {
	return policy === 'AllowList';
}

function policyUsesDenyList(policy: PrivacyPolicy): boolean {
	return policy === 'Everyone' || policy === 'DenyList';
}

type PolicyField = 'directMessagesPolicy' | 'groupInvitesPolicy' | 'profilePhotosPolicy';

export function PrivacyPage() {
	const { t } = useTranslation();
	const { data, isLoading, isError } = usePrivacySettingsQuery();
	const updateMutation = useUpdatePrivacyMutation();
	const unblockMutation = useUnblockPersonMutation();

	const [directMessagesPolicy, setDirectMessagesPolicy] = useState<PrivacyPolicy>('Everyone');
	const [groupInvitesPolicy, setGroupInvitesPolicy] = useState<PrivacyPolicy>('Everyone');
	const [profilePhotosPolicy, setProfilePhotosPolicy] = useState<PrivacyPolicy>('Everyone');
	const [dmAllowIds, setDmAllowIds] = useState<string[]>([]);
	const [dmDenyIds, setDmDenyIds] = useState<string[]>([]);
	const [giAllowIds, setGiAllowIds] = useState<string[]>([]);
	const [giDenyIds, setGiDenyIds] = useState<string[]>([]);
	const [ppAllowIds, setPpAllowIds] = useState<string[]>([]);
	const [ppDenyIds, setPpDenyIds] = useState<string[]>([]);

	useEffect(() => {
		if (!data) return;
		setDirectMessagesPolicy(data.directMessagesPolicy);
		setGroupInvitesPolicy(data.groupInvitesPolicy);
		setProfilePhotosPolicy(data.profilePhotosPolicy);
		setDmAllowIds([...data.directMessagesAllowList]);
		setDmDenyIds([...data.directMessagesDenyList]);
		setGiAllowIds([...data.groupInvitesAllowList]);
		setGiDenyIds([...data.groupInvitesDenyList]);
		setPpAllowIds([...data.profilePhotosAllowList]);
		setPpDenyIds([...data.profilePhotosDenyList]);
	}, [data]);

	const payload: PrivacyUpdatePayload | null = useMemo(() => {
		if (!data) return null;
		const dm = privacyPairForPolicy(directMessagesPolicy, dmAllowIds, dmDenyIds);
		const gi = privacyPairForPolicy(groupInvitesPolicy, giAllowIds, giDenyIds);
		const pp = privacyPairForPolicy(profilePhotosPolicy, ppAllowIds, ppDenyIds);
		return {
			directMessagesPolicy,
			groupInvitesPolicy,
			profilePhotosPolicy,
			directMessagesAllowList: dm.allow,
			directMessagesDenyList: dm.deny,
			groupInvitesAllowList: gi.allow,
			groupInvitesDenyList: gi.deny,
			profilePhotosAllowList: pp.allow,
			profilePhotosDenyList: pp.deny,
		};
	}, [
		data,
		directMessagesPolicy,
		groupInvitesPolicy,
		profilePhotosPolicy,
		dmAllowIds,
		dmDenyIds,
		giAllowIds,
		giDenyIds,
		ppAllowIds,
		ppDenyIds,
	]);

	const handleSave = async () => {
		if (!payload) return;
		try {
			await updateMutation.mutateAsync(payload);
			toast.success(t('privacy.toasts.saved'));
		} catch {
			toast.error(t('privacy.toasts.saveFailed'));
		}
	};

	const handleUnblock = async (personId: string) => {
		try {
			await unblockMutation.mutateAsync(personId);
			toast.success(t('privacy.toasts.unblocked'));
		} catch {
			toast.error(t('privacy.toasts.actionFailed'));
		}
	};

	const policySelect = (value: PrivacyPolicy, onChange: (p: PrivacyPolicy) => void, label: string) => (
		<label className="flex flex-col gap-1.5">
			<span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
				{label}
			</span>
			<select
				value={value}
				onChange={(e) => onChange(e.target.value as PrivacyPolicy)}
				className="rounded-xl border border-slate-200/90 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-sky-500/70 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-600/60 dark:bg-slate-900/80 dark:text-slate-100 dark:focus:border-sky-500/60 dark:[color-scheme:dark]"
			>
				{PRIVACY_POLICIES.map((p) => (
					<option key={p} value={p} className="bg-white dark:bg-slate-900">
						{t(`privacy.policy.${p}`)}
					</option>
				))}
			</select>
		</label>
	);

	const sectionCard = (
		title: string,
		policyField: PolicyField,
		allowIds: string[],
		setAllowIds: (next: string[]) => void,
		denyIds: string[],
		setDenyIds: (next: string[]) => void,
	) => {
		const policy =
			policyField === 'directMessagesPolicy'
				? directMessagesPolicy
				: policyField === 'groupInvitesPolicy'
					? groupInvitesPolicy
					: profilePhotosPolicy;
		const setPolicy =
			policyField === 'directMessagesPolicy'
				? setDirectMessagesPolicy
				: policyField === 'groupInvitesPolicy'
					? setGroupInvitesPolicy
					: setProfilePhotosPolicy;
		const showAllow = policyUsesAllowList(policy);
		const showDeny = policyUsesDenyList(policy);
		const nobody = policy === 'Nobody';

		return (
			<section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-700/60 dark:bg-slate-900/50 dark:shadow-lg dark:shadow-black/10">
				<h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
				<div className="flex flex-col gap-4">
					{policySelect(policy, setPolicy, t('privacy.policyLabel'))}
					{nobody ? (
						<p className="text-sm text-slate-600 dark:text-slate-400">{t('privacy.listsNotUsedNobody')}</p>
					) : (
						<>
							{showAllow ? (
								<div className="flex flex-col gap-1.5">
									<span className="text-xs font-medium text-slate-600 dark:text-slate-400">
										{t('privacy.allowList')}
									</span>
									<span className="text-[11px] leading-snug text-slate-500 dark:text-slate-500">
										{t('privacy.allowListHint')}
									</span>
									<PrivacyUserPicker value={allowIds} onChange={setAllowIds} />
								</div>
							) : null}
							{showDeny ? (
								<div className="flex flex-col gap-1.5">
									<span className="text-xs font-medium text-slate-600 dark:text-slate-400">
										{t('privacy.denyList')}
									</span>
									<span className="text-[11px] leading-snug text-slate-500 dark:text-slate-500">
										{t('privacy.denyListHint')}
									</span>
									<PrivacyUserPicker value={denyIds} onChange={setDenyIds} />
								</div>
							) : null}
						</>
					)}
				</div>
			</section>
		);
	};

	return (
		<div className="flex h-[100dvh] min-h-0 w-full max-w-full flex-col overflow-hidden md:flex-row">
			<div className="hidden h-full min-h-0 w-full shrink-0 overflow-hidden border-slate-200/70 dark:border-slate-700/50 md:flex md:w-[350px] md:shrink-0 md:border-r">
				<Sidebar />
			</div>

			<div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
				<MobileBackToChatsHeader />
				<div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden bg-gradient-to-b from-slate-50 via-slate-100 to-slate-100 px-3 py-4 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900 sm:px-4 sm:py-6">
					<div className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-5">
						<header className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-700/60 dark:bg-slate-900/70">
							<h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100 sm:text-xl">
								{t('privacy.title')}
							</h1>
							<p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
								{t('privacy.intro')}
							</p>
							<p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-500">
								{t('privacy.apiHint')}
							</p>
						</header>

						{isLoading && <p className="text-slate-500 dark:text-slate-400">{t('privacy.loading')}</p>}
						{isError && <p className="text-rose-600 dark:text-rose-400">{t('privacy.loadError')}</p>}

						{data && (
							<>
								{sectionCard(
									t('privacy.sectionDirect'),
									'directMessagesPolicy',
									dmAllowIds,
									setDmAllowIds,
									dmDenyIds,
									setDmDenyIds,
								)}
								{sectionCard(
									t('privacy.sectionGroups'),
									'groupInvitesPolicy',
									giAllowIds,
									setGiAllowIds,
									giDenyIds,
									setGiDenyIds,
								)}
								{sectionCard(
									t('privacy.sectionPhotos'),
									'profilePhotosPolicy',
									ppAllowIds,
									setPpAllowIds,
									ppDenyIds,
									setPpDenyIds,
								)}

								<section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-700/60 dark:bg-slate-900/50">
									<h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
										{t('privacy.blockedTitle')}
									</h2>
									<p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
										{t('privacy.blockedListHint')}
									</p>
									{data.blockedUsers.length === 0 ? (
										<p className="mt-4 text-sm text-slate-500 dark:text-slate-500">{t('privacy.blockedEmpty')}</p>
									) : (
										<ul className="mt-4 flex flex-col gap-3">
											{data.blockedUsers.map((id) => (
												<BlockedUserRow
													key={id}
													personId={id}
													onUnblock={() => void handleUnblock(id)}
													unblockDisabled={unblockMutation.isPending}
												/>
											))}
										</ul>
									)}
								</section>

								<div className="flex justify-end pb-8">
									<button
										type="button"
										onClick={() => void handleSave()}
										disabled={updateMutation.isPending || !payload}
										className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-sky-900/15 transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50 dark:shadow-sky-900/30"
									>
										{t('common.save')}
									</button>
								</div>
							</>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}
