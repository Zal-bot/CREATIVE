// ShadCN UI Separator component (manual install)
import * as React from "react"

export interface SeparatorProps extends React.HTMLAttributes<HTMLDivElement> {}

const Separator = React.forwardRef<HTMLDivElement, SeparatorProps>(({ className = "", ...props }, ref) => (
  <div
    ref={ref}
    role="separator"
    className={`my-2 h-px w-full bg-gray-200 ${className}`}
    {...props}
  />
))
Separator.displayName = "Separator"

export { Separator } 