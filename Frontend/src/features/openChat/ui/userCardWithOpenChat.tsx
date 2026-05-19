import type { UserCardProps } from '../../../entities/user/model/userTypes';
import { UserCard } from '../../../entities/user/ui/userCard';
import { openChatFx } from '../model/openChatFX';

export function UserCardWithOpenChat(props: UserCardProps) {
	return (
		<UserCard
			{...props}
			onSelect={(personId) => {
				void openChatFx({ personId });
			}}
		/>
	);
}
