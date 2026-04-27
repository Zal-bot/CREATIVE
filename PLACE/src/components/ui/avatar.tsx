// ShadCN UI Avatar component (manual install)
import * as React from "react"

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {}

const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(({ className = "", ...props }, ref) => (
  <div
    ref={ref}
    className={`inline-flex items-center justify-center overflow-hidden rounded-full bg-gray-200 ${className}`}
    {...props}
  />
))
Avatar.displayName = "Avatar"

export interface AvatarImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {}

const AvatarImage = React.forwardRef<HTMLImageElement, AvatarImageProps>(({ className = "", ...props }, ref) => (
  <img
    ref={ref}
    className={`object-cover w-full h-full ${className}`}
    {...props}
  />
))
AvatarImage.displayName = "AvatarImage"

export interface AvatarFallbackProps extends React.HTMLAttributes<HTMLDivElement> {}

const AvatarFallback = React.forwardRef<HTMLDivElement, AvatarFallbackProps>(({ className = "", ...props }, ref) => (
  <div
    ref={ref}
    className={`flex items-center justify-center w-full h-full text-gray-500 ${className}`}
    {...props}
  />
))
AvatarFallback.displayName = "AvatarFallback"

export { Avatar, AvatarImage, AvatarFallback } 