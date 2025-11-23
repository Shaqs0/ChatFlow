type ChannelCardProps = {
  title: string;
  description?: string;
};

export function ChannelCard({ title, description }: ChannelCardProps) {
	return (
		<div className="cursor-pointer rounded-lg p-2 hover:bg-gray-100">
			<div className="font-medium">{title}</div>
			{description && <div className="text-sm text-gray-500">{description}</div>}
		</div>
	);
}
