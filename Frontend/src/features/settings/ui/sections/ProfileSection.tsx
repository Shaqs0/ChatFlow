import type { Profile } from '@/features/auth/types/profile.types';
import { Button } from '@/shared/ui/Button/Button';
import { useTranslation } from 'react-i18next';

type ProfileSectionProps = {
	isLoading: boolean;
	profile?: Profile;
	name: string;
	surname: string;
	tag: string;
	description: string;
	isSaving: boolean;
	onNameChange: (value: string) => void;
	onSurnameChange: (value: string) => void;
	onTagChange: (value: string) => void;
	onDescriptionChange: (value: string) => void;
	onSync: () => void;
	onSave: () => void;
};

export function ProfileSection({
	isLoading,
	profile,
	name,
	surname,
	tag,
	description,
	isSaving,
	onNameChange,
	onSurnameChange,
	onTagChange,
	onDescriptionChange,
	onSync,
	onSave,
}: ProfileSectionProps) {
	const { t } = useTranslation();

	return (
		<div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
			<div className="mb-4 flex items-center justify-between">
				<h1 className="text-xl font-semibold text-slate-900">{t('settings.title')}</h1>
				<Button variant="secondary" size="sm" onClick={onSync}>
					{t('settings.syncCurrentData')}
				</Button>
			</div>

			{isLoading ? (
				<p className="text-slate-500">{t('settings.loadingSettings')}</p>
			) : (
				<div className="grid grid-cols-1 gap-3 md:grid-cols-2">
					<input
						value={name}
						onChange={(e) => onNameChange(e.target.value)}
						placeholder={profile?.name || t('settings.firstName')}
						className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-brand-primary focus:bg-white focus:outline-none"
					/>
					<input
						value={surname}
						onChange={(e) => onSurnameChange(e.target.value)}
						placeholder={profile?.surname || t('settings.lastName')}
						className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-brand-primary focus:bg-white focus:outline-none"
					/>
					<input
						value={tag}
						onChange={(e) => onTagChange(e.target.value)}
						placeholder={profile?.tag ? `@${profile.tag}` : t('settings.tag')}
						className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-brand-primary focus:bg-white focus:outline-none"
					/>
					<input
						value={description}
						onChange={(e) => onDescriptionChange(e.target.value)}
						placeholder={profile?.description || t('settings.description')}
						className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm focus:border-brand-primary focus:bg-white focus:outline-none"
					/>
					<div className="md:col-span-2 flex justify-end">
						<Button variant="primary" size="md" isLoading={isSaving} onClick={onSave}>
							{t('settings.saveProfile')}
						</Button>
					</div>
				</div>
			)}
		</div>
	);
}

