import { createFileRoute } from '@tanstack/react-router';
import { requireAuth } from '@/features/auth/model/authGuard';
import { GroupCreatePage } from '@/pages/group/GroupCreatePage';

export const Route = createFileRoute('/group-create')({
	beforeLoad: requireAuth('/login'),
	component: () => <GroupCreatePage />,
});
