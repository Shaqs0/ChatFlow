import { memo } from 'react';
import { ChatSkeleton } from '../ChatSkeleton/ChatSkeleton';

interface ChatSkeletonListProps {
    count?: number;
}

export const ChatSkeletonList = memo<ChatSkeletonListProps>(({ count = 6 }) => (
    <div className="flex flex-col gap-1 p-3">
        {Array.from({ length: count }).map((_, index) => (
            <ChatSkeleton key={index} index={index} />
        ))}
    </div>
));