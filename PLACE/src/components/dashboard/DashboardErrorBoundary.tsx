"use client";

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, RefreshCw, ArrowLeft } from 'lucide-react';

interface DashboardErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  componentName?: string;
  onBack?: () => void;
}

interface DashboardErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorId: string;
}

export class DashboardErrorBoundary extends Component<DashboardErrorBoundaryProps, DashboardErrorBoundaryState> {
  constructor(props: DashboardErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorId: Math.random().toString(36).substring(2, 9)
    };
  }

  static getDerivedStateFromError(error: Error): Partial<DashboardErrorBoundaryState> {
    return {
      hasError: true,
      error,
      errorId: Math.random().toString(36).substring(2, 9)
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const { componentName = 'Dashboard Component' } = this.props;

    /* TODO: S28 — replace with structured logger */

    // Log to external service in production
    if (process.env.NODE_ENV === 'production') {
      // TODO: Send to error tracking service (Sentry, LogRocket, etc.)
      /* TODO: S28 — replace with structured logger */
    }

    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorId: Math.random().toString(36).substring(2, 9)
    });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const { componentName = 'Dashboard Component' } = this.props;

      return (
        <Card className="border-red-200 dark:border-red-800">
          <CardHeader className="pb-3">
            <div className="flex items-center space-x-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
              </div>
              <CardTitle className="text-lg text-red-700 dark:text-red-400">
                {componentName} Error
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              We encountered an issue loading this component. This has been logged and our team will investigate.
            </p>

            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={this.handleReset}
                className="gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Try Again
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => window.location.reload()}
                className="gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Refresh Page
              </Button>

              {this.props.onBack && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={this.props.onBack}
                  className="gap-2"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Go Back
                </Button>
              )}
            </div>

            {process.env.NODE_ENV === 'development' && this.state.error && (
              <details className="mt-4">
                <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                  Error Details (Development Only)
                </summary>
                <div className="mt-2 p-3 bg-muted/50 rounded-md overflow-auto max-h-32">
                  <p className="text-xs font-mono text-red-600 dark:text-red-400 mb-2">
                    {this.state.error.message}
                  </p>
                  <pre className="text-xs text-muted-foreground overflow-auto whitespace-pre-wrap">
                    {this.state.error.stack}
                  </pre>
                </div>
              </details>
            )}

            <p className="text-xs text-muted-foreground">
              Error ID: {this.state.errorId}
            </p>
          </CardContent>
        </Card>
      );
    }

    return this.props.children;
  }
}

// Specific fallback components for different dashboard sections
export const StatCardFallback: React.FC<{ title?: string }> = ({ title = "Statistic" }) => (
  <Card className="border-amber-200 dark:border-amber-800">
    <CardContent className="p-6">
      <div className="flex items-center space-x-2 mb-2">
        <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
        <span className="text-sm font-medium text-amber-700 dark:text-amber-400">
          Unable to load {title}
        </span>
      </div>
      <div className="text-2xl font-bold text-muted-foreground">--</div>
      <p className="text-xs text-muted-foreground mt-1">Data temporarily unavailable</p>
    </CardContent>
  </Card>
);

export const ChartFallback: React.FC<{ title?: string }> = ({ title = "Chart" }) => (
  <Card>
    <CardHeader>
      <CardTitle>{title}</CardTitle>
    </CardHeader>
    <CardContent>
      <div className="h-[300px] flex items-center justify-center bg-muted/20 rounded-lg">
        <div className="text-center space-y-2">
          <AlertCircle className="h-8 w-8 mx-auto text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Chart data unavailable</p>
          <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </div>
      </div>
    </CardContent>
  </Card>
);

export const JobListFallback: React.FC = () => (
  <Card>
    <CardHeader>
      <CardTitle>Recent Jobs</CardTitle>
    </CardHeader>
    <CardContent>
      <div className="space-y-3">
        <div className="flex items-center space-x-2 text-amber-600 dark:text-amber-400">
          <AlertCircle className="h-4 w-4" />
          <span className="text-sm font-medium">Unable to load recent jobs</span>
        </div>
        <p className="text-xs text-muted-foreground">
          Job data is temporarily unavailable. Please try refreshing the page.
        </p>
        <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>
    </CardContent>
  </Card>
);

// Higher-order component for wrapping dashboard components
export function withDashboardErrorBoundary<T extends object>(
  WrappedComponent: React.ComponentType<T>,
  componentName?: string,
  fallback?: ReactNode
) {
  const ComponentWithErrorBoundary = (props: T) => (
    <DashboardErrorBoundary
      componentName={componentName}
      fallback={fallback}
    >
      <WrappedComponent {...props} />
    </DashboardErrorBoundary>
  );

  ComponentWithErrorBoundary.displayName = `withDashboardErrorBoundary(${componentName || WrappedComponent.displayName || WrappedComponent.name})`;

  return ComponentWithErrorBoundary;
}

export default DashboardErrorBoundary;