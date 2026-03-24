export type GroupCardProps = {
  title: string;
  membersCount: number;
};

export function GroupCard({ title, membersCount }: GroupCardProps) {
	return (
		<div className="cursor-pointer rounded-lg p-2 hover:bg-gray-100">
			<div className="font-medium">{title}</div>
			<div className="text-sm text-gray-500">{membersCount} участников</div>
		</div>
	);
}
