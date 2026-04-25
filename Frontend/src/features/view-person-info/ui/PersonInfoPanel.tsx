import { useEffect } from 'react';
import { useUnit } from 'effector-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { usePerson } from '../../../entities/person/model/usePerson';
import { closePersonInfo, $openedPersonId } from '../model/view-person-store';
import { fetchPersonProfileFx, fetchPersonImagesFx } from '@/entities/person/api/personApi';
import { $personProfiles, $personImages } from '@/entities/person/model/store';
import { formatPersonName } from '@/shared/lib/formatPersonName';

export function PersonInfoPanel() {
	const { t } = useTranslation();
	const [personId, close] = useUnit([$openedPersonId, closePersonInfo]);
	const person = usePerson(personId);
	const [personProfiles, personImagesMap] = useUnit([$personProfiles, $personImages]);
	const profile = personId ? personProfiles[personId] : undefined;
	const photos = personId ? personImagesMap[personId] : undefined;

	useEffect(() => {
		if (!personId) return;
		if (!profile) fetchPersonProfileFx(personId);
		if (!photos) fetchPersonImagesFx(personId);
	}, [personId, profile, photos]);

	const displayName = formatPersonName(profile ?? person, '');
	const avatarUrl =
		profile?.images?.[0]?.url ??
		photos?.[0]?.url ??
		person?.image?.url ??
		(displayName
			? `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=E9EEF5&color=1D4ED8`
			: undefined);
	const displayTag = profile?.tag ? profile.tag : null;
	const displayDescription = profile?.description?.trim() || null;
	const gallery = photos?.length ? photos : profile?.images ?? [];

	return (
		<AnimatePresence>
			{personId && (
				<>
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[1px]"
						onClick={close}
					/>
					<motion.div
						initial={{ x: '100%' }}
						animate={{ x: 0 }}
						exit={{ x: '100%' }}
						transition={{ type: 'spring', stiffness: 300, damping: 30 }}
						className="fixed right-0 top-0 z-50 flex h-full w-full max-w-full min-w-0 flex-col border-l border-slate-200/70 bg-gradient-to-b from-slate-50 to-slate-100 shadow-2xl sm:max-w-[min(100vw,370px)]"
					>
						<div className="flex items-center justify-between border-b border-slate-200/80 bg-white/80 px-5 py-4 backdrop-blur">
							<h2 className="text-lg font-semibold text-slate-800">{t('personInfo.title')}</h2>
							<button
								type="button"
								onClick={close}
								className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-2xl leading-none text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
								aria-label={t('common.close')}
							>
								&times;
							</button>
						</div>

						{person || profile ? (
							<div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
								<div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm">
									<div className="flex flex-col items-center gap-3">
										{avatarUrl ? (
											<img
												src={avatarUrl}
												alt={displayName}
												className="h-24 w-24 rounded-full object-cover ring-2 ring-slate-100"
											/>
										) : (
											<div className="h-24 w-24 rounded-full bg-gray-300" />
										)}
										<p className="text-base font-semibold text-slate-900">{displayName}</p>
										{displayTag && <p className="text-sm text-slate-500">{displayTag}</p>}
									</div>
								</div>

								{displayDescription && (
									<div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm">
										<p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">
											{t('personInfo.aboutUser')}
										</p>
										<p className="text-sm leading-relaxed text-slate-800">{displayDescription}</p>
									</div>
								)}

								{gallery.length > 0 && (
									<div className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm">
										<p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
											{t('personInfo.photos')}
										</p>
										<div className="grid grid-cols-3 gap-2">
											{gallery.map((image) => (
												<img
													key={image.imageId}
													src={image.url}
													alt=""
													className="h-24 w-full rounded-lg object-cover transition hover:scale-[1.02]"
												/>
											))}
										</div>
									</div>
								)}
							</div>
						) : (
							<div className="p-5 text-slate-500">{t('personInfo.loading')}</div>
						)}
					</motion.div>
				</>
			)}
		</AnimatePresence>
	);
}
