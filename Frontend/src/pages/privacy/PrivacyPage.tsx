import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import {
	PRIVACY_POLICIES,
	type PrivacyPolicy,
	type PrivacyUpdatePayload,
	usePrivacySettingsQuery,
	useUnblockPersonMutation,
	useUpdatePrivacyMutation,
	BlockedUserRow,
} from '@/features/privacy';
import { Sidebar } from '@/widgets/sidebar/ui/Sidebar';
import { MobileBackToChatsHeader } from '@/widgets/sidebar/ui/MobileBackToChatsHeader';

function idsToText(ids: string[]): string {
	return ids.join('\n');
}

function textToIds(text: string): string[] {
	return text
		.split('\n')
		.map((s) => s.trim())
		.filter(Boolean);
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
	const [dmAllow, setDmAllow] = useState('');
	const [dmDeny, setDmDeny] = useState('');
	const [giAllow, setGiAllow] = useState('');
	const [giDeny, setGiDeny] = useState('');
	const [ppAllow, setPpAllow] = useState('');
	const [ppDeny, setPpDeny] = useState('');

	useEffect(() => {
		if (!data) return;
		setDirectMessagesPolicy(data.directMessagesPolicy);
		setGroupInvitesPolicy(data.groupInvitesPolicy);
		setProfilePhotosPolicy(data.profilePhotosPolicy);
		setDmAllow(idsToText(data.directMessagesAllowList));
		setDmDeny(idsToText(data.directMessagesDenyList));
		setGiAllow(idsToText(data.groupInvitesAllowList));
		setGiDeny(idsToText(data.groupInvitesDenyList));
		setPpAllow(idsToText(data.profilePhotosAllowList));
		setPpDeny(idsToText(data.profilePhotosDenyList));
	}, [data]);

	const payload: PrivacyUpdatePayload | null = useMemo(() => {
		if (!data) return null;
		return {
			directMessagesPolicy,
			groupInvitesPolicy,
			profilePhotosPolicy,
			directMessagesAllowList: textToIds(dmAllow),
			directMessagesDenyList: textToIds(dmDeny),
			groupInvitesAllowList: textToIds(giAllow),
			groupInvitesDenyList: textToIds(giDeny),
			profilePhotosAllowList: textToIds(ppAllow),
			profilePhotosDenyList: textToIds(ppDeny),
		};
	}, [
		data,
		directMessagesPolicy,
		groupInvitesPolicy,
		profilePhotosPolicy,
		dmAllow,
		dmDeny,
		giAllow,
		giDeny,
		ppAllow,
		ppDeny,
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

	const listArea = (
		id: string,
		label: string,
		hint: string,
		value: string,
		onChange: (v: string) => void,
	) => (
		<label className="flex flex-col gap-1.5" htmlFor={id}>
			<span className="text-xs font-medium text-slate-600 dark:text-slate-400">{label}</span>
			<span className="text-[11px] leading-snug text-slate-500 dark:text-slate-500">{hint}</span>
			<textarea
				id={id}
				value={value}
				onChange={(e) => onChange(e.target.value)}
				rows={4}
				className="resize-y rounded-xl border border-slate-200/90 bg-slate-50/80 px-3 py-2 font-mono text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-sky-500/60 focus:ring-2 focus:ring-sky-500/15 dark:border-slate-600/50 dark:bg-slate-950/50 dark:text-slate-200 dark:placeholder:text-slate-600"
				placeholder={t('privacy.listsPlaceholder')}
			/>
		</label>
	);

	const sectionCard = (
		title: string,
		policyField: PolicyField,
		allow: string,
		setAllow: (s: string) => void,
		deny: string,
		setDeny: (s: string) => void,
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
		const prefix =
			policyField === 'directMessagesPolicy' ? 'dm' : policyField === 'groupInvitesPolicy' ? 'gi' : 'pp';

		return (
			<section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-700/60 dark:bg-slate-900/50 dark:shadow-lg dark:shadow-black/10">
				<h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
				<div className="flex flex-col gap-4">
					{policySelect(policy, setPolicy, t('privacy.policyLabel'))}
					{listArea(
						`${prefix}-allow`,
						t('privacy.allowList'),
						t('privacy.allowListHint'),
						allow,
						setAllow,
					)}
					{listArea(`${prefix}-deny`, t('privacy.denyList'), t('privacy.denyListHint'), deny, setDeny)}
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
						</header>

						{isLoading && <p className="text-slate-500 dark:text-slate-400">{t('privacy.loading')}</p>}
						{isError && <p className="text-rose-600 dark:text-rose-400">{t('privacy.loadError')}</p>}

						{data && (
							<>
								{sectionCard(
									t('privacy.sectionDirect'),
									'directMessagesPolicy',
									dmAllow,
									setDmAllow,
									dmDeny,
									setDmDeny,
								)}
								{sectionCard(
									t('privacy.sectionGroups'),
									'groupInvitesPolicy',
									giAllow,
									setGiAllow,
									giDeny,
									setGiDeny,
								)}
								{sectionCard(
									t('privacy.sectionPhotos'),
									'profilePhotosPolicy',
									ppAllow,
									setPpAllow,
									ppDeny,
									setPpDeny,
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
