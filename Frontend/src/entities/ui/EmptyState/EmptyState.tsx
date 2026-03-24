import { memo } from 'react';
import { motion } from 'framer-motion';

interface EmptyStateProps {
	icon?: React.ReactNode;
	title: string;
	description?: string;
	action?: React.ReactNode;
	className?: string;
}

export const EmptyState = memo<EmptyStateProps>(({
	icon,
	title,
	description,
	action,
	className = ''
}) => (
	<motion.div
		initial={{ opacity: 0, y: 20 }}
		animate={{ opacity: 1, y: 0 }}
		transition={{ duration: 0.3 }}
		className={`flex flex-col items-center justify-center p-8 text-gray-500 ${className}`}
	>
		{icon && (
			<div className="mb-4 text-gray-400">
				{icon}
			</div>
		)}
		<h3 className="mb-2 text-lg font-medium text-gray-700">{title}</h3>
		{description && (
			<p className="mb-4 text-center text-sm text-gray-500">{description}</p>
		)}
		{action && (
			<div className="mt-2">
				{action}
			</div>
		)}
	</motion.div>
));
