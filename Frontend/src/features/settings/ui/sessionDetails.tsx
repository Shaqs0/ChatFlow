import { useTranslation } from 'react-i18next';
import type { SessionInfo } from '@/features/settings/api/settingsApi';

type Props = {
	session: SessionInfo;
	formatDate?: (value: string) => string;
	compact?: boolean;
};

function Field({ label, value, stacked }: { label: string; value: string; stacked: boolean }) {
	const display = value.trim() || '—';
	if (stacked) {
		return (
			<div className="grid grid-cols-1 gap-0.5">
				<span className="text-slate-500 dark:text-slate-400">{label}</span>
				<span className="break-words text-slate-800 dark:text-slate-200">{display}</span>
			</div>
		);
	}
	return (
		<div className="grid grid-cols-1 gap-0.5 sm:grid-cols-[minmax(0,7.5rem)_1fr] sm:gap-x-2">
			<span className="shrink-0 text-slate-500 dark:text-slate-400">{label}</span>
			<span className="break-words text-slate-800 dark:text-slate-200">{display}</span>
		</div>
	);
}

export function SessionDetails({ session, formatDate, compact = false }: Props) {
	const { t } = useTranslation();
	const stacked = compact;

	return (
		<div className="space-y-1.5 text-xs">
			<Field label={t('settings.sessionDetail.device')} value={session.device} stacked={stacked} />
			<Field label={t('settings.sessionDetail.browser')} value={session.browser} stacked={stacked} />
			<Field label={t('settings.sessionDetail.os')} value={session.os} stacked={stacked} />
			<Field label={t('settings.sessionDetail.country')} value={session.country} stacked={stacked} />
			<Field label={t('settings.sessionDetail.city')} value={session.city} stacked={stacked} />
			<Field label={t('settings.sessionDetail.ip')} value={session.ipAddress} stacked={stacked} />
			{formatDate ? (
				<>
					<Field label={t('settings.createdAt')} value={formatDate(session.createAt)} stacked={stacked} />
					<Field label={t('settings.lastActivity')} value={formatDate(session.lastUsedAt)} stacked={stacked} />
				</>
			) : null}
		</div>
	);
}
