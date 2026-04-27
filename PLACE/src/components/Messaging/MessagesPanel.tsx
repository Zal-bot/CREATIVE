import React from 'react';

const messages = [
  { name: 'Sarah Miller', message: 'Hi! Let me know if you have any questions.', avatar: '/avatars/sarah.png' },
  { name: 'David Lee', message: 'Sure, let\'s chat at 2 PM EST today.', avatar: '/avatars/david.png' },
  { name: 'Emily Chen', message: 'Let\'s schedule a meeting for next week.', avatar: '/avatars/emily.png' },
  { name: 'Michael Brown', message: 'Thanks for the update!', avatar: '/avatars/michael.png' },
];

export const MessagesPanel = () => {
  return (
    <div className="bg-gray-800 p-4 rounded-lg h-full">
      <h2 className="text-xl font-bold mb-4">Messages</h2>
      <div className="space-y-4">
        {messages.map(msg => (
          <div key={msg.name} className="flex items-center space-x-3">
            <img src={msg.avatar} alt={msg.name} className="w-10 h-10 rounded-full" />
            <div>
              <p className="font-semibold">{msg.name}</p>
              <p className="text-gray-400 text-sm">{msg.message}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
