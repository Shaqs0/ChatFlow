import type { ConfirmState } from './types';
import type { TFunction } from 'i18next';

export function getConfirmMeta(
	confirmState: ConfirmState,
	t: TFunction
): { title: string; text: string } {
	if (!confirmState) {
		return { title: '', text: '' };
	}

	switch (confirmState.type) {
	case 'logout':
		return {
			title: t('settings.confirm.logoutTitle'),
			text: t('settings.confirm.logoutText'),
		};
	case 'deleteAllOtherSessions':
		return {
			title: t('settings.confirm.deleteAllOtherSessionsTitle'),
			text: t('settings.confirm.deleteAllOtherSessionsText'),
		};
	case 'deleteSession':
		return {
			title: t('settings.confirm.deleteSessionTitle'),
			text: t('settings.confirm.deleteSessionText'),
		};
	case 'deleteImage':
		return {
			title: t('settings.confirm.deleteImageTitle'),
			text: t('settings.confirm.deleteImageText'),
		};
	default:
		return { title: '', text: '' };
	}
}

