import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { createSupportTicket, type SupportTicketKind } from '@/entities/api/supportTickets';

export function SupportTicketSection() {
	const { t } = useTranslation();
	const [kind, setKind] = useState<SupportTicketKind>(1);
	const [subject, setSubject] = useState('');
	const [text, setText] = useState('');
	const [submitting, setSubmitting] = useState(false);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		const s = subject.trim();
		const tx = text.trim();
		if (!s) {
			toast.error(t('supportTicket.subjectRequired'));
			return;
		}
		if (!tx) {
			toast.error(t('supportTicket.textRequired'));
			return;
		}
		if (s.length > 200) {
			toast.error(t('supportTicket.subjectTooLong'));
			return;
		}
		if (tx.length > 8000) {
			toast.error(t('supportTicket.textTooLong'));
			return;
		}
		setSubmitting(true);
		try {
			await createSupportTicket({ kind, subject: s, text: tx });
			toast.success(t('supportTicket.successToast'));
			setSubject('');
			setText('');
			setKind(1);
		} catch (err: unknown) {
			const msg =
				err && typeof err === 'object' && 'response' in err
					? String((err as { response?: { data?: { message?: string } } }).response?.data?.message ?? '')
					: '';
			toast.error(msg || t('supportTicket.errorToast'));
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-600/50 dark:bg-slate-900/70">
			<h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{t('supportTicket.sectionTitle')}</h2>
			<p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{t('supportTicket.sectionHint')}</p>
			<form onSubmit={(e) => void handleSubmit(e)} className="mt-4 flex flex-col gap-3">
				<label className="flex flex-col gap-1.5 text-sm">
					<span className="font-medium text-slate-700 dark:text-slate-300">{t('supportTicket.kindLabel')}</span>
					<select
						value={kind}
						onChange={(e) => setKind(Number(e.target.value) as SupportTicketKind)}
						className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-sky-400"
					>
						<option value={0}>{t('supportTicket.kindForgotPassword')}</option>
						<option value={1}>{t('supportTicket.kindHelp')}</option>
						<option value={2}>{t('supportTicket.kindOther')}</option>
					</select>
				</label>
				<label className="flex flex-col gap-1.5 text-sm">
					<span className="font-medium text-slate-700 dark:text-slate-300">{t('supportTicket.subjectLabel')}</span>
					<input
						type="text"
						value={subject}
						onChange={(e) => setSubject(e.target.value)}
						maxLength={200}
						autoComplete="off"
						placeholder={t('supportTicket.subjectPlaceholder')}
						className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400"
					/>
				</label>
				<label className="flex flex-col gap-1.5 text-sm">
					<span className="font-medium text-slate-700 dark:text-slate-300">{t('supportTicket.textLabel')}</span>
					<textarea
						value={text}
						onChange={(e) => setText(e.target.value)}
						rows={6}
						maxLength={8000}
						placeholder={t('supportTicket.textPlaceholder')}
						className="resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-slate-900 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400"
					/>
				</label>
				<button
					type="submit"
					disabled={submitting}
					className="mt-1 w-full rounded-xl bg-sky-600 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:hover:bg-sky-400"
				>
					{submitting ? t('common.loading') : t('supportTicket.submit')}
				</button>
			</form>
		</section>
	);
}
