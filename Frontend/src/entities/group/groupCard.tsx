import { useTranslation } from 'react-i18next';

export type GroupCardProps = {
  title: string;
  membersCount: number;
};

export function GroupCard({ title, membersCount }: GroupCardProps) {
	const { t } = useTranslation();
	return (
		<div className="cursor-pointer rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-slate-800/80">
			<div className="font-medium text-slate-900 dark:text-slate-100">{title}</div>
			<div className="text-sm text-gray-500 dark:text-slate-400">{t('group.members', { count: membersCount })}</div>
		</div>
	);
}
