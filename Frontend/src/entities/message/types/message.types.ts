export interface Message {
  messageId: string; 
  chatId: string;
  text: string;
  senderId: string;
  created: string;
  pending?: boolean;
  error?: boolean;
}
