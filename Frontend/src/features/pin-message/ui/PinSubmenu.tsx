import { useUnit } from 'effector-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/Button/Button';
import {
	pinMessageForMeFx,
	unpinMessageForMeFx,
	pinMessageForAllFx,
	unpinMessageForAllFx,
} from '../model/pinMessageFx';

type Props = {
	chatId: string;
	messageId: string;
	type: 'pin' | 'unpin';
	onClose: () => void;
};

export function PinSubmenu({ chatId, messageId, type, onClose }: Props) {
	const { t } = useTranslation();
	const [pinForMe, unpinForMe, pinForAll, unpinForAll] = useUnit([
		pinMessageForMeFx,
		unpinMessageForMeFx,
		pinMessageForAllFx,
		unpinMessageForAllFx,
	]);

	const handleForMe = () => {
		if (!chatId) return;
		if (type === 'pin') pinForMe({ chatId, messageId });
		else unpinForMe({ chatId, messageId });
		onClose();
	};

	const handleForAll = () => {
		if (!chatId) return;
		if (type === 'pin') pinForAll({ chatId, messageId });
		else unpinForAll({ chatId, messageId });
		onClose();
	};

	return (
		<>
			<Button
				onClick={handleForMe}
				variant="ghost"
				className="min-h-[44px] w-full touch-manipulation justify-start gap-3 rounded-md px-4 py-2.5 text-left text-sm text-gray-900 sm:min-h-0 dark:text-slate-100"
			>
				<span>{t('messageMenu.forMe')}</span>
			</Button>
			<Button
				onClick={handleForAll}
				variant="ghost"
				className="min-h-[44px] w-full touch-manipulation justify-start gap-3 rounded-md px-4 py-2.5 text-left text-sm text-gray-900 sm:min-h-0 dark:text-slate-100"
			>
				<span>{t('messageMenu.forAll')}</span>
			</Button>
		</>
	);
}
