import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from '@/lib/utils';

type SubMetric = {
  label: string;
  value: string | number;
};

interface StatCardProps {
  title: string;
  value: number | string;
  description?: string;
  icon: React.ElementType;
  color?: string;
  subMetrics?: SubMetric[];
}

export const StatCard = ({
  title,
  value,
  description,
  icon: Icon,
  color = 'text-gray-500',
  subMetrics = [],
}: StatCardProps) => {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className={cn("p-2 rounded-full", color.replace('text-', 'bg-') + '/10')}>
          <Icon className={cn("h-4 w-4", color)} />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {description && (
          <p className="text-xs text-muted-foreground">{description}</p>
        )}
        {subMetrics.length > 0 && (
          <div className="mt-3 space-y-1">
            {subMetrics.map((metric, index) => (
              <div key={index} className="flex justify-between text-xs">
                <span className="text-muted-foreground">{metric.label}:</span>
                <span className="font-medium">{metric.value}</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default StatCard;
