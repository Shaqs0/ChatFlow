import { createFileRoute } from '@tanstack/react-router';
import { requireAuth } from '@/features/auth/model/authGuard';
import { SettingsPage } from '@/pages/settings/SettingsPage';

export const Route = createFileRoute('/settings')({
	beforeLoad: requireAuth('/login'),
	component: () => <SettingsPage />,
});

