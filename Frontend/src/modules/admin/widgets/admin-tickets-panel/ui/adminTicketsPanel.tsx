import { formatRelativeTimeRu } from '@/shared/lib/formatRelativeTimeRu';
import { Button } from '@/shared/ui/button/button';
import type { SupportTicketStatus } from '@/modules/admin/model/supportTicketTypes';
import { AdminPersonCell } from '@/modules/admin/ui/adminPersonCell';
import type { AdminTicketsPanelViewModel } from '../model/useAdminTicketsPanel';
import { supportTicketKindLabelRu } from '../lib/supportTicketKindRu';
import { TicketStatusEditor } from './TicketStatusEditor';

type Props = AdminTicketsPanelViewModel;

export function AdminTicketsPanel({
	configOk,
	apiStatus,
	setApiStatusAndReset,
	offset,
	setOffset,
	listQuery,
	rows,
	total,
	from,
	to,
	pageSize,
}: Props) {
	return (
		<>
			{!configOk ? (
				<div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-900 sm:px-4">
					Задайте <code className="rounded bg-amber-100/80 px-1">VITE_ADMIN_API_URL</code> в .env.
				</div>
			) : null}

			<div className="mb-4 flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
				<label className="flex min-w-0 flex-wrap items-center gap-2 text-sm text-slate-600">
					<span className="shrink-0">Статус</span>
					<select
						value={apiStatus}
						onChange={(e) => setApiStatusAndReset((e.target.value || '') as SupportTicketStatus | '')}
						className="min-w-0 max-w-full rounded-xl border border-slate-200 bg-white px-2 py-2 text-sm font-medium text-slate-800 outline-none focus:ring-2 focus:ring-sky-500/25 sm:px-3"
					>
						<option value="">Все</option>
						<option value="Open">В очереди</option>
						<option value="InProgress">В работе</option>
						<option value="Closed">Закрыты</option>
					</select>
				</label>
			</div>

			<section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm ring-1 ring-slate-100/80">
				<div className="md:hidden">
					{listQuery.isPending ? (
						<div className="px-4 py-10 text-center text-sm text-slate-500">Загрузка…</div>
					) : listQuery.isError ? (
						<div className="px-4 py-10 text-center text-sm text-red-600">
							Не удалось загрузить тикеты. Проверьте авторизацию и URL Admin API.
						</div>
					) : rows.length === 0 ? (
						<div className="px-4 py-10 text-center text-sm text-slate-500">Тикетов нет.</div>
					) : (
						<ul className="divide-y divide-slate-100">
							{rows.map((row) => (
								<li key={row.ticketId} className="space-y-3 px-4 py-4">
									<div className="flex items-start justify-between gap-2">
										<div className="min-w-0">
											<p className="font-mono text-[11px] font-medium uppercase tracking-wide text-slate-400">
												ID · {row.ticketId.slice(-8)}
											</p>
											<p className="mt-1 font-semibold leading-snug text-slate-900">{row.subject}</p>
											{row.text ? (
												<p className="mt-1 line-clamp-3 text-sm text-slate-600">{row.text}</p>
											) : null}
										</div>
									</div>
									<dl className="grid gap-2 text-sm">
										<div className="flex flex-wrap items-center justify-between gap-2">
											<div>
												<dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Автор</dt>
												<dd className="mt-0.5 text-slate-800">
													<AdminPersonCell personId={row.fromPersonId} />
												</dd>
											</div>
											<div className="text-right">
												<dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Тип</dt>
												<dd className="mt-0.5 text-slate-700">{supportTicketKindLabelRu(row.kind)}</dd>
											</div>
										</div>
										<div className="text-xs text-slate-500">
											{row.createdAt ? formatRelativeTimeRu(row.createdAt) : '—'}
										</div>
									</dl>
									<div className="border-t border-slate-100 pt-3">
										<p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Статус</p>
										<TicketStatusEditor row={row} align="start" />
									</div>
								</li>
							))}
						</ul>
					)}
				</div>

				<div className="hidden overflow-x-auto md:block">
					<table className="min-w-[720px] w-full border-collapse text-left text-sm">
						<thead>
							<tr className="border-b border-slate-100 bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-[11px]">
								<th className="px-3 py-2.5 sm:px-5 sm:py-3">ID</th>
								<th className="px-3 py-2.5 sm:px-5 sm:py-3">Автор</th>
								<th className="px-3 py-2.5 sm:px-5 sm:py-3">Тема</th>
								<th className="px-3 py-2.5 sm:px-5 sm:py-3">Тип</th>
								<th className="px-3 py-2.5 sm:px-5 sm:py-3">Создан</th>
								<th className="px-3 py-2.5 text-right sm:px-5 sm:py-3">Статус</th>
							</tr>
						</thead>
						<tbody>
							{listQuery.isPending ? (
								<tr>
									<td colSpan={6} className="px-3 py-10 text-center text-slate-500 sm:px-5 sm:py-14">
										Загрузка…
									</td>
								</tr>
							) : listQuery.isError ? (
								<tr>
									<td colSpan={6} className="px-3 py-10 text-center text-red-600 sm:px-5 sm:py-14">
										Не удалось загрузить тикеты. Проверьте авторизацию и URL Admin API.
									</td>
								</tr>
							) : rows.length === 0 ? (
								<tr>
									<td colSpan={6} className="px-3 py-10 text-center text-slate-500 sm:px-5 sm:py-14">
										Тикетов нет.
									</td>
								</tr>
							) : (
								rows.map((row) => (
									<tr key={row.ticketId} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60">
										<td className="px-3 py-2.5 font-mono text-xs text-slate-500 sm:px-5 sm:py-3" title={row.ticketId}>
											{row.ticketId.slice(-8)}
										</td>
										<td className="px-3 py-2.5 text-slate-800 sm:px-5 sm:py-3">
											<AdminPersonCell personId={row.fromPersonId} />
										</td>
										<td className="max-w-[200px] px-3 py-2.5 sm:max-w-[280px] sm:px-5 sm:py-3">
											<p className="truncate font-medium text-slate-900" title={row.subject}>
												{row.subject}
											</p>
											{row.text ? (
												<p className="mt-0.5 line-clamp-2 text-xs text-slate-500" title={row.text}>
													{row.text}
												</p>
											) : null}
										</td>
										<td className="whitespace-nowrap px-3 py-2.5 text-slate-600 sm:px-5 sm:py-3">
											{supportTicketKindLabelRu(row.kind)}
										</td>
										<td className="whitespace-nowrap px-3 py-2.5 text-slate-500 sm:px-5 sm:py-3">
											{row.createdAt ? formatRelativeTimeRu(row.createdAt) : '—'}
										</td>
										<td className="px-3 py-2.5 sm:px-5 sm:py-3">
											<TicketStatusEditor row={row} />
										</td>
									</tr>
								))
							)}
						</tbody>
					</table>
				</div>

				<div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-3 py-3 text-sm text-slate-600 sm:px-5">
					<span>
						Показано {from}-{to} из {total.toLocaleString('ru-RU')}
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
		</>
	);
}
