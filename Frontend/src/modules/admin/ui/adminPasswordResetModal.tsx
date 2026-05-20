import { useState } from 'react';
import { CloseIcon, EyeIcon, KeyIcon } from '@/shared/ui/icons/actionIcons';
import { Button } from '@/shared/ui/button/button';
import { meetsPasswordComplexity } from '@/features/auth/lib/passwordPolicy';
import { AUTH_PASSWORD_MAX_LENGTH } from '@/features/auth/config/constants';

type Props = {
	open: boolean;
	onClose: () => void;
	displayName: string;
	email?: string | null;
	onSubmit: (password: string) => Promise<void>;
};

export function AdminPasswordResetModal({ open, onClose, displayName, email, onSubmit }: Props) {
	const [pwd, setPwd] = useState('Temporary123!');
	const [show, setShow] = useState(false);
	const [loading, setLoading] = useState(false);
	const [err, setErr] = useState<string | null>(null);

	if (!open) return null;

	const valid = meetsPasswordComplexity(pwd);

	const handleSubmit = async () => {
		setErr(null);
		if (!valid) {
			setErr('Пароль не соответствует требованиям.');
			return;
		}
		setLoading(true);
		try {
			await onSubmit(pwd);
			setPwd('Temporary123!');
			onClose();
		} catch {
			setErr('Не удалось сохранить. Проверьте права и попробуйте снова.');
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-3 py-6 sm:p-4" role="dialog">
			<div className="relative my-auto w-full max-w-md max-h-[min(90dvh,calc(100dvh-1.5rem))] overflow-y-auto rounded-2xl bg-white p-4 shadow-xl ring-1 ring-slate-200/80 sm:p-6">
				<button
					type="button"
					className="absolute right-4 top-4 rounded-lg p-1 text-slate-500 hover:bg-slate-100"
					onClick={onClose}
					aria-label="Закрыть"
				>
					<CloseIcon className="h-5 w-5" />
				</button>

				<div className="flex gap-3 pr-8">
					<div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sky-600">
						<KeyIcon className="h-[22px] w-[22px]" aria-hidden />
					</div>
					<div>
						<h2 className="text-lg font-bold text-slate-900">Сброс пароля</h2>
						<p className="mt-0.5 text-sm text-slate-600">
							{displayName}
							{email ? ` (${email})` : ''}
						</p>
					</div>
				</div>

				<hr className="my-5 border-slate-200" />

				<div className="mb-5 flex gap-2 rounded-xl bg-sky-50 px-3 py-2.5 text-sm text-sky-900 ring-1 ring-sky-100">
					<span className="mt-0.5 text-sky-600" aria-hidden>
						ⓘ
					</span>
					<span>Вы можете установить новый временный пароль вручную</span>
				</div>

				<label className="block">
					<span className="text-sm font-semibold text-slate-900">Новый временный пароль</span>
					<div className="relative mt-1.5">
						<input
							type={show ? 'text' : 'password'}
							value={pwd}
							onChange={(e) => setPwd(e.target.value)}
							className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 pr-11 text-sm outline-none ring-sky-500/30 focus:ring-2"
							autoComplete="new-password"
							maxLength={AUTH_PASSWORD_MAX_LENGTH}
						/>
						<button
							type="button"
							className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
							onClick={() => setShow((s) => !s)}
							aria-label={show ? 'Скрыть пароль' : 'Показать пароль'}
						>
							<EyeIcon className="h-5 w-5" />
						</button>
					</div>
					<span className="mt-1 block text-xs text-slate-500">
						10–50 символов: буква, цифра и спецсимвол (как при смене пароля в мессенджере).
					</span>
				</label>

				{err ? <p className="mt-3 text-sm text-red-600">{err}</p> : null}

				<Button
					className="mt-6 w-full rounded-xl py-3 text-base"
					size="lg"
					isLoading={loading}
					disabled={!valid}
					onClick={() => void handleSubmit()}
				>
					Обновить и сохранить
				</Button>
			</div>
		</div>
	);
}
