import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { ROUTES } from '@/shared/config/routes';
import { ChevronLeftIcon } from '@/shared/ui/icons/ActionIcons';

type Props = {
	/** Заголовок рядом с кнопкой «назад» (только мобильная полоса) */
	title?: string;
	className?: string;
	/** Тёмная шапка (страницы с тёмным фоном, напр. приватность) */
	variant?: 'default' | 'dark';
};

/**
 * На маршрутах с контентом «вместо» главного чата: полноэкран без колонки списка чатов.
 * Кнопка возврата на `/` (список чатов). На md+ скрыт.
 */
export function MobileBackToChatsHeader({ title, className = '', variant = 'default' }: Props) {
	const { t } = useTranslation();
	const isDarkBar = variant === 'dark';
	return (
		<header
			className={`sticky top-0 z-10 flex min-h-12 items-center gap-2 border-b px-2 py-2 pt-[max(0.35rem,env(safe-area-inset-top))] backdrop-blur-md md:hidden ${
				isDarkBar
					? 'border-slate-700/50 bg-slate-900/95'
					: 'border-slate-200/80 bg-white/95 dark:border-slate-700/50 dark:bg-slate-900/95'
			} ${className}`}
		>
			<Link
				to={ROUTES.chats}
				className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition ${
					isDarkBar
						? 'text-slate-200 hover:bg-slate-800'
						: 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
				}`}
				aria-label={t('chat.backToList')}
			>
				<ChevronLeftIcon className="h-6 w-6" />
			</Link>
			{title ? (
				<h1
					className={`min-w-0 truncate pr-2 text-base font-semibold ${
						isDarkBar ? 'text-slate-100' : 'text-slate-900 dark:text-slate-100'
					}`}
				>
					{title}
				</h1>
			) : null}
		</header>
	);
}
