import { createFileRoute } from '@tanstack/react-router';
import { requireAuth } from '@/features/auth/model/authGuard';
import { PrivacyPage } from '@/pages/privacy/PrivacyPage';

export const Route = createFileRoute('/privacy')({
	beforeLoad: requireAuth('/login'),
	component: () => <PrivacyPage />,
});
