import React from 'react';
import { Briefcase } from 'lucide-react';

interface ApplicationCountBadgeProps {
  count: number;
  className?: string;
}

const ApplicationCountBadge: React.FC<ApplicationCountBadgeProps> = ({ count, className }) => {
  if (typeof count !== 'number' || count < 0) {
    // Or handle error appropriately, e.g., return null or a default badge
    /* TODO: S28 — replace with structured logger */
    return null;
  }

  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-200 transition-colors ${className || ''}`}
      title={`${count} application${count !== 1 ? 's' : ''}`}
    >
      <Briefcase className="h-3.5 w-3.5" />
      <span>{count}</span>
      <span className="sr-only">Applications</span>
    </div>
  );
};

export default ApplicationCountBadge;
