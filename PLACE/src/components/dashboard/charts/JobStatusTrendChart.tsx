import React from 'react';
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  TooltipProps,
} from 'recharts';
import { cn } from '@/lib/utils';

type JobStatusTrendPoint = {
  date: string;
  active: number;
  pending: number;
  completed: number;
  cancelled?: number;
};

const CustomTooltip = ({
  active,
  payload,
  label,
}: TooltipProps<number, string>) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded shadow-lg">
        <p className="font-semibold mb-2">{label}</p>
        {payload.map((entry, index) => (
          <div 
            key={`tooltip-item-${index}`}
            className="flex items-center space-x-2 text-sm"
            style={{ color: entry.color }}
          >
            <div 
              className="w-3 h-3 rounded-full" 
              style={{ backgroundColor: entry.color }}
            />
            <span className="capitalize">{entry.name}:</span>
            <span className="font-medium">{entry.value}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

interface JobStatusTrendChartProps {
  data: JobStatusTrendPoint[];
  className?: string;
}

export const JobStatusTrendChart = ({
  data,
  className,
}: JobStatusTrendChartProps) => {
  // Ensure data is sorted by date
  const sortedData = React.useMemo(() => {
    return [...data].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [data]);

  // Format date for display
  const formatXAxis = (date: string) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  // Chart colors
  const colors = {
    active: '#3b82f6',    // blue-500
    pending: '#f59e0b',  // amber-500
    completed: '#10b981', // emerald-500
    cancelled: '#ef4444', // red-500
  };

  return (
    <div className={cn('w-full h-full', className)}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={sortedData}
          margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="colorActive" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={colors.active} stopOpacity={0.8} />
              <stop offset="95%" stopColor={colors.active} stopOpacity={0.1} />
            </linearGradient>
            <linearGradient id="colorPending" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={colors.pending} stopOpacity={0.8} />
              <stop offset="95%" stopColor={colors.pending} stopOpacity={0.1} />
            </linearGradient>
            <linearGradient id="colorCompleted" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={colors.completed} stopOpacity={0.8} />
              <stop offset="95%" stopColor={colors.completed} stopOpacity={0.1} />
            </linearGradient>
            <linearGradient id="colorCancelled" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={colors.cancelled} stopOpacity={0.8} />
              <stop offset="95%" stopColor={colors.cancelled} stopOpacity={0.1} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" className="stroke-gray-100 dark:stroke-gray-800" />
          <XAxis 
            dataKey="date" 
            tickFormatter={formatXAxis}
            className="text-xs"
            tick={{ fill: 'currentColor' }}
          />
          <YAxis 
            className="text-xs"
            tick={{ fill: 'currentColor' }}
          />
          <RechartsTooltip content={<CustomTooltip />} />
          <Legend />
          <Area
            type="monotone"
            dataKey="active"
            name="Active"
            stroke={colors.active}
            fillOpacity={1}
            fill="url(#colorActive)"
          />
          <Area
            type="monotone"
            dataKey="pending"
            name="Pending"
            stroke={colors.pending}
            fillOpacity={1}
            fill="url(#colorPending)"
          />
          <Area
            type="monotone"
            dataKey="completed"
            name="Completed"
            stroke={colors.completed}
            fillOpacity={1}
            fill="url(#colorCompleted)"
          />
          {sortedData.some(d => d.cancelled !== undefined) && (
            <Area
              type="monotone"
              dataKey="cancelled"
              name="Cancelled"
              stroke={colors.cancelled}
              fillOpacity={1}
              fill="url(#colorCancelled)"
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default JobStatusTrendChart;
