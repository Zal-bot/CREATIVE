import React from 'react';

interface EnhancedWelcomeBannerProps {
  creatorName?: string;
}

const EnhancedWelcomeBanner: React.FC<EnhancedWelcomeBannerProps> = ({ creatorName }) => {
  const name = creatorName || 'Creator'; // Fallback name

  return (
    <div className="p-8 rounded-lg shadow-xl bg-gradient-to-r from-gray-800 via-purple-900 to-pink-700 text-white mb-8 animate-fadeIn">
      <h1 className="text-4xl font-bold mb-3">
        Welcome back, {name}! 👋
      </h1>
      <p className="text-lg text-purple-200">
        Manage your video editing projects and connect with the perfect editor. Let's create something amazing today!
      </p>
      {/* Subtle animation/icon example - can be enhanced with SVGs or more complex animations */}
      <div className="mt-4 opacity-75">
        {/* Placeholder for a creative icon or subtle visual element */}
        {/* e.g., <svg>...</svg> or an image */}
      </div>
    </div>
  );
};

export default EnhancedWelcomeBanner;

// Basic fadeIn animation - ensure you have this in your global CSS or Tailwind config
/* Add to your global CSS (e.g., globals.css or a similar file):

@layer utilities {
  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(-10px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .animate-fadeIn {
    animation: fadeIn 0.8s ease-out forwards;
  }
}

Alternatively, if you are not using @layer for utilities in Tailwind, you can add:
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(-10px); }
  to { opacity: 1; transform: translateY(0); }
}
.animate-fadeIn {
  animation: fadeIn 0.8s ease-out forwards;
}

*/
