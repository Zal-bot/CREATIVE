// src/components/Messaging/ConversationList.tsx
'use client';

import React from 'react';

interface Conversation {
  id: string;
  name: string; // Name of the other user or group
  lastMessage: string;
  timestamp: string; // Or Date object
  unreadCount: number;
  avatarUrl?: string;
  jobId?: string; // Added for internal tracking in messages/page.tsx
  otherUserId?: string; // Added for internal tracking in messages/page.tsx
}

interface ConversationListProps {
  conversations: Conversation[];
  onSelectConversation: (conversationId: string) => void;
  selectedConversationId?: string | undefined;
}

const ConversationList: React.FC<ConversationListProps> = ({ 
  conversations, 
  onSelectConversation,
  selectedConversationId 
}) => {
  if (conversations.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500 dark:text-gray-400">
        No conversations yet.
      </div>
    );
  }

  return (
    <div className="border-r border-gray-200 dark:border-neutral-700 h-full overflow-y-auto">
      <h2 className="p-4 text-lg font-semibold text-gray-800 dark:text-gray-200 border-b dark:border-neutral-700">Chats</h2>
      <ul className="divide-y divide-gray-200 dark:divide-neutral-700">
        {conversations.map((convo) => (
          <li 
            key={convo.id} 
            onClick={() => onSelectConversation(convo.id)}
            className={`p-3 hover:bg-gray-100 dark:hover:bg-neutral-800 cursor-pointer flex items-center space-x-3 transition-colors
                        ${selectedConversationId === convo.id ? 'bg-purple-100 dark:bg-purple-700' : ''}`}
          >
            {/* Avatar Placeholder */}
            <div className="w-10 h-10 rounded-full bg-gray-300 dark:bg-neutral-600 flex-shrink-0">
              {convo.avatarUrl ? <img src={convo.avatarUrl} alt={convo.name} className="w-full h-full rounded-full object-cover"/> : null}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex justify-between items-center">
                <p className={`text-sm font-medium truncate ${selectedConversationId === convo.id ? 'text-purple-700 dark:text-white' : 'text-gray-900 dark:text-gray-100'}`}>{convo.name}</p>
                <p className={`text-xs ${selectedConversationId === convo.id ? 'text-purple-600 dark:text-gray-300' : 'text-gray-500 dark:text-gray-400'}`}>{convo.timestamp}</p>
              </div>
              <div className="flex justify-between items-center mt-1">
                <p className={`text-xs truncate ${selectedConversationId === convo.id ? 'text-purple-700 dark:text-gray-200' : 'text-gray-600 dark:text-gray-300'}`}>{convo.lastMessage}</p>
                {convo.unreadCount > 0 && (
                  <span className="ml-2 bg-purple-600 text-white text-xs font-semibold px-2 py-0.5 rounded-full">
                    {convo.unreadCount}
                  </span>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ConversationList;
export type { Conversation }; // Exporting Conversation type for use elsewhere
