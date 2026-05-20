import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { adminLogin } from '@/modules/admin/api/adminAuthApi';
import { Button } from '@/shared/ui/button/button';
import { adminApiUrl } from '@/shared/config/env';

export function AdminLoginPage() {
	const navigate = useNavigate();
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [loading, setLoading] = useState(false);
	const [err, setErr] = useState<string | null>(null);

	const configOk = Boolean(adminApiUrl);

	const submit = async () => {
		setErr(null);
		setLoading(true);
		try {
			await adminLogin({ email: email.trim(), password });
			await navigate({ to: '/admin/complaints' });
		} catch {
			setErr('Неверный email или пароль.');
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className="flex min-h-[100dvh] flex-col bg-slate-100">
			<header className="border-b border-slate-200 bg-white px-6 py-4">
				<span className="bg-gradient-to-r from-violet-600 via-fuchsia-500 to-sky-500 bg-clip-text text-xl font-bold text-transparent">
					ChatFlow Admin
				</span>
			</header>
			<main className="flex flex-1 items-center justify-center p-4">
				<div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-lg">
					<h1 className="text-lg font-bold text-slate-900">Вход администратора</h1>
					<p className="mt-1 text-sm text-slate-500">JWT выдаётся сервисом Admin API.</p>

					{!configOk ? (
						<p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-100">
							Укажите <code className="rounded bg-amber-100/80 px-1">VITE_ADMIN_API_URL</code> в .env
						</p>
					) : null}

					<label className="mt-6 block text-sm font-medium text-slate-700">
						Email
						<input
							type="email"
							autoComplete="username"
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-sky-500/30"
						/>
					</label>
					<label className="mt-4 block text-sm font-medium text-slate-700">
						Пароль
						<input
							type="password"
							autoComplete="current-password"
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-sky-500/30"
						/>
					</label>

					{err ? <p className="mt-3 text-sm text-red-600">{err}</p> : null}

					<Button
						className="mt-6 w-full rounded-xl py-3"
						size="lg"
						isLoading={loading}
						disabled={!configOk || !email.trim() || !password}
						onClick={() => void submit()}
					>
						Войти
					</Button>
				</div>
			</main>
		</div>
	);
}
