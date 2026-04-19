import type { SessionInfo } from '@/features/settings/api/settingsApi';
import { Button } from '@/shared/ui/Button/Button';
import { useTranslation } from 'react-i18next';

type SessionsSectionProps = {
	sessions: SessionInfo[];
	formatDate: (value: string) => string;
	onDeleteAllOthers: () => void;
	onDeleteSession: (sessionId: string) => void;
};

export function SessionsSection({
	sessions,
	formatDate,
	onDeleteAllOthers,
	onDeleteSession,
}: SessionsSectionProps) {
	const { t } = useTranslation();

	return (
		<div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
			<div className="mb-3 flex items-center justify-between">
				<h2 className="text-lg font-semibold text-slate-900">{t('settings.sessions')}</h2>
				<Button size="sm" variant="ghostDanger" onClick={onDeleteAllOthers}>
					{t('settings.closeOthers')}
				</Button>
			</div>

			<div className="space-y-2">
				{sessions.map((session) => (
					<div key={session.sessionId} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
						<div className="flex items-start justify-between gap-3">
							<div>
								<p className="font-medium text-slate-800">
									{session.device} · {session.browser}
								</p>
								<p className="text-xs text-slate-500">
									{session.os} · {session.country}, {session.city} · {session.ipAddress}
								</p>
								<p className="mt-1 text-xs text-slate-400">
									{t('settings.createdAt')}: {formatDate(session.createAt)} · {t('settings.lastActivity')}: {formatDate(session.lastUsedAt)}
								</p>
							</div>
							{session.isYou ? (
								<span className="rounded-full bg-brand-primary/10 px-2 py-1 text-xs font-semibold text-brand-primary">
									{t('settings.thisIsYou')}
								</span>
							) : (
								<Button
									size="sm"
									variant="ghostDanger"
									onClick={() => onDeleteSession(session.sessionId)}
								>
									{t('settings.closeSession')}
								</Button>
							)}
						</div>
					</div>
				))}
			</div>
		</div>
	);
}

