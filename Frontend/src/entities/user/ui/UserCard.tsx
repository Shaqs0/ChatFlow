import { openChatFx } from '@/features/openChat/model/openChatFX';
import type { UserCardProps } from '@/entities/user/model/userTypes';

export function UserCard({ avatar, name, username, personId }: UserCardProps) {
	return (
		<div
			onClick={() => openChatFx({ personId })}
			className="flex cursor-pointer items-center gap-3 rounded-lg bg-white p-3 shadow hover:bg-gray-100"
		>
			<img src={avatar} alt={name} className="h-10 w-10 rounded-full object-cover" />
			<div className="flex flex-col">
				<span className="font-semibold">{name}</span>
				<span className="text-sm text-gray-500">@{username}</span>
			</div>
		</div>
	);
}
