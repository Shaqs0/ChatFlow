import { createFileRoute } from '@tanstack/react-router';
import { requireAuth } from '@/features/auth/model/authGuard';
import { GroupCreatePage } from '@/pages/group/groupCreatePage';

export const Route = createFileRoute('/groupCreate')({
	beforeLoad: requireAuth('/login'),
	component: () => <GroupCreatePage />,
});
