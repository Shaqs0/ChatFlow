import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { createUserReport } from '@/entities/api/userReports';

const REASON_VALUES = ['spam', 'harassment', 'scam_or_fake', 'inappropriate', 'other'] as const;

type ReasonValue = (typeof REASON_VALUES)[number];

type Props = {
	open: boolean;
	onClose: () => void;
	targetPersonId: string;
	chatId?: string;
	messageId?: string;
	/** Если из меню сообщения — другой заголовок */
	fromMessage?: boolean;
};

export function UserReportModal({ open, onClose, targetPersonId, chatId, messageId, fromMessage }: Props) {
	const { t } = useTranslation();
	const [reason, setReason] = useState<ReasonValue>('spam');
	const [details, setDetails] = useState('');
	const [submitting, setSubmitting] = useState(false);

	useEffect(() => {
		if (!open) return;
		setReason('spam');
		setDetails('');
	}, [open, targetPersonId]);

	const title = fromMessage ? t('userReport.titleFromMessage') : t('userReport.title');

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!targetPersonId.trim()) return;
		const label = t(`userReport.reason.${reason}`).trim();
		setSubmitting(true);
		try {
			await createUserReport({
				targetPersonId: targetPersonId.trim(),
				reason: label.slice(0, 200),
				text: details.trim() || undefined,
				chatId: chatId?.trim() || undefined,
				messageId: messageId?.trim() || undefined,
			});
			toast.success(t('userReport.successToast'));
			onClose();
		} catch (err: unknown) {
			const msg =
				err && typeof err === 'object' && 'response' in err
					? String((err as { response?: { data?: { message?: string } } }).response?.data?.message ?? '')
					: '';
			toast.error(msg || t('userReport.errorToast'));
		} finally {
			setSubmitting(false);
		}
	};

	if (typeof document === 'undefined') return null;

	return createPortal(
		<AnimatePresence>
			{open ? (
				<>
					<motion.div
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm"
						onClick={onClose}
						aria-hidden
					/>
					<motion.div
						role="dialog"
						aria-modal="true"
						aria-labelledby="user-report-title"
						initial={{ opacity: 0, y: 12, scale: 0.98 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: 12, scale: 0.98 }}
						transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
						className="fixed left-1/2 top-1/2 z-[61] w-[min(calc(100vw-2rem),24rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xl dark:border-slate-600/60 dark:bg-slate-900"
						onClick={(e) => e.stopPropagation()}
					>
						<h2 id="user-report-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
							{title}
						</h2>
						<form onSubmit={(e) => void handleSubmit(e)} className="mt-4 flex flex-col gap-3">
							<label className="flex flex-col gap-1.5 text-sm">
								<span className="font-medium text-slate-700 dark:text-slate-300">{t('userReport.reasonLabel')}</span>
								<select
									value={reason}
									onChange={(e) => setReason(e.target.value as ReasonValue)}
									className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
								>
									{REASON_VALUES.map((r) => (
										<option key={r} value={r}>
											{t(`userReport.reason.${r}`)}
										</option>
									))}
								</select>
							</label>
							<label className="flex flex-col gap-1.5 text-sm">
								<span className="font-medium text-slate-700 dark:text-slate-300">{t('userReport.detailsLabel')}</span>
								<textarea
									value={details}
									onChange={(e) => setDetails(e.target.value)}
									rows={4}
									maxLength={4000}
									placeholder={t('userReport.detailsPlaceholder')}
									className="resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
								/>
							</label>
							<div className="mt-2 flex gap-2">
								<button
									type="button"
									onClick={onClose}
									className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-800 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
								>
									{t('userReport.cancel')}
								</button>
								<button
									type="submit"
									disabled={submitting}
									className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-rose-600 dark:hover:bg-rose-500"
								>
									{submitting ? t('common.loading') : t('userReport.submit')}
								</button>
							</div>
						</form>
					</motion.div>
				</>
			) : null}
		</AnimatePresence>,
		document.body,
	);
}
