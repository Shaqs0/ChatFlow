import { useState, useEffect } from 'react';
import { useUnit } from 'effector-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { $auth } from '@/features/auth/model/auth';
import {
	useBlockPersonMutation,
	useDirectMessageStatusQuery,
	usePrivacySettingsQuery,
	useUnblockPersonMutation,
} from '@/features/privacy';
import { useOtherPersonData } from '@/entities/person/model/useOtherPersonData';
import { closePersonInfo, $openedPersonId } from '../model/view-person-store';
import { formatPersonName } from '@/shared/lib/formatPersonName';
import { UserReportModal } from '@/features/report-user/ui/UserReportModal';

export function PersonInfoPanel() {
	const { t } = useTranslation();
	const [reportOpen, setReportOpen] = useState(false);
	const [personId, close, auth] = useUnit([$openedPersonId, closePersonInfo, $auth]);
	const { fullQuery, imagesQuery } = useOtherPersonData(personId);
	const privacyQuery = usePrivacySettingsQuery({ enabled: Boolean(personId) });
	const blockMutation = useBlockPersonMutation();
	const unblockMutation = useUnblockPersonMutation();

	const isSelf = Boolean(personId && auth?.personId === personId);
	const dmStatusQuery = useDirectMessageStatusQuery(!isSelf ? personId : null);

	const profile = fullQuery.data;
	const photos = imagesQuery.data;
	const isInitialLoading = Boolean(personId) && !profile && fullQuery.isPending && !fullQuery.isError;

	const displayName = formatPersonName(profile, '');
	const avatarUrl =
		profile?.images?.[0]?.url ??
		photos?.[0]?.url ??
		(displayName
			? `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=E9EEF5&color=1D4ED8`
			: undefined);
	const displayTag = profile?.tag ? profile.tag : null;
	const displayDescription = profile?.description?.trim() || null;
	const gallery = photos?.length ? photos : profile?.images ?? [];

	const blockedUsers = privacyQuery.data?.blockedUsers ?? [];
	const isBlockedByMeList = Boolean(personId && blockedUsers.includes(personId));
	const dm = dmStatusQuery.data;
	const isBlockedByMe = isBlockedByMeList || Boolean(dm?.isBlockedByMe);

	useEffect(() => {
		setReportOpen(false);
	}, [personId]);

	const handleBlock = async () => {
		if (!personId) return;
		try {
			await blockMutation.mutateAsync(personId);
			toast.success(t('personInfo.blockedToast'));
		} catch {
			toast.error(t('personInfo.blockActionFailed'));
		}
	};

	const handleUnblock = async () => {
		if (!personId) return;
		try {
			await unblockMutation.mutateAsync(personId);
			toast.success(t('personInfo.unblockedToast'));
		} catch {
			toast.error(t('personInfo.blockActionFailed'));
		}
	};

	return (
		<AnimatePresence>
			{personId && (
				<>
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[1px] dark:bg-black/50"
						onClick={close}
					/>
					<motion.div
						initial={{ x: '100%' }}
						animate={{ x: 0 }}
						exit={{ x: '100%' }}
						transition={{ type: 'spring', stiffness: 300, damping: 30 }}
						className="fixed right-0 top-0 z-50 flex h-[100dvh] max-h-[100dvh] w-full max-w-full min-w-0 flex-col border-l border-slate-200/80 bg-gradient-to-b from-slate-50 to-slate-100 shadow-2xl dark:border-slate-700/60 dark:from-slate-950 dark:to-slate-900 sm:max-w-[min(100vw,370px)]"
					>
						<div className="flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-5 py-4 pt-[max(1rem,env(safe-area-inset-top))] backdrop-blur dark:border-slate-700/50 dark:bg-slate-900/90">
							<h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{t('personInfo.title')}</h2>
							<button
								type="button"
								onClick={close}
								className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-2xl leading-none text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
								aria-label={t('common.close')}
							>
								&times;
							</button>
						</div>

						{isInitialLoading ? (
							<div className="p-5 text-slate-500 dark:text-slate-400">{t('personInfo.loading')}</div>
						) : fullQuery.isError ? (
							<div className="p-5 text-rose-600 dark:text-rose-400">{t('personInfo.loadError')}</div>
						) : profile ? (
							<div className="flex flex-1 flex-col gap-4 overflow-y-auto overflow-x-hidden p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
								{!isSelf && dmStatusQuery.isFetched && dm && (
									<>
										{dm.hasBlockedMe && (
											<div className="rounded-2xl border border-amber-200/90 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-500/35 dark:bg-amber-950/40 dark:text-amber-100/95">
												{t('personInfo.dmPeerBlockedYou')}
											</div>
										)}
										{(dm.isBlockedByMe || isBlockedByMeList) && (
											<div className="rounded-2xl border border-slate-200/90 bg-slate-100/90 px-4 py-3 text-sm text-slate-800 dark:border-slate-600/50 dark:bg-slate-800/50 dark:text-slate-200">
												{t('personInfo.dmYouBlockedPeer')}
											</div>
										)}
									</>
								)}

								<div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-700/50 dark:bg-slate-900/60 dark:shadow-md">
									<div className="flex flex-col items-center gap-3">
										{avatarUrl ? (
											<img
												src={avatarUrl}
												alt={displayName}
												className="h-24 w-24 rounded-full object-cover ring-2 ring-slate-100 dark:ring-slate-700"
											/>
										) : (
											<div className="h-24 w-24 rounded-full bg-slate-200 dark:bg-slate-700" />
										)}
										<p className="text-base font-semibold text-slate-900 dark:text-slate-100">{displayName}</p>
										{displayTag && <p className="text-sm text-slate-500 dark:text-slate-400">{displayTag}</p>}
									</div>
								</div>

								{!isSelf && (
									<div className="flex flex-col gap-2">
										<button
											type="button"
											onClick={() => setReportOpen(true)}
											className="w-full rounded-xl border border-amber-200/90 bg-amber-50/90 py-2.5 text-sm font-medium text-amber-950 transition hover:bg-amber-100/90 dark:border-amber-500/35 dark:bg-amber-950/40 dark:text-amber-100 dark:hover:bg-amber-900/55"
										>
											{t('personInfo.reportUser')}
										</button>
										{isBlockedByMe ? (
											<button
												type="button"
												onClick={() => void handleUnblock()}
												disabled={unblockMutation.isPending}
												className="w-full rounded-xl border border-slate-200/90 bg-white py-2.5 text-sm font-medium text-slate-800 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600/60 dark:bg-slate-800/80 dark:text-slate-100 dark:hover:bg-slate-700"
											>
												{t('personInfo.unblockUser')}
											</button>
										) : (
											<button
												type="button"
												onClick={() => void handleBlock()}
												disabled={blockMutation.isPending}
												className="w-full rounded-xl border border-rose-200/90 bg-rose-50 py-2.5 text-sm font-medium text-rose-800 transition hover:bg-rose-100/90 disabled:opacity-50 dark:border-rose-500/40 dark:bg-rose-950/50 dark:text-rose-100 dark:hover:bg-rose-900/60"
											>
												{t('personInfo.blockUser')}
											</button>
										)}
									</div>
								)}

								{displayDescription && (
									<div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-700/50 dark:bg-slate-900/60 dark:shadow-md">
										<p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-500">
											{t('personInfo.aboutUser')}
										</p>
										<p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">{displayDescription}</p>
									</div>
								)}

								{gallery.length > 0 && (
									<div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-700/50 dark:bg-slate-900/60 dark:shadow-md">
										<p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-500">
											{t('personInfo.photos')}
										</p>
										<div className="grid grid-cols-3 gap-2">
											{gallery.map((image) => (
												<img
													key={image.imageId}
													src={image.url}
													alt=""
													className="h-24 w-full rounded-lg object-cover transition hover:opacity-90"
												/>
											))}
										</div>
									</div>
								)}
							</div>
						) : (
							<div className="p-5 text-slate-500 dark:text-slate-400">{t('personInfo.loading')}</div>
						)}
					</motion.div>
					{personId && !isSelf ? (
						<UserReportModal
							open={reportOpen}
							onClose={() => setReportOpen(false)}
							targetPersonId={personId}
						/>
					) : null}
				</>
			)}
		</AnimatePresence>
	);
}
