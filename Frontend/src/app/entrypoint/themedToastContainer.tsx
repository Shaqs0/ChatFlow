import { useUnit } from 'effector-react';
import { ToastContainer } from 'react-toastify';
import { $theme } from '@/features/theme/model/theme';

export function ThemedToastContainer() {
	const theme = useUnit($theme);
	return (
		<ToastContainer
			position="bottom-right"
			autoClose={2500}
			newestOnTop
			theme={theme === 'dark' ? 'dark' : 'light'}
		/>
	);
}
