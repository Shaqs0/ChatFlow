import { useState } from 'react';
import { useUnit } from 'effector-react';
import { useTranslation } from 'react-i18next';
import { unlockPrivateKey } from '@/entities/crypto/keyVault';
import { $lastLogin } from '@/features/auth/model/lastLogin';
import { Button } from '@/shared/ui/Button/Button';

/** Иконка-замок (повторяет inline-вариант из ChatHeader/CreateGroupForm). */
function LockIcon({ className }: { className?: string }) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			className={className}
			aria-hidden
		>
			<rect x="4" y="11" width="16" height="9" rx="2" />
			<path d="M8 11V8a4 4 0 0 1 8 0v3" />
		</svg>
	);
}

/**
 * Полноэкранный (внутри ChatArea) экран-блокиратор для секретных чатов,
 * пока приватный ключ устройства не разблокирован.
 *
 * Спрашивает пароль; разблокированный ключ живёт в памяти текущей сессии
 * (см. `entities/crypto/keyVault`). На refresh — спросим заново.
 */
export function SecretChatLockOverlay() {
	const { t } = useTranslation();
	const lastLogin = useUnit($lastLogin);
	const [password, setPassword] = useState('');
	const [submitting, setSubmitting] = useState(false);
	const [errorKey, setErrorKey] = useState<string | null>(null);

	const handleSubmit = async (e?: React.FormEvent) => {
		e?.preventDefault();
		if (submitting) return;
		if (!password) {
			setErrorKey('chat.secret.unlock.errorEmpty');
			return;
		}
		if (!lastLogin) {
			setErrorKey('chat.secret.unlock.errorNoSession');
			return;
		}
		setSubmitting(true);
		setErrorKey(null);
		try {
			await unlockPrivateKey(lastLogin, password);
			setPassword('');
		} catch (err) {
			const code = err instanceof Error ? err.message : '';
			setErrorKey(
				code === 'NoKey' ? 'chat.secret.unlock.errorNoKey' : 'chat.secret.unlock.errorBadPassword',
			);
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-50/95 px-4 py-6 backdrop-blur-sm dark:bg-slate-950/95">
			<form
				onSubmit={handleSubmit}
				className="flex w-full max-w-sm flex-col items-stretch gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xl dark:border-slate-700/60 dark:bg-slate-900"
			>
				<div className="flex flex-col items-center gap-2 text-center">
					<div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
						<LockIcon className="h-6 w-6" />
					</div>
					<h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
						{t('chat.secret.unlock.title')}
					</h3>
					<p className="text-sm text-slate-500 dark:text-slate-400">
						{t('chat.secret.unlock.description')}
					</p>
				</div>

				<label className="flex flex-col gap-1.5 text-left">
					<span className="text-xs font-medium text-slate-500 dark:text-slate-400">
						{t('chat.secret.unlock.passwordLabel')}
					</span>
					<input
						type="password"
						autoComplete="current-password"
						autoFocus
						value={password}
						onChange={(e) => setPassword(e.target.value)}
						className="touch-input-16 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 text-[16px] text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 dark:border-slate-600 dark:bg-slate-800/70 dark:text-slate-100 dark:focus:border-emerald-400 dark:focus:bg-slate-800"
						disabled={submitting}
					/>
				</label>

				{errorKey ? (
					<p className="text-sm text-rose-600 dark:text-rose-400">{t(errorKey)}</p>
				) : null}

				<Button type="submit" size="lg" isLoading={submitting} className="w-full rounded-xl">
					{t('chat.secret.unlock.submit')}
				</Button>
			</form>
		</div>
	);
}
