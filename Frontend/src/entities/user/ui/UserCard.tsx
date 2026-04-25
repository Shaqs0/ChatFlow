import { openChatFx } from '../../../features/openChat/model/openChatFX';
import type { UserCardProps } from '../model/userTypes';

export function UserCard({ avatar, name, username, personId }: UserCardProps) {
	return (
		<div
			onClick={() => openChatFx({ personId })}
			className="flex cursor-pointer items-center gap-3 rounded-lg bg-white p-3 shadow hover:bg-gray-100 dark:border dark:border-slate-600/50 dark:bg-slate-800/40 dark:shadow-slate-900/20 dark:hover:bg-slate-800"
		>
			<img src={avatar} alt={name} className="h-10 w-10 rounded-full object-cover" />
			<div className="flex flex-col">
				<span className="font-semibold text-slate-900 dark:text-slate-100">{name}</span>
				<span className="text-sm text-gray-500 dark:text-slate-400">@{username}</span>
			</div>
		</div>
	);
}
