import React from "react";
import clsx from "clsx";
import Link from "next/link";

type ButtonVariant = "default" | "outline" | "ghost" | "link";
type ButtonSize = "default" | "sm" | "lg" | "icon";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  className?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild?: boolean;
}

const buttonVariants = {
  default: "bg-purple-600 text-white hover:bg-purple-700",
  outline: "border border-gray-300 bg-transparent hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800",
  ghost: "bg-transparent hover:bg-gray-100 dark:hover:bg-gray-800",
  link: "bg-transparent underline-offset-4 hover:underline text-purple-600 hover:bg-transparent",
};

const buttonSizes = {
  default: "h-10 py-2 px-4",
  sm: "h-8 px-3 text-xs",
  lg: "h-11 px-8",
  icon: "h-10 w-10 p-0",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ 
    children, 
    className, 
    variant = "default", 
    size = "default",
    asChild = false, 
    ...props 
  }, ref) => {
    const Comp = asChild ? Link : 'button';
    
    return (
      <Comp
        ref={ref as any}
        className={clsx(
          "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2",
          "disabled:opacity-50 disabled:pointer-events-none",
          buttonSizes[size],
          buttonVariants[variant],
          className
        )}
        {...(asChild ? {} : props as any)}
      >
        {children}
      </Comp>
    );
  }
);

Button.displayName = "Button";