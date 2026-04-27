'use client';

import React from 'react';
import { useAuth } from '@/hooks/useAuth';
import Sidebar from '@/components/dashboard/Sidebar';
// Types are now imported from their respective component files
import ConversationList, { type Conversation } from '@/components/Messaging/ConversationList';
import ChatWindow, { type Message } from '@/components/Messaging/ChatWindow';
import { useState, useEffect } from 'react';

// Expected structure from GET /api/conversations
interface ApiConversation {
  jobId: string;
  jobTitle: string | null;
  otherUserId: string;
  otherUserName: string | null;
  otherUserAvatarUrl: string | null;
  lastMessageText: string | null;
  lastMessageTimestamp: string | null;
}

// Expected structure from GET /api/messages
interface ApiMessage {
  id: string; // Message ID from DB
  job_id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  created_at: string; // ISO string
}

// For selectedConversationDetails state
interface SelectedConversationInfo {
  compositeId: string; // e.g., `${jobId}_${otherUserId}`
  jobId: string;
  otherUserId: string;
  chatPartnerName: string | null;
  avatarUrl?: string | null;
}

const MessagesPage = () => {
  const { user, loading: authLoading } = useAuth();
  const userRole = user?.role as 'creator' | 'connector' | undefined;

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedConversationDetails, setSelectedConversationDetails] = useState<SelectedConversationInfo | undefined>(undefined);
  const [isLoadingConversations, setIsLoadingConversations] = useState<boolean>(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState<boolean>(false);

  // Fetch conversations
  useEffect(() => {
    if (user && user.id) {
      setIsLoadingConversations(true);
      fetch('/api/conversations')
        .then(res => res.json())
        .then((data: ApiConversation[] | { error: string }) => {
          if (Array.isArray(data)) {
            const formattedConversations: Conversation[] = data.map(apiConvo => ({
              id: `${apiConvo.jobId}_${apiConvo.otherUserId}`, // Composite ID
              jobId: apiConvo.jobId,
              otherUserId: apiConvo.otherUserId,
              name: apiConvo.otherUserName || 'Unknown User',
              lastMessage: apiConvo.lastMessageText || 'No messages yet.',
              timestamp: apiConvo.lastMessageTimestamp ? new Date(apiConvo.lastMessageTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '',
              unreadCount: 0, // Placeholder - implement unread count logic if needed
              avatarUrl: apiConvo.otherUserAvatarUrl || undefined,
            }));
            setConversations(formattedConversations);
          } else {
            /* TODO: S28 — replace with structured logger */
            setConversations([]);
          }
        })
        .catch(error => {
          /* TODO: S28 — replace with structured logger */
          setConversations([]);
        })
        .finally(() => setIsLoadingConversations(false));
    }
  }, [user]);

  // Fetch messages for selected conversation
  useEffect(() => {
    if (selectedConversationDetails && user && user.id) {
      setIsLoadingMessages(true);
      setMessages([]); // Clear previous messages
      fetch(`/api/messages?jobId=${selectedConversationDetails.jobId}&otherUserId=${selectedConversationDetails.otherUserId}`)
        .then(res => res.json())
        .then((data: ApiMessage[] | { error: string }) => {
          if (Array.isArray(data)) {
            const formattedMessages: Message[] = data.map(apiMsg => ({
              id: apiMsg.id,
              senderId: apiMsg.sender_id,
              text: apiMsg.content,
              timestamp: apiMsg.created_at,
              isOwnMessage: apiMsg.sender_id === user.id,
            }));
            setMessages(formattedMessages);
          } else {
            /* TODO: S28 — replace with structured logger */
            setMessages([]);
          }
        })
        .catch(error => {
          /* TODO: S28 — replace with structured logger */
          setMessages([]);
        })
        .finally(() => setIsLoadingMessages(false));
    }
  }, [selectedConversationDetails, user]);

  const handleSelectConversation = (compositeId: string) => {
    const conversation = conversations.find(c => c.id === compositeId);
    if (conversation && conversation.jobId && conversation.otherUserId) {
      setSelectedConversationDetails({
        compositeId: conversation.id,
        jobId: conversation.jobId,
        otherUserId: conversation.otherUserId,
        chatPartnerName: conversation.name,
        avatarUrl: conversation.avatarUrl,
      });
    } else {
      setSelectedConversationDetails(undefined);
      setMessages([]);
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!selectedConversationDetails || !user || !user.id) return;

    const { jobId, otherUserId } = selectedConversationDetails;

    const optimisticMessage: Message = {
      id: `temp_${Date.now()}`,
      senderId: user.id,
      text,
      timestamp: new Date().toISOString(),
      isOwnMessage: true,
    };
    setMessages(prevMessages => [...prevMessages, optimisticMessage]);

    try {
      const response = await fetch('/api/messages/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, receiverId: otherUserId, text }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        /* TODO: S28 — replace with structured logger */
        // Revert optimistic update if needed, or show error to user
        setMessages(prevMessages => prevMessages.filter(m => m.id !== optimisticMessage.id));
        return;
      }

      const sentMessage: ApiMessage = await response.json();
      // Replace optimistic message with actual message from server
      setMessages(prevMessages => 
        prevMessages.map(m => 
          m.id === optimisticMessage.id 
            ? { ...optimisticMessage, id: sentMessage.id, timestamp: sentMessage.created_at } 
            : m
        )
      );
      // Optionally, re-fetch conversations to update last message preview
      // For simplicity, this is omitted here but important for a full UX.

    } catch (error) {
      /* TODO: S28 — replace with structured logger */
      setMessages(prevMessages => prevMessages.filter(m => m.id !== optimisticMessage.id));
    }
  };

  if (authLoading) {
    return <div className="flex h-screen items-center justify-center bg-gray-900 text-white">Authenticating...</div>;
  }

  if (!user) {
    return <div className="flex h-screen items-center justify-center bg-gray-900 text-white">Please log in to view your messages.</div>;
  }

  return (
    <div className="flex h-screen bg-gray-900 text-white">
      <Sidebar />
      <main className="flex-1 flex flex-col overflow-hidden p-4">
        <div className="flex-1 flex bg-gray-800 rounded-lg shadow-lg overflow-hidden">
          {/* Conversation List Panel */}
          <div className="w-full md:w-1/3 lg:w-1/4 border-r border-gray-700 flex flex-col">
            <h2 className="p-4 text-lg font-semibold text-gray-200 border-b border-gray-700">Chats</h2>
            {isLoadingConversations ? (
              <div className="flex-1 flex items-center justify-center text-gray-400">Loading chats...</div>
            ) : (
              <div className="flex-1 overflow-y-auto">
                <ConversationList
                  conversations={conversations}
                  onSelectConversation={handleSelectConversation}
                  selectedConversationId={selectedConversationDetails?.compositeId}
                />
              </div>
            )}
          </div>

          {/* Chat Window Panel */}
          <div className="flex-1 flex flex-col">
            <ChatWindow
              conversationId={selectedConversationDetails?.compositeId}
              messages={messages}
              onSendMessage={handleSendMessage}
              currentUserId={user.id}
              chatPartnerName={selectedConversationDetails?.chatPartnerName ?? 'Select a conversation'}
              isLoading={isLoadingMessages}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default MessagesPage;
