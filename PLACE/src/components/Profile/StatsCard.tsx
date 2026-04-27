import React from 'react';

const StatsCard = () => {
  return (
    <div className="bg-white rounded-xl shadow p-6 w-full max-w-xs mx-auto mb-6">
      <h4 className="text-md font-semibold mb-4">Stats</h4>
      <div className="flex flex-col gap-2">
        <div className="flex justify-between text-gray-700">
          <span>Completed Jobs</span>
          <span className="font-bold">15</span>
        </div>
        <div className="flex justify-between text-gray-700">
          <span>Member Since</span>
          <span className="font-bold">April 2023</span>
        </div>
      </div>
    </div>
  );
};

export default StatsCard; 