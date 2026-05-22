import { createFileRoute } from '@tanstack/react-router';
import { PrivacyPolicyPublicPage } from '@/pages/legal/privacyPolicyPublicPage';

export const Route = createFileRoute('/privacy-policy')({
	component: () => <PrivacyPolicyPublicPage />,
});
