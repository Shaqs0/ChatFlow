type UserCardProps = {
  avatar: string;
  name: string;
  username: string;
};

export function UserCard({ avatar, name, username }: UserCardProps) {
	return (
		<div className="flex cursor-pointer items-center gap-3 rounded-lg bg-white p-2 hover:bg-gray-100 dark:bg-transparent dark:hover:bg-slate-800/80">
			<img src={avatar} alt={name} className="h-10 w-10 rounded-full" />
			<div>
				<div className="font-semibold text-slate-900 dark:text-slate-100">{name}</div>
				<div className="text-xs font-semibold text-[#808080] dark:text-slate-400">@{username}</div>
			</div>
		</div>
	);
}
