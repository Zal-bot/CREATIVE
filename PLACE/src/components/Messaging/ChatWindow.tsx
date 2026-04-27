// src/components/Messaging/ChatWindow.tsx
'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, Smile } from 'lucide-react'; // Example icons

interface Message {
  id: string;
  senderId: string; // ID of the user who sent the message
  text: string;
  timestamp: string; // Or Date object
  isOwnMessage: boolean; // To determine message alignment
}

interface ChatWindowProps {
  conversationId: string | undefined;
  messages: Message[];
  onSendMessage: (text: string) => void;
  currentUserId: string; // To determine if a message is from the current user
  chatPartnerName?: string;
  isLoading?: boolean; // Added to indicate when messages are being fetched
}

const ChatWindow: React.FC<ChatWindowProps> = ({ 
  conversationId, 
  messages, 
  onSendMessage,
  currentUserId,
  chatPartnerName = 'Conversation',
  isLoading = false // Default to false
}) => {
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef<null | HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = () => {
    if (inputText.trim()) {
      onSendMessage(inputText.trim());
      setInputText('');
    }
  };

  if (!conversationId) {
    return (
      <div className="flex-1 flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
        Select a conversation to start chatting.
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-white dark:bg-neutral-850">
      {/* Chat Header */}
      <div className="p-4 border-b border-gray-200 dark:border-neutral-700 flex items-center">
        {/* Avatar Placeholder - can be dynamic based on conversation */}
        <div className="w-10 h-10 rounded-full bg-gray-300 dark:bg-neutral-600 mr-3"></div>
        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">{chatPartnerName}</h2>
        {/* Potentially add online status indicator here */}
      </div>

      {/* Messages Area */}
      <div className="flex-1 p-4 space-y-4 overflow-y-auto bg-gray-50 dark:bg-neutral-900 relative">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/50 dark:bg-neutral-900/50 z-10">
            <p className="text-lg text-gray-700 dark:text-gray-300">Loading messages...</p>
            {/* You can add a spinner icon here */}
          </div>
        )}
        {!isLoading && messages.length === 0 && conversationId && (
            <div className="flex items-center justify-center h-full">
                <p className="text-gray-500 dark:text-gray-400">No messages in this conversation yet. Send one to start!</p>
            </div>
        )}
        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex ${msg.senderId === currentUserId ? 'justify-end' : 'justify-start'}`}
          >
            <div 
              className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg shadow 
                          ${msg.senderId === currentUserId 
                            ? 'bg-purple-600 text-white rounded-br-none'
                            : 'bg-gray-200 dark:bg-neutral-700 text-gray-800 dark:text-gray-200 rounded-bl-none'}`}
            >
              <p className="text-sm">{msg.text}</p>
              <p className={`text-xs mt-1 ${msg.senderId === currentUserId ? 'text-purple-200' : 'text-gray-500 dark:text-gray-400'} text-right`}>
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-gray-200 dark:border-neutral-700 bg-white dark:bg-neutral-850">
        <div className="flex items-center space-x-2">
          <button className="p-2 text-gray-500 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-500">
            <Paperclip size={20} />
          </button>
          <input 
            type="text" 
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Type a message..." 
            className="flex-1 p-2 border border-gray-300 dark:border-neutral-600 rounded-lg focus:ring-purple-500 focus:border-purple-500 dark:bg-neutral-700 dark:text-gray-200"
          />
          <button className="p-2 text-gray-500 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-500">
            <Smile size={20} />
          </button>
          <button 
            onClick={handleSend}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center"
          >
            Send <Send size={18} className="ml-2"/>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatWindow;
export type { Message }; // Exporting Message type for use elsewhere
