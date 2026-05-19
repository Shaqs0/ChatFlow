import { createFileRoute } from '@tanstack/react-router';
import { requireAuth } from '@/features/auth/model/authGuard';
import { JoinInvitePage } from '@/pages/join/joinInvitePage';

export const Route = createFileRoute('/invites/$inviteCode')({
	beforeLoad: requireAuth('/login'),
	component: InvitesRouteComponent,
});

function InvitesRouteComponent() {
	const { inviteCode } = Route.useParams();
	return <JoinInvitePage inviteCode={inviteCode} />;
}
