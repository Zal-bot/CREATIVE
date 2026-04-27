'use client';

import React from 'react';
import RadialOrbitalTimeline from '@/components/ui/RadialOrbitalTimeline';
import { FilePlus2, FileText, MessagesSquare, CreditCard } from 'lucide-react';

const timelineData = [
  {
    id: 1,
    title: 'Post Your Job',
    date: 'Step 1',
    content: 'Describe your video editing needs, set your budget, and specify your deadline.',
    category: 'Process',
    icon: FilePlus2,
    relatedIds: [],
    status: 'pending' as const,
    energy: 50,
  },
  {
    id: 2,
    title: 'Review Applications',
    date: 'Step 2',
    content: 'Talented editors will apply to your job. Review their profiles and previous work.',
    category: 'Process',
    icon: FileText,
    relatedIds: [],
    status: 'pending' as const,
    energy: 50,
  },
  {
    id: 3,
    title: 'Collaborate & Communicate',
    date: 'Step 3',
    content: 'Work closely with your chosen editor through our real-time messaging system.',
    category: 'Process',
    icon: MessagesSquare,
    relatedIds: [],
    status: 'pending' as const,
    energy: 50,
  },
  {
    id: 4,
    title: 'Receive & Pay',
    date: 'Step 4',
    content: 'Once satisfied with the final product, complete the payment securely through our platform.',
    category: 'Process',
    icon: CreditCard,
    relatedIds: [],
    status: 'pending' as const,
    energy: 50,
  },
];

const HowItWorksSection = () => {
  return (
    <section id="how-it-works" className="py-16 md:py-24 relative">
      <div className="container mx-auto px-4 text-center">
        <h2 className="text-3xl md:text-4xl font-bold mb-4 text-gray-900 dark:text-gray-100">
          How It Works
        </h2>
        <p className="text-lg text-gray-600 dark:text-gray-300 mb-4 md:mb-6 max-w-2xl mx-auto">
          Our streamlined process makes it easy to get your video editing projects done.
        </p>
      </div>
      {/* The RadialOrbitalTimeline is h-screen by default, we might need to adjust its container or its internal height */}
      <div className="h-[600px] md:h-[700px] w-full">
         {/* Added a container with fixed height for the timeline to prevent it from taking full screen height */}
        <RadialOrbitalTimeline timelineData={timelineData} />
      </div>
    </section>
  );
};

export default HowItWorksSection; 