import React from 'react';

const activities = [
  { text: 'Completed a job: Corporate Promo Video', date: '2 days ago' },
  { text: 'Received a 5-star review', date: '1 week ago' },
  { text: 'Started a new job: Wedding Highlight Reel', date: '2 weeks ago' },
];

const RecentActivity = () => {
  return (
    <section className="bg-white rounded-xl shadow p-6 w-full max-w-2xl mx-auto">
      <h4 className="text-md font-semibold mb-4">Recent Activity</h4>
      <ul className="space-y-2">
        {activities.map((activity, idx) => (
          <li key={idx} className="flex justify-between text-gray-700">
            <span>{activity.text}</span>
            <span className="text-sm text-gray-400">{activity.date}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default RecentActivity; 