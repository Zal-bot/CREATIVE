// Utility function for merging class names (ShadCN UI standard)
export function cn(...inputs: (string | undefined | null | false)[]): string {
  return inputs.filter(Boolean).join(' ')
} 