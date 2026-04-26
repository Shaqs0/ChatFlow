import { ChannelCard } from '@/entities';
import type { SearchResults } from '@/features/search/model/search';
import { UserCardWithOpenChat } from '@/features/openChat/ui/UserCardWithOpenChat';
import { formatPersonName } from '@/shared/lib/formatPersonName';
import type { SearchFilter } from '../../model/searchPanel';
import { GroupSearchResultItem } from './GroupSearchResultItem';

type SearchResultsListProps = {
	activeFilter: SearchFilter;
	results: SearchResults;
	onUserSelected: () => void;
	defaultGroupTitle: string;
	defaultChannelTitle: string;
};

export function SearchResultsList({
	activeFilter,
	results,
	onUserSelected,
	defaultGroupTitle,
	defaultChannelTitle,
}: SearchResultsListProps) {
	switch (activeFilter) {
		case 'user':
			return results.user.map((user) => (
				<div
					key={user.personId}
					onClick={onUserSelected}
				>
					<UserCardWithOpenChat
						personId={user.personId}
						avatar={`https://ui-avatars.com/api/?name=${user.name}+${user.surname}`}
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

		case 'channel':
			return results.channel.map((channel) => (
				<ChannelCard
					key={channel.channelId}
					title={channel.title ?? defaultChannelTitle}
					description={channel.description ?? ''}
				/>
			));

		default:
			return null;
	}
}
