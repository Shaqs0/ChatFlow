import type { UserCardProps } from '@/entities/user/model/userTypes';
import { UserCard } from '@/entities/user/ui/UserCard';
import { openChatFx } from '@/features/openChat/model/openChatFX';

export function UserCardWithOpenChat (props: UserCardProps) {
	return (
		<UserCard
			{...props}
			onClick={() => openChatFx({ personId: props.personId })}
		/>
	);
}
