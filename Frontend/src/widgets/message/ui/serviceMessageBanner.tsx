import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { Message } from '@/entities/message/types/message.types';
import { usePersonLabel } from '@/entities/person/model/usePersonLabel';

type Props = {
	message: Message;
};

function normKind(kind: string | undefined): string {
	if (!kind) return '';
	return kind.trim().toLowerCase().replace(/_/g, '');
}

function mapBackendServiceKind(norm: string): string {
	const map: Record<string, string> = {
		useradded: 'memberjoined',
		userjoined: 'memberjoined',
		userleft: 'memberleft',
		userremoved: 'memberremoved',
		rolechanged: 'memberpromoted',
		groupphotoadded: 'groupphotochanged',
		groupmainphotochanged: 'groupphotochanged',
		groupphotodeleted: 'groupphotochanged',
	};
	return map[norm] ?? norm;
}

export function ServiceMessageBanner({ message }: Props) {
	const { t } = useTranslation();
	const svc = message.serviceMessage;
	const kindRaw = svc?.kind ?? '';
	const k = normKind(kindRaw);
	const branch = mapBackendServiceKind(k);

	const target = usePersonLabel(svc?.targetPersonId);
	const actor = usePersonLabel(svc?.actorPersonId);

	const display = useMemo(() => {
		const fromText = message.text?.replace(/\s+/g, ' ').trim();
		const titleNew = svc?.newValue?.trim();

		const wait =
			(branch === 'memberremoved' && Boolean(svc?.targetPersonId) && target.isPending) ||
			(branch === 'memberremoved' && Boolean(svc?.actorPersonId) && actor.isPending) ||
			(branch === 'memberjoined' &&
				((Boolean(svc?.targetPersonId) && target.isPending) ||
					(Boolean(svc?.actorPersonId) && actor.isPending))) ||
			(branch === 'memberleft' &&
				((Boolean(svc?.targetPersonId) && target.isPending) ||
					(Boolean(svc?.actorPersonId) && actor.isPending))) ||
			(branch === 'memberpromoted' && Boolean(svc?.targetPersonId) && target.isPending);

		if (wait) return null;

		const targetName = target.label;
		const actorName = actor.label;

		if (branch === 'memberremoved') {
			if (targetName) {
				if (actorName && actorName !== targetName) {
					return t('chat.serviceEvent.MemberRemovedBy', { actor: actorName, target: targetName });
				}
				return t('chat.serviceEvent.MemberRemovedNamed', { target: targetName });
			}
			return t('chat.serviceEvent.MemberRemoved');
		}

		if (branch === 'memberjoined') {
			const name = targetName || actorName;
			if (name) return t('chat.serviceEvent.MemberJoinedNamed', { name });
			return t('chat.serviceEvent.MemberJoined');
		}

		if (branch === 'memberleft') {
			const name = actorName || targetName;
			if (name) return t('chat.serviceEvent.MemberLeftNamed', { name });
			return t('chat.serviceEvent.MemberLeft');
		}

		if (branch === 'memberpromoted') {
			if (targetName) return t('chat.serviceEvent.MemberPromotedNamed', { target: targetName });
			return t('chat.serviceEvent.MemberPromoted');
		}

		if (k === 'grouptitlechanged' && titleNew) {
			return t('chat.serviceEvent.GroupTitleChangedTo', { title: titleNew });
		}

		if (k === 'groupdescriptionchanged' && titleNew) {
			return t('chat.serviceEvent.GroupDescriptionChangedTo', { text: titleNew });
		}

		if (k === 'chatcreated') {
			return t('chat.serviceEvent.ChatCreated');
		}

		if (branch === 'groupphotochanged' || k === 'groupphotochanged') {
			return t('chat.serviceEvent.GroupPhotoChanged');
		}

		if (fromText) return fromText;

		if (kindRaw) {
			return t(`chat.serviceEvent.${kindRaw}`, {
				defaultValue: t('chat.serviceMessagePreview'),
			});
		}

		return t('chat.serviceMessagePreview');
	}, [
		message.text,
		svc,
		k,
		branch,
		kindRaw,
		target.label,
		target.isPending,
		actor.label,
		actor.isPending,
		t,
	]);

	if (display === null) {
		return (
			<div className="my-1.5 flex w-full justify-center px-4">
				<div className="h-6 w-[min(20rem,88%)] animate-pulse rounded-full bg-slate-200/80 dark:bg-slate-700/60" />
			</div>
		);
	}

	return (
		<div className="my-1.5 flex w-full justify-center px-4">
			<div className="max-w-[min(36rem,94%)] rounded-2xl border border-slate-200/70 bg-gradient-to-b from-white/90 to-slate-50/90 px-3.5 py-2 text-center text-xs leading-snug font-medium text-slate-600 shadow-sm dark:border-slate-600/60 dark:from-slate-800/95 dark:to-slate-900/90 dark:text-slate-300 dark:shadow-black/20">
				{display}
			</div>
		</div>
	);
}
