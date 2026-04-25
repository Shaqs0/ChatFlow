import { useUnit } from 'effector-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/Button/Button';
import { $chatInfo } from '@/features/chat/model/chatInfo';
import {
	pinMessageForMeFx,
	unpinMessageForMeFx,
	pinMessageForAllFx,
	unpinMessageForAllFx,
} from '../model/pinMessageFx';

type Props = {
	messageId: string;
	type: 'pin' | 'unpin';
	onClose: () => void;
};

export function PinSubmenu({ messageId, type, onClose }: Props) {
	const { t } = useTranslation();
	const chatInfo = useUnit($chatInfo);
	const chatId = chatInfo?.chatId;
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
				className="justify-start gap-3 px-4 py-2.5 text-left text-sm text-black dark:text-slate-100"
			>
				<span>{t('messageMenu.forMe')}</span>
			</Button>
			<Button
				onClick={handleForAll}
				variant="ghost"
				className="justify-start gap-3 px-4 py-2.5 text-left text-sm text-black dark:text-slate-100"
			>
				<span>{t('messageMenu.forAll')}</span>
			</Button>
		</>
	);
}
