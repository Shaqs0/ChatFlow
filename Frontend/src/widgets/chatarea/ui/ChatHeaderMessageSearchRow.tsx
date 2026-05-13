import { useTranslation } from 'react-i18next';

type ChatHeaderMessageSearchRowProps = {
	query: string;
	onQueryChange: (value: string) => void;
	onClose: () => void;
	isActive?: boolean;
	className?: string;
};

export function ChatHeaderMessageSearchRow({
	query,
	onQueryChange,
	onClose,
	isActive = true,
	className = '',
}: ChatHeaderMessageSearchRowProps) {
	const { t } = useTranslation();

	const rowClassName = [
		'flex shrink-0 items-center gap-2 border-b border-slate-200/70 bg-white/90 px-2 py-2 backdrop-blur-md dark:border-slate-600/50 dark:bg-slate-900/90 sm:px-3',
		isActive ? 'flex' : 'hidden',
		className,
	]
		.filter(Boolean)
		.join(' ');

	return (
		<div className={rowClassName}>
			<input
				type="search"
				value={query}
				onChange={(event) => onQueryChange(event.target.value)}
				placeholder={t('chat.searchMessages', { defaultValue: 'Search messages' })}
				className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-brand-primary focus:bg-white dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
			/>
			<button
				type="button"
				onClick={onClose}
				className="shrink-0 rounded-full px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
			>
				{t('common.cancel', { defaultValue: 'Cancel' })}
			</button>
		</div>
	);
}
