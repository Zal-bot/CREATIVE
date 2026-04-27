import React from "react";
import clsx from "clsx";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "secondary" | "outline" | "destructive";
}

export const Badge = ({ children, className = "", variant = "default", ...props }: BadgeProps) => {
  const base = "inline-block px-3 py-1 rounded-full text-xs font-semibold";
  const variants = {
    default: "bg-purple-600 text-white",
    secondary: "bg-pink-600 text-white",
    outline: "border border-green-600 text-green-600 bg-transparent",
    destructive: "bg-red-600 text-white",
  };
  return (
    <span className={clsx(base, variants[variant], className)} {...props}>
      {children}
    </span>
  );
}; 