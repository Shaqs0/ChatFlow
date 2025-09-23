export type SearchUser = {
  personId: string;
  name: string;
  surname: string;
  tag: string;
};

export type SearchResponse = {
  message: string;
  successfully: boolean;
  status: number;
  type: string;
  data: {
    query: string;
    count: number;
    search: {
      user: SearchUser[] | null;
      group: unknown[] | null;
      channel: unknown[] | null;
      bot: unknown[] | null;
    };
  };
};
