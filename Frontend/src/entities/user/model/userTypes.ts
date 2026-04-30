export type UserCardProps = {
  personId: string;
  avatar: string;
  name: string;
  username: string;
  onClick?: () => void;
  variant?: 'default' | 'search';
};
