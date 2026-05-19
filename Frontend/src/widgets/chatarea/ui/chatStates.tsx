import { memo } from 'react';
import { useTranslation } from 'react-i18next';

export const EmptyChatState = memo(() => {
	const { t } = useTranslation();
	return (
		<div className="flex h-full items-center justify-center text-gray-500 dark:text-slate-400">{t('chat.selectChat')}</div>
	);
});


export const ChatLoadingState = memo(() => {
	const { t } = useTranslation();
	return (
		<div className="flex h-full items-center justify-center text-gray-500 dark:text-slate-400">
			{t('chat.loadingChatInfo')}
		</div>
	);
});

