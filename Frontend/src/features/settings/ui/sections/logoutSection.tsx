import { Button } from '@/shared/ui/button/button';
import { useTranslation } from 'react-i18next';

type LogoutSectionProps = {
	onLogoutRequest: () => void;
};

export function LogoutSection({ onLogoutRequest }: LogoutSectionProps) {
	const { t } = useTranslation();

	return (
		<div className="rounded-2xl border border-red-200 bg-red-50/70 p-5 shadow-sm dark:border-red-900/50 dark:bg-red-950/30">
			<h2 className="mb-2 text-lg font-semibold text-red-700 dark:text-red-400">{t('settings.logoutTitle')}</h2>
			<p className="mb-4 text-sm text-red-600 dark:text-red-300/90">{t('settings.logoutDescription')}</p>
			<Button variant="danger" size="lg" onClick={onLogoutRequest}>
				{t('settings.logoutButton')}
			</Button>
		</div>
	);
}

