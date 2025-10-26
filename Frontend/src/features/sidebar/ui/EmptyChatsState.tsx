import { memo } from 'react';
import { motion } from 'framer-motion';

interface EmptyChatsStateProps {
  className?: string;
}

export const EmptyChatsState = memo<EmptyChatsStateProps>(({ className = '' }) => (
	<motion.div
		initial={{ opacity: 0, y: 20 }}
		animate={{ opacity: 1, y: 0 }}
		transition={{ duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
		className={`flex flex-col items-center justify-center p-8 text-gray-500 ${className}`}
	>

		<motion.div
			initial={{ scale: 0, rotate: -180 }}
			animate={{ scale: 1, rotate: 0 }}
			transition={{ 
				delay: 0.2,
				duration: 0.5,
				ease: [0.25, 0.46, 0.45, 0.94]
			}}
			className="mb-4"
		>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinecap="round"
				strokeLinejoin="round"
				className="h-16 w-16 text-gray-400"
			>
				<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
				<path d="M13 8H7" />
				<path d="M17 12H7" />
			</svg>
		</motion.div>

		<motion.h3
			initial={{ opacity: 0, y: 10 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ delay: 0.3, duration: 0.3 }}
			className="mb-2 text-lg font-semibold text-gray-700"
		>
      Чатов пока нет
		</motion.h3>


		<motion.p
			initial={{ opacity: 0, y: 10 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ delay: 0.4, duration: 0.3 }}
			className="mb-4 text-center text-sm text-gray-500"
		>
      Начните общение с кем-то из ваших контактов
		</motion.p>


		<motion.div
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			transition={{ delay: 0.5, duration: 0.3 }}
			className="flex items-center gap-2 text-xs text-gray-400"
		>
			<svg
				xmlns="http://www.w3.org/2000/svg"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinecap="round"
				strokeLinejoin="round"
				className="h-4 w-4"
			>
				<circle cx="12" cy="12" r="10" />
				<path d="M12 6v6l4 2" />
			</svg>
			<span>Используйте поиск для нахождения людей</span>
		</motion.div>
	</motion.div>
));

EmptyChatsState.displayName = 'EmptyChatsState';
