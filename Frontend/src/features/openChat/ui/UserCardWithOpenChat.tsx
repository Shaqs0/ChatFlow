import type { UserCardProps } from '../../../entities/user/model/userTypes';
import { UserCard } from '../../../entities/user/ui/UserCard';

export function UserCardWithOpenChat(props: UserCardProps) {
	return <UserCard {...props} />;
}
