import { Button } from '@/shared/ui/Button/Button';
import { useTranslation } from 'react-i18next';

type LogoutSectionProps = {
	onLogoutRequest: () => void;
};

export function LogoutSection({ onLogoutRequest }: LogoutSectionProps) {
	const { t } = useTranslation();

	return (
		<div className="rounded-2xl border border-red-200 bg-red-50/70 p-5 shadow-sm">
			<h2 className="mb-2 text-lg font-semibold text-red-700">{t('settings.logoutTitle')}</h2>
			<p className="mb-4 text-sm text-red-600">{t('settings.logoutDescription')}</p>
			<Button variant="danger" size="lg" onClick={onLogoutRequest}>
				{t('settings.logoutButton')}
			</Button>
		</div>
	);
}

