import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { fetchMessageReadCount } from '@/entities/api/chatRead';
import { chatReadQueryKeys } from '@/entities/chat/api/chatReadQueryKeys';
import { ReadIcon } from '@/shared/assets';
import { CheckSingleIcon } from '@/shared/ui/icons/ActionIcons';

type Props = {
	chatId: string;
	messageId: string;
	pending?: boolean;
};

export function GroupReadMeta({ chatId, messageId, pending }: Props) {
	const { t } = useTranslation();

	const { data: count = 0, isError } = useQuery({
		queryKey: chatReadQueryKeys.readCount(chatId, messageId),
		queryFn: () => fetchMessageReadCount(chatId, messageId),
		staleTime: 10_000,
		retry: false,
	});

	if (isError) return null;

	const hasReads = count > 0;

	return (
		<span
			className={`inline-flex shrink-0 items-center leading-none ${pending ? 'text-white/45' : hasReads ? 'text-sky-200' : 'text-white/70'}`}
			title={hasReads ? t('message.readTicksRead') : t('message.readTicksSent')}
			aria-hidden
		>
			{hasReads && !pending ? (
				<ReadIcon className="h-[11px] w-[17px]" />
			) : (
				<CheckSingleIcon className="h-[10px] w-[14px]" />
			)}
		</span>
	);
}
