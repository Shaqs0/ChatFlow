import { motion } from 'framer-motion';
import { memo } from 'react';
import { useTranslation } from 'react-i18next';

interface LoadingStateProps {
    message?: string;
    className?: string;
}


export const LoadingState = memo<LoadingStateProps>(({
    message,
    className = ''
}) => {
	const { t } = useTranslation();
	return (
		<motion.div
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			transition={{ duration: 0.2 }}
			className={`flex items-center justify-center p-8 text-gray-500 ${className}`}
		>
			<div className="flex items-center gap-2">
				<div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-blue-500" />
				<span className="text-sm">{message ?? t('common.loading')}</span>
			</div>
		</motion.div>
	);
});