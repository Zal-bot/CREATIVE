import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Users, Briefcase, CheckCircle } from 'lucide-react';
import { GradientCard } from '@/components/ui/GradientCard';

const InformationalSection = () => (
  <section id="features" className="py-24 px-4 bg-transparent dark:bg-transparent flex flex-col items-center">
    {/* Section Header */}
    <Badge className="mb-4" variant="default">Features</Badge>
    <h2 className="text-3xl md:text-4xl font-bold mb-4 text-center text-gray-900 dark:text-gray-100">Everything you need to succeed</h2>
    <p className="text-lg text-gray-600 dark:text-gray-300 mb-12 text-center max-w-2xl">
      Discover the core features that make our platform the best place for creators and editors to connect, collaborate, and grow together.
    </p>
    {/* FeatureGrid Layout - Removed w-full and justify-center */}
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-16">
      <GradientCard
        icon={Users}
        title="Verified Talent"
        description="Work with top-rated, pre-vetted video editors and creators for peace of mind and quality results."
      />
      <GradientCard
        icon={Briefcase}
        title="Project Management"
        description="Track progress, deadlines, and deliverables easily with our built-in project management tools."
      />
      <GradientCard
        icon={CheckCircle}
        title="Secure Payments"
        description="All transactions are protected and seamless, so you can focus on what matters most—your work."
      />
    </div>
  </section>
);

export default InformationalSection; 