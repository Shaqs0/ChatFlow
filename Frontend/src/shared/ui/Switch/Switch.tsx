import { motion } from 'framer-motion';
import { useUnit } from 'effector-react';
import { $theme, themeToggled } from '../../../features/theme/model/theme';

export function Switch() {
	const [theme, toggle] = useUnit([$theme, themeToggled]);
	const isOn = theme === 'dark';

	return (
		<div
			onClick={toggle}
			className={`relative flex h-4 w-11 cursor-pointer items-center rounded-full p-1 transition-colors
        ${isOn ? 'bg-[#cecece]' : 'bg-blue-500 '}`}
		>
			<motion.div
				layout
				transition={{ type: 'spring', stiffness: 500, damping: 30 }}
				whileTap={{ scale: 0.9 }}  
				className={`h-6 w-6 rounded-full shadow-md
					 ${isOn ? 'bg-blue-500' : 'bg-[#cecece]'}`}
				animate={{
					x: isOn ? 15 : -10,        
				}}
			/>
		</div>
	);
}
