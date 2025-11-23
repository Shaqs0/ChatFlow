import { memo } from 'react';
import { motion } from 'framer-motion';

interface LoadingIndicatorProps {
  isLoading: boolean;
  className?: string;
}

export const LoadingIndicator = memo<LoadingIndicatorProps>(({ isLoading, className = '' }) => {
	if (!isLoading) return null;

	return (
		<motion.div
			initial={{ opacity: 0, scale: 0.8 }}
			animate={{ opacity: 1, scale: 1 }}
			exit={{ opacity: 0, scale: 0.8 }}
			transition={{ duration: 0.2 }}
			className={`flex items-center gap-1 ${className}`}
		>
			{Array.from({ length: 3 }).map((_, index) => (
				<motion.div
					key={index}
					className="h-2 w-2 rounded-full bg-blue-500"
					animate={{
						scale: [1, 1.2, 1],
						opacity: [0.5, 1, 0.5],
					}}
					transition={{
						duration: 1,
						repeat: Infinity,
						delay: index * 0.2,
						ease: 'easeInOut',
					}}
				/>
			))}
		</motion.div>
	);
});

LoadingIndicator.displayName = 'LoadingIndicator';
