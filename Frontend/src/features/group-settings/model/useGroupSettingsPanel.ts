import { useCallback, useEffect, useMemo, useState } from 'react';
import { useUnit } from 'effector-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { $auth } from '@/features/auth/model/auth';
import { chatsRefreshed } from '@/entities/chat/model/store';
import { useSearchResults } from '@/features/search/model/search';
import { router } from '@/app/providers/router.instance';
import {
	addGroupMember,
	deleteGroup,
	getGroupInvites,
	leaveGroup,
	updateGroup,
	upsertGroupInvite,
	joinPublicGroup,
} from '@/entities/group';
import { canEditGroupMeta, canManageInviteLinks, findMember } from './permissions';
import type { GroupSettingsPanelProps, GroupInvitePreview } from './types';

type Params = Pick<GroupSettingsPanelProps, 'chatId' | 'details' | 'onClose' | 'onChatInfoRefresh'> & {
	isOpen: boolean;
};

export function useGroupSettingsPanel({ chatId, details, isOpen, onClose, onChatInfoRefresh }: Params) {
	const { t } = useTranslation();
	const auth = useUnit($auth);
	const myId = auth?.personId ?? '';

	const myRole = useMemo(
		() => (details ? findMember(details.personIds, myId)?.role ?? null : null),
		[details, myId]
	);

	const [memberSearch, setMemberSearch] = useState('');
	const { data: searchData, isFetching } = useSearchResults(memberSearch.trim());
	const searchUsers = useMemo(() => searchData?.data.search.user ?? [], [searchData]);

	const [inviteExpires, setInviteExpires] = useState('');
	const [inviteMax, setInviteMax] = useState('');
	const [inviteBusy, setInviteBusy] = useState(false);
	const [invitePreview, setInvitePreview] = useState<GroupInvitePreview | null>(null);

	const [editTitle, setEditTitle] = useState('');
	const [editDescription, setEditDescription] = useState('');
	const [editReadOld, setEditReadOld] = useState(true);
	const [editType, setEditType] = useState<'Pri' | 'Pub'>('Pri');
	const [saveBusy, setSaveBusy] = useState(false);

	const isPublicGroup = details?.typeGroup === 'Pub';

	const refresh = useCallback(async () => {
		await onChatInfoRefresh();
		chatsRefreshed();
	}, [onChatInfoRefresh]);

	const loadInvite = useCallback(async () => {
		if (!canManageInviteLinks(myRole)) return;
		setInviteBusy(true);
		try {
			const inv = await getGroupInvites(chatId);
			setInvitePreview(inv);
		} catch {
			setInvitePreview(null);
		} finally {
			setInviteBusy(false);
		}
	}, [chatId, myRole]);

	useEffect(() => {
		if (!isOpen || !details) return;
		setEditTitle(details.title);
		setEditDescription(details.description ?? '');
		setEditReadOld(details.iCanReadIsOldMessage ?? true);
		setEditType(details.typeGroup ?? 'Pri');
		const r = findMember(details.personIds, myId)?.role;
		if (r === 'Owner' || r === 'Admin') {
			void getGroupInvites(chatId).then(setInvitePreview).catch(() => setInvitePreview(null));
		}
	}, [isOpen, details, chatId, myId]);

	const onSaveMeta = async () => {
		if (!details || !canEditGroupMeta(myRole)) return;
		setSaveBusy(true);
		try {
			const payload: Parameters<typeof updateGroup>[1] = {
				title: editTitle.trim(),
				description: editDescription.trim(),
				iCanReadIsOldMessage: editReadOld,
			};
			if (!isPublicGroup && editType === 'Pub') {
				payload.typeGroup = 'Pub';
			}
			await updateGroup(chatId, payload);
			toast.success(t('groupSettings.saved'));
			await refresh();
		} catch (e: unknown) {
			const msg =
				(e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
				t('groupSettings.actionFailed');
			toast.error(msg);
		} finally {
			setSaveBusy(false);
		}
	};

	const onCreateInvite = async () => {
		setInviteBusy(true);
		try {
			const body: { expiresUrl?: string; maxPersonUrl?: number } = {};
			if (inviteExpires) {
				const d = new Date(inviteExpires);
				if (!Number.isNaN(d.getTime())) body.expiresUrl = d.toISOString();
			}
			if (inviteMax.trim() !== '') {
				const n = Number(inviteMax);
				if (!Number.isNaN(n)) body.maxPersonUrl = n;
			}
			const inv = await upsertGroupInvite(chatId, body);
			setInvitePreview(inv);
			toast.success(t('groupSettings.inviteUpdated'));
			await refresh();
		} catch (e: unknown) {
			const msg =
				(e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
				t('groupSettings.actionFailed');
			toast.error(msg);
		} finally {
			setInviteBusy(false);
		}
	};

	const onAddMember = async (personId: string) => {
		try {
			await addGroupMember(chatId, personId);
			toast.success(t('groupSettings.memberAdded'));
			setMemberSearch('');
			await refresh();
		} catch (e: unknown) {
			const msg =
				(e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
				t('groupSettings.actionFailed');
			toast.error(msg);
		}
	};

	const onLeave = async () => {
		try {
			await leaveGroup(chatId);
			toast.success(t('groupSettings.left'));
			onClose();
			chatsRefreshed();
			router.navigate({ to: '/', search: {} });
		} catch (e: unknown) {
			const msg =
				(e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
				t('groupSettings.actionFailed');
			toast.error(msg);
		}
	};

	const onJoinPublic = async () => {
		try {
			await joinPublicGroup(chatId);
			toast.success(t('groupSettings.joined'));
			await refresh();
		} catch (e: unknown) {
			const msg =
				(e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
				t('groupSettings.actionFailed');
			toast.error(msg);
		}
	};

	const onDeleteGroup = async () => {
		if (!window.confirm(t('groupSettings.confirmDelete'))) return;
		try {
			await deleteGroup(chatId);
			toast.success(t('groupSettings.deleted'));
			onClose();
			chatsRefreshed();
			router.navigate({ to: '/', search: {} });
		} catch (e: unknown) {
			const msg =
				(e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
				t('groupSettings.actionFailed');
			toast.error(msg);
		}
	};

	const memberIds = useMemo(() => new Set(details?.personIds.map((m) => m.personId) ?? []), [details]);
	const iAmMember = Boolean(myId && memberIds.has(myId));

	return {
		t,
		myId,
		myRole,
		memberIds,
		iAmMember,
		isPublicGroup,
		memberSearch,
		setMemberSearch,
		searchData,
		isSearchFetching: isFetching,
		searchUsers,
		inviteExpires,
		setInviteExpires,
		inviteMax,
		setInviteMax,
		inviteBusy,
		invitePreview,
		setInvitePreview,
		editTitle,
		setEditTitle,
		editDescription,
		setEditDescription,
		editReadOld,
		setEditReadOld,
		editType,
		setEditType,
		saveBusy,
		refresh,
		loadInvite,
		onSaveMeta,
		onCreateInvite,
		onAddMember,
		onLeave,
		onJoinPublic,
		onDeleteGroup,
	};
}
