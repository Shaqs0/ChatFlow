import { memo } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ChatBubbleIcon, ClockIcon } from '@/shared/ui/icons/ActionIcons';

interface EmptyChatsStateProps {
  className?: string;
}

export const EmptyChatsState = memo<EmptyChatsStateProps>(({ className = '' }) => {
	const { t } = useTranslation();

	return (
		<motion.div
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
			className={`flex flex-col items-center justify-center p-8 text-gray-500 dark:text-slate-400 ${className}`}
		>
			<motion.div
				initial={{ scale: 0, rotate: -180 }}
				animate={{ scale: 1, rotate: 0 }}
				transition={{
					delay: 0.2,
					duration: 0.5,
					ease: [0.25, 0.46, 0.45, 0.94],
				}}
				className="mb-4"
			>
				<ChatBubbleIcon className="h-16 w-16 text-gray-400 dark:text-slate-500" />
			</motion.div>

			<motion.h3
				initial={{ opacity: 0, y: 10 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ delay: 0.3, duration: 0.3 }}
				className="mb-2 text-lg font-semibold text-gray-700 dark:text-slate-200"
			>
				{t('emptyChats.title')}
			</motion.h3>

			<motion.p
				initial={{ opacity: 0, y: 10 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ delay: 0.4, duration: 0.3 }}
				className="mb-4 text-center text-sm text-gray-500 dark:text-slate-400"
			>
				{t('emptyChats.subtitle')}
			</motion.p>

			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				transition={{ delay: 0.5, duration: 0.3 }}
				className="flex items-center gap-2 text-xs text-gray-400 dark:text-slate-500"
			>
				<ClockIcon className="h-4 w-4" />
				<span>{t('emptyChats.hint')}</span>
			</motion.div>
		</motion.div>
	);
});

