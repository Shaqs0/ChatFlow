import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { usePinnedMessagesQuery } from '../model/usePinnedMessagesQuery';
import { ChevronDownIcon, CloseIcon, PinIcon } from '@/shared/ui/icons/actionIcons';

type Props = {
	chatId: string;
	isSecretChat?: boolean;
	privateKeyUnlocked?: boolean;
	deviceId?: string;
};

export function PinnedMessagesPanel({
	chatId,
	isSecretChat = false,
	privateKeyUnlocked = false,
	deviceId,
}: Props) {
	const { t } = useTranslation();
	const { data: pinned } = usePinnedMessagesQuery(chatId, {
		isSecret: isSecretChat,
		privateKeyUnlocked,
		deviceId,
	});
	const [open, setOpen] = useState(false);

	const visibleCount = pinned?.count ?? 0;
	const first = pinned?.messages?.[0];

	const displayText = useMemo(() => {
		if (!first?.text) return t('pinned.fallbackMessage');
		if (isSecretChat && !privateKeyUnlocked) return t('pinned.encryptedPreview');
		return first.text;
	}, [first?.text, isSecretChat, privateKeyUnlocked, t]);

	if (!visibleCount) return null;

	const displayLineFor = (text: string) => {
		if (isSecretChat && !privateKeyUnlocked) return t('pinned.encryptedPreview');
		return text;
	};

	return (
		<>
			<div
				className="flex cursor-pointer items-center gap-3 border-b border-gray-200/50 bg-white px-4 py-2.5 transition-colors hover:bg-gray-50 dark:border-slate-600/50 dark:bg-slate-950 dark:hover:bg-slate-900/65"
				onClick={() => setOpen(true)}
			>
				<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-500/10 dark:bg-blue-500/20">
					<PinIcon className="h-4 w-4 text-blue-500 dark:text-blue-400" />
				</div>

				<div className="flex min-w-0 flex-1 flex-col overflow-hidden">
					<div className="flex items-center gap-1.5">
						<span className="text-xs font-medium text-gray-600 dark:text-slate-400">
							{t('pinned.pinned')}
						</span>
						{visibleCount > 1 && (
							<span className="text-xs text-gray-500 dark:text-slate-500">
								· {visibleCount}
							</span>
						)}
					</div>
					<span className="truncate text-sm text-gray-900 dark:text-slate-100">
						{displayText}
					</span>
				</div>

				<ChevronDownIcon className="h-4 w-4 shrink-0 text-gray-400 dark:text-slate-500" />
			</div>

			<AnimatePresence>
				{open && (
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 backdrop-blur-sm"
						onClick={() => setOpen(false)}
					>
						<motion.div
							initial={{ y: 20, opacity: 0, scale: 0.95 }}
							animate={{ y: 0, opacity: 1, scale: 1 }}
							exit={{ y: 20, opacity: 0, scale: 0.95 }}
							transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
							className="max-h-[80vh] w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl dark:border dark:border-slate-600/60 dark:bg-slate-900"
							onClick={(e) => e.stopPropagation()}
						>
							<div className="flex items-center justify-between border-b border-gray-200 bg-gray-50/50 px-5 py-4 dark:border-slate-600 dark:bg-slate-800/80">
								<div className="flex items-center gap-3">
									<div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-500/10 dark:bg-blue-500/20">
										<PinIcon className="h-5 w-5 text-blue-500 dark:text-blue-400" />
									</div>
									<h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100">
										{t('pinned.title')}
									</h2>
									{visibleCount > 1 && (
										<span className="rounded-full bg-blue-500/10 px-2 py-0.5 text-xs font-medium text-blue-600 dark:bg-blue-500/20 dark:text-blue-300">
											{visibleCount}
										</span>
									)}
								</div>
								<button
									onClick={() => setOpen(false)}
									className="rounded-full p-1.5 text-gray-400 transition-colors hover:bg-gray-200 hover:text-gray-600 dark:hover:bg-slate-700 dark:hover:text-slate-200"
								>
									<CloseIcon className="h-5 w-5" />
								</button>
							</div>

							<div className="overflow-y-auto p-4" style={{ maxHeight: 'calc(80vh - 80px)' }}>
								<div className="flex flex-col gap-2">
									{(pinned?.messages ?? []).map((msg, index) => (
										<div
											key={msg.messageId}
											className="group rounded-lg border border-gray-200 bg-white p-3.5 transition-all hover:border-blue-300 hover:bg-blue-50/30 dark:border-slate-600 dark:bg-slate-800/60 dark:hover:border-blue-500/40 dark:hover:bg-slate-800"
										>
											<div className="mb-1.5 flex items-center gap-2">
												<span className="text-xs font-medium text-gray-500 dark:text-slate-400">
													#{index + 1}
												</span>
												<div className="h-1 w-1 rounded-full bg-gray-300 dark:bg-slate-500" />
												<span className="text-xs text-gray-400 dark:text-slate-500">
													{t('pinned.pinned')}
												</span>
											</div>
											<p className="line-clamp-4 text-sm leading-relaxed text-gray-900 dark:text-slate-100">
												{displayLineFor(msg.text)}
											</p>
										</div>
									))}
								</div>
							</div>
						</motion.div>
					</motion.div>
				)}
			</AnimatePresence>
		</>
	);
}
