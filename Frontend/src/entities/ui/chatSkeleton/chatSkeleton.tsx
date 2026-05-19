import { memo } from 'react';
import { motion } from 'framer-motion';

interface ChatSkeletonProps {
	index: number;
}


export const ChatSkeleton = memo<ChatSkeletonProps>(({ index }) => (
	<motion.div
		initial={{ opacity: 0, x: -20 }}
		animate={{ opacity: 1, x: 0 }}
		transition={{
			delay: index * 0.08,
			duration: 0.4,
			ease: [0.25, 0.46, 0.45, 0.94]
		}}
		className="mx-1 flex items-center gap-3 rounded-lg p-2"
	>

		<motion.div
			initial={{ scale: 0 }}
			animate={{ scale: 1 }}
			transition={{
				delay: index * 0.08 + 0.1,
				duration: 0.3,
				ease: 'easeOut'
			}}
			className="h-8 w-8 animate-pulse rounded-full bg-linear-to-r from-gray-200 via-gray-300 to-gray-200 dark:from-slate-600 dark:via-slate-500 dark:to-slate-600"
			style={{
				backgroundSize: '200% 100%',
				animation: 'shimmer 1.5s ease-in-out infinite',
			}}
		/>

		<div className="flex-1 space-y-2">
			<motion.div
				initial={{ opacity: 0, width: 0 }}
				animate={{ opacity: 1, width: '75%' }}
				transition={{
					delay: index * 0.08 + 0.15,
					duration: 0.3,
					ease: 'easeOut'
				}}
				className="h-3 animate-pulse rounded bg-linear-to-r from-gray-200 via-gray-300 to-gray-200 dark:from-slate-600 dark:via-slate-500 dark:to-slate-600"
				style={{
					backgroundSize: '200% 100%',
					animation: 'shimmer 1.5s ease-in-out infinite',
				}}
			/>

			<motion.div
				initial={{ opacity: 0, width: 0 }}
				animate={{ opacity: 1, width: '50%' }}
				transition={{
					delay: index * 0.08 + 0.2,
					duration: 0.3,
					ease: 'easeOut'
				}}
				className="h-2 animate-pulse rounded bg-linear-to-r from-gray-200 via-gray-300 to-gray-200 dark:from-slate-600 dark:via-slate-500 dark:to-slate-600"
				style={{
					backgroundSize: '200% 100%',
					animation: 'shimmer 1.5s ease-in-out infinite',
				}}
			/>
		</div>

		<motion.div
			initial={{ opacity: 0, scale: 0 }}
			animate={{ opacity: 1, scale: 1 }}
			transition={{
				delay: index * 0.08 + 0.25,
				duration: 0.2,
				ease: 'easeOut'
			}}
			className="h-2 w-8 animate-pulse rounded bg-linear-to-r from-gray-200 via-gray-300 to-gray-200 dark:from-slate-600 dark:via-slate-500 dark:to-slate-600"
			style={{
				backgroundSize: '200% 100%',
				animation: 'shimmer 1.5s ease-in-out infinite',
			}}
		/>
	</motion.div>
));