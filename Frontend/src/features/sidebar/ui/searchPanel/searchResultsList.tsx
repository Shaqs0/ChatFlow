import type { SearchResults } from '@/features/search/model/search';
import { UserCardWithOpenChat } from '@/features/openChat/ui/userCardWithOpenChat';
import { buildUiAvatarsUrl } from '@/shared/lib/buildUiAvatarsUrl';
import { formatPersonName } from '@/shared/lib/formatPersonName';
import type { SearchFilter } from '../../model/searchPanel';
import { GroupSearchResultItem } from './groupSearchResultItem';

type SearchResultsListProps = {
	activeFilter: SearchFilter;
	results: SearchResults;
	onUserSelected: () => void;
	defaultGroupTitle: string;
};

export function SearchResultsList({
	activeFilter,
	results,
	onUserSelected,
	defaultGroupTitle,
}: SearchResultsListProps) {
	switch (activeFilter) {
		case 'user':
			return results.user.map((user) => (
				<div
					key={user.personId}
					onClick={onUserSelected}
				>
					<UserCardWithOpenChat
						variant="search"
						personId={user.personId}
						avatar={buildUiAvatarsUrl(formatPersonName({ name: user.name, surname: user.surname }))}
						name={formatPersonName({ name: user.name, surname: user.surname })}
						username={user.tag.replace('@', '')}
					/>
				</div>
			));

		case 'group':
			return results.group.map((group) => (
				<GroupSearchResultItem
					key={group.groupId}
					group={group}
					defaultTitle={defaultGroupTitle}
					onAfterAction={onUserSelected}
				/>
			));

		default:
			return null;
	}
}
