import { buildUiAvatarsUrl } from '@/shared/lib/buildUiAvatarsUrl';
import { SearchIcon } from '@/shared/assets';
import { BanIcon, KeyIcon, RefreshCwIcon } from '@/shared/ui/icons/actionIcons';
import { Button } from '@/shared/ui/button/button';
import {
	formatAdminUserDisplayName,
	formatAdminUserRole,
	formatAdminUserSecondLine,
	isAdminUserBlocked,
} from '@/modules/admin/entities/admin-user';
import { AdminPasswordResetModal } from '@/modules/admin/ui/adminPasswordResetModal';
import { useAdminUsersPanel } from '../model/useAdminUsersPanel';
import { AdminUserActivityCell, AdminUserStatusCell } from './adminUserTableCells';

export function AdminUsersPanel() {
	const {
		configOk,
		searchInput,
		setSearchInput,
		offset,
		setOffset,
		pwdRow,
		setPwdRow,
		listQuery,
		detailForPwd,
		rows,
		total,
		from,
		to,
		handleBan,
		handleUnban,
		submitPasswordReset,
		closePasswordModal,
		pageSize,
	} = useAdminUsersPanel();

	return (
		<>
			{!configOk ? (
				<div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
					Задайте <code className="rounded bg-amber-100/80 px-1">VITE_ADMIN_API_URL</code> в .env.
				</div>
			) : null}

			<div className="relative mb-4">
				<SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400" />
				<input
					type="search"
					value={searchInput}
					onChange={(e) => setSearchInput(e.target.value)}
					placeholder="Поиск по имени, email или ID..."
					className="w-full rounded-2xl border border-slate-200/90 bg-white py-3.5 pl-12 pr-4 text-sm text-slate-900 shadow-sm outline-none ring-slate-200/80 transition focus:border-sky-300 focus:ring-2 focus:ring-sky-500/20"
				/>
			</div>

			<section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm ring-1 ring-slate-100/80">
				<div className="overflow-x-auto">
					<table className="min-w-[880px] w-full border-collapse text-left text-sm">
						<thead>
							<tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
								<th className="px-5 py-3">Пользователь</th>
								<th className="px-5 py-3">Роль</th>
								<th className="px-5 py-3">Активность</th>
								<th className="px-5 py-3">Статус</th>
								<th className="px-5 py-3 text-right">Действия</th>
							</tr>
						</thead>
						<tbody>
							{listQuery.isPending ? (
								<tr>
									<td colSpan={5} className="px-5 py-14 text-center text-slate-500">
										Загрузка…
									</td>
								</tr>
							) : listQuery.isError ? (
								<tr>
									<td colSpan={5} className="px-5 py-14 text-center text-red-600">
										Не удалось загрузить список. Проверьте авторизацию и URL Admin API.
									</td>
								</tr>
							) : rows.length === 0 ? (
								<tr>
									<td colSpan={5} className="px-5 py-14 text-center text-slate-500">
										Пользователи не найдены.
									</td>
								</tr>
							) : (
								rows.map((row) => {
									const blocked = isAdminUserBlocked(row.accountState);
									const role = formatAdminUserRole(row);
									return (
										<tr
											key={row.personId}
											className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60"
										>
											<td className="px-5 py-3">
												<div className="flex min-w-0 items-center gap-3">
													<img
														src={buildUiAvatarsUrl(
															[row.name, row.surname].filter(Boolean).join(' ') || row.tag || row.personId,
															{ maxNameLength: 24, size: 72 },
														)}
														alt=""
														className="h-10 w-10 shrink-0 rounded-full ring-2 ring-white"
													/>
													<div className="min-w-0">
														<p className="truncate font-semibold text-slate-900">{formatAdminUserDisplayName(row)}</p>
														<p className="truncate text-xs text-slate-500">{formatAdminUserSecondLine(row)}</p>
													</div>
												</div>
											</td>
											<td className="px-5 py-3">
												<span
													className={
														role.highlight
															? 'font-semibold text-sky-600'
															: 'font-medium text-slate-800'
													}
												>
													{role.text}
												</span>
											</td>
											<td className="whitespace-nowrap px-5 py-3 text-sm">
												<AdminUserActivityCell row={row} />
											</td>
											<td className="px-5 py-3">
												<AdminUserStatusCell row={row} />
											</td>
											<td className="px-5 py-3">
												<div className="flex justify-end gap-1">
													{!blocked ? (
														<button
															type="button"
															className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-sky-600"
															title="Сброс пароля"
															onClick={() => setPwdRow(row)}
														>
															<KeyIcon className="h-[18px] w-[18px]" aria-hidden />
														</button>
													) : null}
													{!blocked ? (
														<button
															type="button"
															className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-red-600"
															title="Заблокировать"
															onClick={() => void handleBan(row)}
														>
															<BanIcon className="h-[18px] w-[18px]" aria-hidden />
														</button>
													) : (
														<button
															type="button"
															className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-emerald-600"
															title="Разблокировать"
															onClick={() => void handleUnban(row)}
														>
															<RefreshCwIcon className="h-[18px] w-[18px]" aria-hidden />
														</button>
													)}
												</div>
											</td>
										</tr>
									);
								})
							)}
						</tbody>
					</table>
				</div>

				<div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-sm text-slate-600">
					<span>
						Показано {from}-{to} из {total.toLocaleString('ru-RU')} пользователей
					</span>
					<div className="flex gap-2">
						<Button
							variant="secondary"
							size="sm"
							type="button"
							disabled={offset === 0 || listQuery.isPending}
							onClick={() => setOffset((o) => Math.max(0, o - pageSize))}
						>
							Назад
						</Button>
						<Button
							variant="secondary"
							size="sm"
							type="button"
							disabled={!listQuery.data || offset + pageSize >= total || listQuery.isPending}
							onClick={() => setOffset((o) => o + pageSize)}
						>
							Вперёд
						</Button>
					</div>
				</div>
			</section>

			<AdminPasswordResetModal
				open={pwdRow !== null}
				onClose={closePasswordModal}
				displayName={pwdRow ? formatAdminUserDisplayName(pwdRow) : ''}
				email={detailForPwd.data?.email}
				onSubmit={submitPasswordReset}
			/>
		</>
	);
}
