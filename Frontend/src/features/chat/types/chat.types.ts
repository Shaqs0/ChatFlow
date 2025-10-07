export interface ChatInfo {
  chatId: string;
  title: string;
  imageUrl: string;
}

export interface ChatInfoResponse {
  message: string;
  successfully: boolean;
  status: number;
  type: string;
  errors?: string;
  data: ChatInfo;
}