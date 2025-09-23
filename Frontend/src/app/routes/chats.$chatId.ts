import { createFileRoute } from '@tanstack/react-router';
import { ChatArea } from '../../features/chatarea/ChatArea';

export const Route = createFileRoute('/chats/$chatId')({
	component: ChatArea, 
});
