import { createFileRoute } from '@tanstack/react-router';
import { requireAuth } from '@/features/auth/model/authGuard';
import { JoinInvitePage } from '@/pages/join/JoinInvitePage';

export const Route = createFileRoute('/join/$inviteCode')({
	beforeLoad: requireAuth('/login'),
	component: JoinRouteComponent,
});

function JoinRouteComponent() {
	const { inviteCode } = Route.useParams();
	return <JoinInvitePage inviteCode={inviteCode} />;
}
