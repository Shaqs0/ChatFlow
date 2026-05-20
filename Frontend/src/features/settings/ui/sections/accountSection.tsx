import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-toastify';
import { PhoneInput } from '@/shared/ui/phoneInput/phoneInput';
import { Button } from '@/shared/ui/button/button';
import { useSettingsMutations } from '../../model/useSettings';
import { loginPasswordSchema, strongPasswordSchema } from '@/features/auth/model/authSchemas';

export function AccountSection() {
	const { t } = useTranslation();
	const { updatePhoneMutation, updatePasswordMutation, deleteAccountMutation } = useSettingsMutations();
	const [phone, setPhone] = useState('');
	const [oldPassword, setOldPassword] = useState('');
	const [newPassword, setNewPassword] = useState('');
	const [deletePassword, setDeletePassword] = useState('');

	const onSavePhone = async () => {
		if (!phone.trim()) return;
		try {
			await updatePhoneMutation.mutateAsync(phone.trim());
			toast.success(t('settings.account.phoneUpdated'));
		} catch {
			toast.error(t('settings.account.actionFailed'));
		}
	};

	const onChangePassword = async () => {
		const oldParsed = loginPasswordSchema.safeParse(oldPassword);
		if (!oldParsed.success) {
			const msg = oldParsed.error.issues[0]?.message ?? 'settings.account.actionFailed';
			toast.error(t(msg));
			return;
		}
		const newParsed = strongPasswordSchema.safeParse(newPassword);
		if (!newParsed.success) {
			const msg = newParsed.error.issues[0]?.message ?? 'settings.account.actionFailed';
			toast.error(t(msg));
			return;
		}
		try {
			await updatePasswordMutation.mutateAsync({ oldPassword, newPassword });
			setOldPassword('');
			setNewPassword('');
			toast.success(t('settings.account.passwordUpdated'));
		} catch {
			toast.error(t('settings.account.actionFailed'));
		}
	};

	const onDeleteAccount = async () => {
		if (!deletePassword.trim()) return;
		try {
			await deleteAccountMutation.mutateAsync(deletePassword.trim());
			toast.success(t('settings.account.accountDeleted'));
		} catch {
			toast.error(t('settings.account.actionFailed'));
		}
	};

	const busy =
		updatePhoneMutation.isPending ||
		updatePasswordMutation.isPending ||
		deleteAccountMutation.isPending;

	return (
		<section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-600/50 dark:bg-slate-900/70">
			<h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
				{t('settings.account.sectionTitle')}
			</h2>

			<div className="mt-4 space-y-3">
				<label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
					{t('settings.account.phoneLabel')}
				</label>
				<PhoneInput value={phone} onChange={setPhone} />
				<p className="text-xs text-slate-500 dark:text-slate-400">{t('settings.account.phoneHint')}</p>
				<Button type="button" size="md" isLoading={busy} onClick={() => void onSavePhone()}>
					{t('settings.account.savePhone')}
				</Button>
			</div>

			<div className="mt-8 space-y-3 border-t border-slate-200/80 pt-6 dark:border-slate-600/50">
				<label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
					{t('settings.account.oldPassword')}
				</label>
				<input
					type="password"
					autoComplete="current-password"
					value={oldPassword}
					onChange={(e) => setOldPassword(e.target.value)}
					className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
				/>
				<label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
					{t('settings.account.newPassword')}
				</label>
				<input
					type="password"
					autoComplete="new-password"
					value={newPassword}
					onChange={(e) => setNewPassword(e.target.value)}
					className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
				/>
				<Button type="button" size="md" isLoading={busy} onClick={() => void onChangePassword()}>
					{t('settings.account.changePassword')}
				</Button>
			</div>

			<div className="mt-8 space-y-3 border-t border-rose-200/60 pt-6 dark:border-rose-900/40">
				<h3 className="text-sm font-semibold text-rose-800 dark:text-rose-200">{t('settings.account.deleteTitle')}</h3>
				<p className="text-xs text-slate-600 dark:text-slate-400">{t('settings.account.deleteHint')}</p>
				<input
					type="password"
					autoComplete="current-password"
					value={deletePassword}
					onChange={(e) => setDeletePassword(e.target.value)}
					className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
					placeholder={t('settings.account.deletePassword')}
				/>
				<Button type="button" variant="danger" size="md" isLoading={busy} onClick={() => void onDeleteAccount()}>
					{t('settings.account.deleteButton')}
				</Button>
			</div>
		</section>
	);
}
