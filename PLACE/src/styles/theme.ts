export const theme = {
  colors: {
    // Primary accents
    brand: {
      purple: '#6d28d9',
      pink: '#db2777'
    },
    
    // Backgrounds
    backgrounds: {
      app: '#1A1A1A',
      card: '#080808',
      sidebar: '#050505'
    },

    // Text colors
    text: {
      primary: '#E6F1FF',
      secondary: '#94A3B8',
      tertiary: '#64748B'
    },

    // Status colors
    status: {
      active: '#0ea5e9',
      pending: '#f59e0b',
      delayed: '#f97316',
      cancelled: '#e11d48',
      completed: '#84cc16'
    },

    // Chart colors
    chart: {
      views: '#60a5fa',
      earnings: '#2dd4bf',
      impressions: '#a78bfa',
      clicks: '#fbbf24',
      conversions: '#34d399',
      axisStroke: '#8B5CF6',
      gridStroke: '#7c3aed99',
      tooltipBackground: 'rgba(30, 41, 59, 0.9)',
      tooltipText: '#E6F1FF'
    }
  },

  // Typography
  typography: {
    sizes: {
      xs: '0.75rem',
      sm: '0.875rem',
      base: '1rem',
      lg: '1.125rem',
      xl: '1.25rem',
      '2xl': '1.5rem',
      '3xl': '1.875rem',
      '4xl': '2.25rem'
    },
    weights: {
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700
    }
  },

  // Layout
  layout: {
    container: 'mx-auto px-4 sm:px-6 lg:px-8',
    padding: {
      page: 'p-6',
      card: 'p-5',
      sidebar: 'p-4'
    },
    margins: {
      section: 'space-y-8',
      element: 'space-x-4'
    },
    sidebarWidth: 'w-64'
  },

  // Gradients
  gradients: {
    primary: {
      from: '#8B5CF6',
      via: '#DB2777',
      to: '#EC4899'
    }
  }
};
