import React from 'react';
import { FaTachometerAlt, FaBriefcase, FaComments, FaUser, FaCog } from 'react-icons/fa';

const Sidebar = () => {
  return (
    <aside className="h-full w-64 bg-white border-r border-gray-100 flex flex-col py-8 px-4 shadow-sm">
      <nav className="flex flex-col gap-4">
        <a href="/dashboard" className="flex items-center gap-3 px-4 py-2 rounded-lg hover:bg-purple-50 text-gray-700 font-medium">
          <FaTachometerAlt className="text-lg" /> Dashboard
        </a>
        <a href="/jobs" className="flex items-center gap-3 px-4 py-2 rounded-lg hover:bg-purple-50 text-gray-700 font-medium">
          <FaBriefcase className="text-lg" /> My Jobs
        </a>
        <a href="/messages" className="flex items-center gap-3 px-4 py-2 rounded-lg hover:bg-purple-50 text-gray-700 font-medium">
          <FaComments className="text-lg" /> Messages
        </a>
        <a href="/profile" className="flex items-center gap-3 px-4 py-2 rounded-lg hover:bg-purple-50 text-gray-700 font-medium">
          <FaUser className="text-lg" /> Profile
        </a>
        <a href="/settings" className="flex items-center gap-3 px-4 py-2 rounded-lg hover:bg-purple-50 text-gray-700 font-medium">
          <FaCog className="text-lg" /> Settings
        </a>
      </nav>
    </aside>
  );
};

export default Sidebar; 