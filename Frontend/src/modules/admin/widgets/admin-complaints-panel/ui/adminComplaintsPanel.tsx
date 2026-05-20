import {
	CheckCircleIcon,
	ClockIcon,
	FileDocumentIcon,
	LinesTextIcon,
} from '@/shared/ui/icons/actionIcons';
import { Button } from '@/shared/ui/button/button';
import { formatRelativeTimeRu } from '@/shared/lib/formatRelativeTimeRu';
import { buildUiAvatarsUrl } from '@/shared/lib/buildUiAvatarsUrl';
import { AdminPersonCell } from '@/modules/admin/ui/adminPersonCell';
import type { UserReportStatus } from '@/modules/admin/model/types';
import { reportStatusLabel, ReportReasonCell } from '@/modules/admin/entities/admin-report';
import type { AdminComplaintsPanelViewModel } from '../model/useAdminComplaintsPanel';
import { ComplaintsStatCard } from './ComplaintsStatCard';

type Props = AdminComplaintsPanelViewModel;

export function AdminComplaintsPanel({
	configOk,
	totalAll,
	awaiting,
	closedN,
	apiStatus,
	setApiStatusAndResetOffset,
	listQuery,
	filteredItems,
	search,
	exportJson,
	totalList,
	from,
	to,
	offset,
	setOffset,
	setReview,
	setOutcomeReport,
	pageSize,
}: Props) {
	return (
		<>
			{!configOk ? (
				<div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-900 sm:px-4">
					Задайте <code className="rounded bg-amber-100/80 px-1">VITE_ADMIN_API_URL</code> в .env, чтобы
					загрузить данные.
				</div>
			) : null}

			<div className="grid grid-cols-1 gap-4 md:grid-cols-3">
				<ComplaintsStatCard
					title="Всего жалоб"
					value={configOk ? totalAll : '—'}
					hint="Все обращения в системе"
					accent="sky"
					icon={<FileDocumentIcon className="h-5 w-5" aria-hidden />}
				/>
				<ComplaintsStatCard
					title="Ожидают решения"
					value={configOk ? awaiting : '—'}
					hint="Открытые и в работе"
					accent="amber"
					icon={<ClockIcon className="h-5 w-5" aria-hidden />}
				/>
				<ComplaintsStatCard
					title="Решено"
					value={configOk ? closedN : '—'}
					hint="Закрытые жалобы (всего)"
					accent="emerald"
					icon={<CheckCircleIcon className="h-5 w-5" aria-hidden />}
				/>
			</div>

			<section className="mt-6 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm ring-1 ring-slate-100/80">
				<div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-3 py-3 sm:px-5 sm:py-4">
					<h2 className="text-base font-bold text-slate-900">Последние жалобы</h2>
					<div className="flex flex-wrap items-center gap-2">
						<label className="flex items-center gap-2 text-sm text-slate-600">
							<span className="hidden sm:inline">Фильтр</span>
							<select
								value={apiStatus}
								onChange={(e) =>
									setApiStatusAndResetOffset((e.target.value || '') as UserReportStatus | '')
								}
								className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 outline-none focus:ring-2 focus:ring-sky-500/25"
							>
								<option value="">Все статусы</option>
								<option value="Open">В очереди</option>
								<option value="InProgress">В работе</option>
								<option value="Closed">Решено</option>
							</select>
						</label>
						<Button variant="secondary" size="sm" type="button" onClick={exportJson}>
							Экспорт
						</Button>
					</div>
				</div>

				<div className="md:hidden">
					{listQuery.isPending ? (
						<div className="px-4 py-10 text-center text-sm text-slate-500">Загрузка…</div>
					) : listQuery.isError ? (
						<div className="px-4 py-10 text-center text-sm text-red-600">
							Не удалось загрузить жалобы. Войдите в админку или проверьте URL API.
						</div>
					) : filteredItems.length === 0 ? (
						<div className="px-4 py-10 text-center text-sm text-slate-500">Нет записей по выбранным условиям.</div>
					) : (
						<ul className="divide-y divide-slate-100">
							{filteredItems.map((row) => {
								const st = reportStatusLabel(row.status);
								return (
									<li key={row.reportId} className="space-y-3 px-4 py-4">
										<div className="flex items-start justify-between gap-3">
											<div className="flex min-w-0 flex-1 items-center gap-3">
												<img
													src={buildUiAvatarsUrl(row.targetPersonId.slice(0, 8), { size: 72 })}
													alt=""
													className="h-10 w-10 shrink-0 rounded-full ring-2 ring-slate-100"
												/>
												<div className="min-w-0">
													<p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">На кого</p>
													<p className="truncate font-semibold text-slate-900">
														<AdminPersonCell personId={row.targetPersonId} />
													</p>
												</div>
											</div>
											<span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-slate-50 px-2 py-1 text-xs font-medium text-slate-800 ring-1 ring-slate-100">
												<span className={`h-1.5 w-1.5 shrink-0 rounded-full ${st.dot}`} />
												{st.text}
											</span>
										</div>
										<dl className="grid gap-2 text-sm">
											<div>
												<dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Заявитель</dt>
												<dd className="mt-0.5 text-slate-800">
													<AdminPersonCell personId={row.fromPersonId} />
												</dd>
											</div>
											<div>
												<dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Причина</dt>
												<dd className="mt-0.5">
													<ReportReasonCell reason={row.reason} />
												</dd>
											</div>
											<div className="flex items-center justify-between gap-2 text-xs text-slate-500">
												<span>{formatRelativeTimeRu(row.createdAt)}</span>
												{row.status === 'Closed' ? (
													<button
														type="button"
														className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 ring-1 ring-slate-200/80"
														onClick={() => setOutcomeReport(row)}
													>
														<LinesTextIcon className="h-4 w-4" aria-hidden />
														Итог
													</button>
												) : (
													<button
														type="button"
														className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm"
														onClick={() => setReview(row)}
													>
														Обзор
													</button>
												)}
											</div>
										</dl>
									</li>
								);
							})}
						</ul>
					)}
				</div>

				<div className="hidden overflow-x-auto md:block">
					<table className="min-w-[720px] w-full border-collapse text-left text-sm">
						<thead>
							<tr className="border-b border-slate-100 bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wide text-slate-500 sm:text-[11px]">
								<th className="px-3 py-2.5 sm:px-5 sm:py-3">На кого жалоба</th>
								<th className="px-3 py-2.5 sm:px-5 sm:py-3">Заявитель</th>
								<th className="px-3 py-2.5 sm:px-5 sm:py-3">Причина</th>
								<th className="px-3 py-2.5 sm:px-5 sm:py-3">Дата</th>
								<th className="px-3 py-2.5 sm:px-5 sm:py-3">Статус</th>
								<th className="px-3 py-2.5 text-right sm:px-5 sm:py-3">Действия</th>
							</tr>
						</thead>
						<tbody>
							{listQuery.isPending ? (
								<tr>
									<td colSpan={6} className="px-3 py-10 text-center text-slate-500 sm:px-5 sm:py-12">
										Загрузка…
									</td>
								</tr>
							) : listQuery.isError ? (
								<tr>
									<td colSpan={6} className="px-3 py-10 text-center text-red-600 sm:px-5 sm:py-12">
										Не удалось загрузить жалобы. Войдите в админку или проверьте URL API.
									</td>
								</tr>
							) : filteredItems.length === 0 ? (
								<tr>
									<td colSpan={6} className="px-3 py-10 text-center text-slate-500 sm:px-5 sm:py-12">
										Нет записей по выбранным условиям.
									</td>
								</tr>
							) : (
								filteredItems.map((row) => {
									const st = reportStatusLabel(row.status);
									return (
										<tr key={row.reportId} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60">
											<td className="px-3 py-2.5 sm:px-5 sm:py-3">
												<div className="flex min-w-0 items-center gap-3">
													<img
														src={buildUiAvatarsUrl(row.targetPersonId.slice(0, 8), { size: 72 })}
														alt=""
														className="h-9 w-9 shrink-0 rounded-full ring-2 ring-white"
													/>
													<span className="min-w-0 truncate font-medium text-slate-900">
														<AdminPersonCell personId={row.targetPersonId} />
													</span>
												</div>
											</td>
											<td className="px-3 py-2.5 text-slate-800 sm:px-5 sm:py-3">
												<AdminPersonCell personId={row.fromPersonId} />
											</td>
											<td className="px-3 py-2.5 sm:px-5 sm:py-3">
												<ReportReasonCell reason={row.reason} />
											</td>
											<td className="whitespace-nowrap px-3 py-2.5 text-slate-500 sm:px-5 sm:py-3">
												{formatRelativeTimeRu(row.createdAt)}
											</td>
											<td className="px-3 py-2.5 sm:px-5 sm:py-3">
												<span className="inline-flex items-center gap-2 text-sm font-medium text-slate-800">
													<span className={`h-2 w-2 shrink-0 rounded-full ${st.dot}`} />
													{st.text}
												</span>
											</td>
											<td className="px-3 py-2.5 text-right sm:px-5 sm:py-3">
												{row.status === 'Closed' ? (
													<button
														type="button"
														className="inline-flex rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
														title="Итог"
														aria-label="Показать итог по жалобе"
														onClick={() => setOutcomeReport(row)}
													>
														<LinesTextIcon className="h-5 w-5" aria-hidden />
													</button>
												) : (
													<button
														type="button"
														className="text-sm font-semibold text-sky-600 hover:text-sky-700 hover:underline"
														onClick={() => setReview(row)}
													>
														Обзор
													</button>
												)}
											</td>
										</tr>
									);
								})
							)}
						</tbody>
					</table>
				</div>

				<div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-3 py-3 text-sm text-slate-600 sm:px-5">
					<span>
						{search.trim() ? (
							<>
								Найдено на странице: <strong>{filteredItems.length}</strong> из{' '}
								{listQuery.data?.items.length ?? 0} (поиск по текущей странице)
							</>
						) : (
							<>
								Показано {from}-{to} из {totalList}
							</>
						)}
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
							disabled={!listQuery.data || offset + pageSize >= totalList || listQuery.isPending}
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
