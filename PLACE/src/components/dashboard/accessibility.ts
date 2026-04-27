// Accessibility utilities for dashboard components
import React from "react";

export const ARIA_LABELS = {
  // Navigation
  MAIN_NAVIGATION: "Main navigation",
  DASHBOARD_NAVIGATION: "Dashboard navigation",
  USER_MENU: "User account menu",

  // Dashboard sections
  STATISTICS_SECTION: "Dashboard statistics",
  RECENT_JOBS_SECTION: "Recent jobs",
  JOB_APPLICATIONS_SECTION: "Job applications",
  AVAILABLE_JOBS_SECTION: "Available job opportunities",

  // Actions
  VIEW_JOB_DETAILS: "View job details",
  ACCEPT_APPLICATION: "Accept application",
  REJECT_APPLICATION: "Reject application",
  REVIEW_APPLICATION: "Review application",
  BACK_TO_DASHBOARD: "Back to dashboard",
  REFRESH_DATA: "Refresh data",

  // Status indicators
  JOB_STATUS: "Job status",
  APPLICATION_STATUS: "Application status",
  LOADING_INDICATOR: "Loading content",
  ERROR_MESSAGE: "Error message",
} as const;

export const ARIA_DESCRIPTIONS = {
  CREATOR_DASHBOARD:
    "Dashboard showing your job postings, applications, and statistics",
  CONNECTOR_DASHBOARD:
    "Dashboard showing available jobs, your applications, and earnings",
  JOB_STATISTICS:
    "Statistics about your jobs including active, pending, and completed counts",
  APPLICATION_MANAGEMENT: "Manage applications for your job postings",
  JOB_SEARCH: "Search and browse available job opportunities",
} as const;

// Keyboard navigation constants
export const KEYBOARD_KEYS = {
  ENTER: "Enter",
  SPACE: " ",
  ESCAPE: "Escape",
  ARROW_UP: "ArrowUp",
  ARROW_DOWN: "ArrowDown",
  ARROW_LEFT: "ArrowLeft",
  ARROW_RIGHT: "ArrowRight",
  TAB: "Tab",
} as const;

// Focus management utilities
export class FocusManager {
  private static focusableSelectors = [
    "button:not([disabled])",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    "a[href]",
    '[tabindex]:not([tabindex="-1"])',
  ].join(", ");

  static getFocusableElements(container: HTMLElement): HTMLElement[] {
    return Array.from(container.querySelectorAll(this.focusableSelectors));
  }

  static trapFocus(container: HTMLElement, event: KeyboardEvent) {
    const focusableElements = this.getFocusableElements(container);
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (event.key === KEYBOARD_KEYS.TAB) {
      if (event.shiftKey) {
        // Shift + Tab
        if (document.activeElement === firstElement) {
          event.preventDefault();
          lastElement?.focus();
        }
      } else {
        // Tab
        if (document.activeElement === lastElement) {
          event.preventDefault();
          firstElement?.focus();
        }
      }
    }
  }

  static restoreFocus(element: HTMLElement | null) {
    if (element && typeof element.focus === "function") {
      element.focus();
    }
  }
}

// Screen reader utilities
export class ScreenReaderUtils {
  static announceToScreenReader(
    message: string,
    priority: "polite" | "assertive" = "polite",
  ) {
    const announcement = document.createElement("div");
    announcement.setAttribute("aria-live", priority);
    announcement.setAttribute("aria-atomic", "true");
    announcement.className = "sr-only";
    announcement.textContent = message;

    document.body.appendChild(announcement);

    // Remove after announcement
    setTimeout(() => {
      document.body.removeChild(announcement);
    }, 1000);
  }

  static updateLiveRegion(regionId: string, message: string) {
    const region = document.getElementById(regionId);
    if (region) {
      region.textContent = message;
    }
  }
}

// Color contrast utilities
export const COLOR_CONTRAST = {
  // Ensure WCAG AA compliance (4.5:1 ratio)
  TEXT_PRIMARY: "text-gray-900 dark:text-gray-100",
  TEXT_SECONDARY: "text-gray-700 dark:text-gray-300",
  TEXT_MUTED: "text-gray-600 dark:text-gray-400",

  // High contrast for important elements
  ERROR_TEXT: "text-red-700 dark:text-red-300",
  SUCCESS_TEXT: "text-green-700 dark:text-green-300",
  WARNING_TEXT: "text-amber-700 dark:text-amber-300",
  INFO_TEXT: "text-blue-700 dark:text-blue-300",

  // Background colors with proper contrast
  ERROR_BG: "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800",
  SUCCESS_BG:
    "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800",
  WARNING_BG:
    "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800",
  INFO_BG:
    "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800",
} as const;

// Responsive breakpoints
export const BREAKPOINTS = {
  SM: "640px",
  MD: "768px",
  LG: "1024px",
  XL: "1280px",
  "2XL": "1536px",
} as const;

// Touch target sizes (minimum 44px for accessibility)
export const TOUCH_TARGETS = {
  MINIMUM: "min-h-[44px] min-w-[44px]",
  BUTTON: "h-10 px-4", // 40px height + padding
  ICON_BUTTON: "h-10 w-10", // 40px square
  LARGE_BUTTON: "h-12 px-6", // 48px height + padding
} as const;

// Motion preferences
export const MOTION_PREFERENCES = {
  REDUCE_MOTION: "motion-reduce:transition-none motion-reduce:animate-none",
  SAFE_ANIMATION: "transition-colors duration-200 ease-in-out",
} as const;

// Utility functions for accessibility
export function generateId(prefix: string = "dashboard"): string {
  return `${prefix}-${Math.random().toString(36).substr(2, 9)}`;
}

export function formatForScreenReader(text: string): string {
  return text
    .replace(/([A-Z])/g, " $1") // Add spaces before capital letters
    .replace(/([0-9]+)/g, " $1 ") // Add spaces around numbers
    .replace(/\s+/g, " ") // Normalize whitespace
    .trim();
}

export function getStatusAnnouncement(
  status: string,
  context: string = "",
): string {
  const statusMap: Record<string, string> = {
    "pending": "pending review",
    "accepted": "accepted",
    "rejected": "rejected",
    "under_review": "under review",
    "active": "active",
    "completed": "completed",
    "draft": "draft",
    "cancelled": "cancelled",
  };

  const readableStatus = statusMap[status.toLowerCase()] || status;
  return context ? `${context} status: ${readableStatus}` : readableStatus;
}

// Hook for managing focus
export function useFocusManagement() {
  const focusRef = React.useRef<HTMLElement | null>(null);

  const saveFocus = React.useCallback(() => {
    focusRef.current = document.activeElement as HTMLElement;
  }, []);

  const restoreFocus = React.useCallback(() => {
    FocusManager.restoreFocus(focusRef.current);
  }, []);

  return { saveFocus, restoreFocus };
}

// Hook for screen reader announcements
export function useScreenReaderAnnouncements() {
  const announce = React.useCallback(
    (message: string, priority: "polite" | "assertive" = "polite") => {
      ScreenReaderUtils.announceToScreenReader(message, priority);
    },
    [],
  );

  return { announce };
}