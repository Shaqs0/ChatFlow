import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation } from 'react-i18next';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'react-toastify';
import { createGroup } from '@/entities/group';
import { useSearchResults, type SearchUser } from '@/features/search/model/search';
import { Button } from '@/shared/ui/Button/Button';
import { ROUTES } from '@/shared/config/routes';
import { createGroupFormSchema, type CreateGroupFormValues } from '../model/createGroupSchema';
import { formatPersonName } from '@/shared/lib/formatPersonName';

function pickDisplayName(u: SearchUser) {
	return formatPersonName({ name: u.name, surname: u.surname }, u.personId);
}

export function CreateGroupForm() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const [search, setSearch] = useState('');
	const { data: searchData, isFetching } = useSearchResults(search.trim());

	const users = useMemo(() => searchData?.data.search.user ?? [], [searchData]);

	const {
		register,
		handleSubmit,
		watch,
		setValue,
		formState: { errors, isSubmitting },
	} = useForm<CreateGroupFormValues>({
		resolver: zodResolver(createGroupFormSchema),
		defaultValues: {
			title: '',
			chatType: 'Pri',
			personIds: [],
		},
	});

	const personIds = watch('personIds');
	const chatType = watch('chatType');

	const toggleUser = (personId: string) => {
		const next = personIds.includes(personId)
			? personIds.filter((id) => id !== personId)
			: [...personIds, personId];
		if (next.length > 200) {
			toast.error(t('groupCreate.tooManyMembers'));
			return;
		}
		setValue('personIds', next, { shouldValidate: true });
	};

	const onSubmit = handleSubmit(async (values) => {
		try {
			const res = await createGroup({
				title: values.title.trim(),
				personIds: values.personIds,
				chatType: values.chatType,
			});
			const newId = res.data?.chatId;
			toast.success(t('groupCreate.success'));
			if (newId) {
				navigate({ to: ROUTES.chats, search: { chatId: newId } });
			} else {
				navigate({ to: ROUTES.chats });
			}
		} catch (e: unknown) {
			const msg =
				(e as { response?: { data?: { message?: string } } })?.response?.data?.message ??
				t('groupCreate.error');
			toast.error(msg);
		}
	});

	return (
		<form
			onSubmit={onSubmit}
			className="flex max-w-xl flex-col gap-6 rounded-2xl border border-[#e4e4e4] bg-white p-6 shadow-[0_8px_40px_rgba(0,0,0,0.08)] ring-1 ring-black/[0.03]"
		>
			<div className="flex items-center gap-3 border-b border-[#e4e4e4]/80 pb-4">
				<div className="relative flex h-11 w-11 shrink-0 items-center justify-center">
					<span className="absolute left-1 top-1.5 h-6 w-6 rounded-full bg-gradient-to-br from-[#3390ec] to-[#2481df] shadow-md ring-2 ring-white" />
					<span className="absolute bottom-1.5 right-1 h-6 w-6 rounded-full bg-gradient-to-br from-[#5ab0ff] to-[#3390ec] shadow-md ring-2 ring-white" />
				</div>
				<div>
					<p className="text-[13px] font-semibold uppercase tracking-wide text-[#707579]">
						{t('groupCreate.title')}
					</p>
					<p className="text-xs text-[#707579]/90">{t('groupChat.headerSubtitle')}</p>
				</div>
			</div>

			<div>
				<label htmlFor="group-title" className="mb-1.5 block text-xs font-medium text-[#707579]">
					{t('groupCreate.titleLabel')}
				</label>
				<input
					id="group-title"
					{...register('title')}
					className="w-full rounded-xl border border-[#e4e4e4] bg-[#f7f8fa] px-3 py-2.5 text-slate-900 outline-none transition placeholder:text-[#707579]/60 focus:border-[#3390ec] focus:bg-white focus:ring-2 focus:ring-[#3390ec]/15"
					placeholder={t('groupCreate.titlePlaceholder')}
					autoComplete="off"
				/>
				{errors.title && <p className="mt-1 text-sm text-red-600">{errors.title.message}</p>}
			</div>

			<div>
				<span className="mb-2 block text-xs font-medium text-[#707579]">{t('groupCreate.visibility')}</span>
				<div className="flex rounded-xl bg-[#e4e4e4] p-0.5">
					<label
						className={`flex flex-1 cursor-pointer items-center justify-center rounded-[10px] px-3 py-2.5 text-center text-sm font-medium transition ${
							chatType === 'Pri' ? 'bg-white text-slate-900 shadow-sm' : 'text-[#707579]'
						}`}
					>
						<input type="radio" value="Pri" className="sr-only" {...register('chatType')} />
						{t('groupCreate.private')}
					</label>
					<label
						className={`flex flex-1 cursor-pointer items-center justify-center rounded-[10px] px-3 py-2.5 text-center text-sm font-medium transition ${
							chatType === 'Pub' ? 'bg-white text-slate-900 shadow-sm' : 'text-[#707579]'
						}`}
					>
						<input type="radio" value="Pub" className="sr-only" {...register('chatType')} />
						{t('groupCreate.public')}
					</label>
				</div>
			</div>

			<div>
				<label htmlFor="group-members-search" className="mb-1.5 block text-xs font-medium text-[#707579]">
					{t('groupCreate.addMembers')}
				</label>
				<input
					id="group-members-search"
					value={search}
					onChange={(e) => setSearch(e.target.value)}
					className="mb-2 w-full rounded-xl border border-[#e4e4e4] bg-[#f7f8fa] px-3 py-2.5 text-slate-900 outline-none transition focus:border-[#3390ec] focus:bg-white focus:ring-2 focus:ring-[#3390ec]/15"
					placeholder={t('groupCreate.searchPlaceholder')}
					autoComplete="off"
				/>
				<p className="mb-2 text-xs text-[#707579]">{t('groupCreate.selectedCount', { count: personIds.length })}</p>
				{errors.personIds && <p className="mb-2 text-sm text-red-600">{errors.personIds.message}</p>}
				<div className="max-h-48 overflow-y-auto rounded-xl border border-[#e4e4e4] bg-[#f7f8fa]">
					{isFetching && search.trim() && (
						<div className="p-3 text-sm text-[#707579]">{t('common.loading')}</div>
					)}
					{!isFetching &&
						users.map((u) => (
							<button
								key={u.personId}
								type="button"
								onClick={() => toggleUser(u.personId)}
								className={`flex w-full items-center justify-between border-b border-[#e4e4e4]/80 px-3 py-2.5 text-left text-sm transition last:border-b-0 hover:bg-white ${
									personIds.includes(u.personId) ? 'bg-[#3390ec]/10 font-medium text-[#2481df]' : ''
								}`}
							>
								<span>{pickDisplayName(u)}</span>
								<span className="text-xs text-[#707579]">{u.tag}</span>
							</button>
						))}
					{!isFetching && search.trim() && users.length === 0 && (
						<div className="p-3 text-sm text-[#707579]">{t('search.nothingFound')}</div>
					)}
				</div>
			</div>

			<Button
				type="submit"
				disabled={isSubmitting}
				size="lg"
				className="w-full rounded-xl shadow-[0_4px_14px_rgba(32,68,238,0.25)] sm:w-auto sm:px-10"
			>
				{isSubmitting ? t('common.loading') : t('groupCreate.submit')}
			</Button>
		</form>
	);
}
