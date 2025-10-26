import { memo } from 'react';
import { motion } from 'framer-motion';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

interface LoadingStateProps {
  message?: string;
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

EmptyState.displayName = 'EmptyState';

export const LoadingState = memo<LoadingStateProps>(({ 
	message = 'Загрузка...', 
	className = '' 
}) => (
	<motion.div
		initial={{ opacity: 0 }}
		animate={{ opacity: 1 }}
		transition={{ duration: 0.2 }}
		className={`flex items-center justify-center p-8 text-gray-500 ${className}`}
	>
		<div className="flex items-center gap-2">
			<div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-blue-500" />
			<span className="text-sm">{message}</span>
		</div>
	</motion.div>
));

LoadingState.displayName = 'LoadingState';

export const EmptyStateIcons = {
	chat: (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			className="h-12 w-12"
		>
			<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
		</svg>
	),
	message: (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			className="h-12 w-12"
		>
			<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
		</svg>
	),
	user: (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			className="h-12 w-12"
		>
			<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
			<circle cx="12" cy="7" r="4" />
		</svg>
	),
};
