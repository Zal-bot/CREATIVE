import React from 'react';

const ProfileCard = () => {
  return (
    <div className="flex flex-col items-center bg-white rounded-xl shadow p-8 w-full max-w-xs mx-auto">
      <div className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center mb-4">
        {/* Placeholder for avatar */}
        <span className="text-5xl text-gray-300">👤</span>
      </div>
      <h2 className="text-xl font-bold text-gray-900">John Doe</h2>
      <span className="text-sm text-gray-500 mt-1">Creator • Expert</span>
    </div>
  );
};

export default ProfileCard; 