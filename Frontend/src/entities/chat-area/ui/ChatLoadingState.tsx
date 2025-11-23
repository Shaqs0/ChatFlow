import { memo } from 'react';

export const ChatLoadingState = memo(() => (
	<div className="flex h-full items-center justify-center text-gray-500">
    Загрузка информации о чате...
	</div>
));
