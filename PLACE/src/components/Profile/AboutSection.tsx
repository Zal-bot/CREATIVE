import React from 'react';

const AboutSection = () => {
  return (
    <section className="bg-white rounded-xl shadow p-6 w-full max-w-2xl mx-auto mb-6">
      <h3 className="text-lg font-semibold mb-2">About</h3>
      <div className="mb-2">
        <span className="block text-sm text-gray-500">Display Name</span>
        <span className="block text-base font-medium text-gray-900">John Doe</span>
      </div>
      <div>
        <span className="block text-sm text-gray-500">Bio</span>
        <p className="text-gray-700 mt-1">
          Professional video editor with 5+ years of experience specializing in YouTube content, gaming montages, and corporate videos. I focus on creating engaging and dynamic edits that tell a story and keep viewers watching.
        </p>
      </div>
    </section>
  );
};

export default AboutSection; 