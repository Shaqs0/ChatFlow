type ChannelCardProps = {
  title: string;
  description?: string;
};

export function ChannelCard({ title, description }: ChannelCardProps) {
	return (
		<div className="cursor-pointer rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-slate-800/80">
			<div className="font-medium text-slate-900 dark:text-slate-100">{title}</div>
			{description && <div className="text-sm text-gray-500 dark:text-slate-400">{description}</div>}
		</div>
	);
}
