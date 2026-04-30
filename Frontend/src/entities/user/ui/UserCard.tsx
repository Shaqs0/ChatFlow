import { openChatFx } from '../../../features/openChat/model/openChatFX';
import type { UserCardProps } from '../model/userTypes';

const defaultSurface =
	'rounded-lg bg-white shadow hover:bg-gray-100 dark:border dark:border-slate-600/50 dark:bg-slate-800/40 dark:shadow-slate-900/20 dark:hover:bg-slate-800';

const searchSurface =
	'rounded-xl border border-slate-200/90 bg-white/95 shadow-sm ring-1 ring-slate-200/70 hover:border-brand-primary/35 hover:bg-white hover:shadow-md hover:ring-brand-primary/25 active:scale-[0.99] dark:border-slate-600/55 dark:bg-slate-800/85 dark:ring-slate-600/45 dark:hover:border-brand-primary/40 dark:hover:bg-slate-800 dark:hover:ring-brand-primary/30';

export function UserCard({ avatar, name, username, personId, variant = 'default', onClick }: UserCardProps) {
	const surface = variant === 'search' ? searchSurface : defaultSurface;
	return (
		<div
			onClick={() => {
				void openChatFx({ personId });
				onClick?.();
			}}
			className={`flex min-h-[3.25rem] cursor-pointer items-center gap-3 p-3 transition ${surface}`}
		>
			<img src={avatar} alt={name} className="h-10 w-10 rounded-full object-cover" />
			<div className="flex flex-col">
				<span className="font-semibold text-slate-900 dark:text-slate-100">{name}</span>
				<span className="text-sm text-gray-500 dark:text-slate-400">@{username}</span>
			</div>
		</div>
	);
}
