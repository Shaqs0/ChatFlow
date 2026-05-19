export type UserCardProps = {
  personId: string;
  avatar: string;
  name: string;
  username: string;
  onClick?: () => void;
  onSelect?: (personId: string) => void;
  variant?: 'default' | 'search';
};
