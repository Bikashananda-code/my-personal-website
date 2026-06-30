/**
 * Reusable UI Components for Loading, Error, and Empty States
 */

import React from 'react';
import { AlertCircle, Loader2, InboxX } from 'lucide-react';

/**
 * Loading Spinner Component
 */
export const LoadingSpinner = ({ size = 'md', message = 'Loading...' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12'
  };

  return (
    <div className="flex flex-col items-center justify-center gap-2 p-4">
      <Loader2 className={`${sizeClasses[size]} animate-spin text-cyan-400`} />
      {message && <p className="text-sm text-gray-400">{message}</p>}
    </div>
  );
};

/**
 * Error Alert Component
 */
export const ErrorAlert = ({ 
  error, 
  onDismiss,
  title = 'Error',
  actionLabel,
  onAction
}) => {
  const errorMessage = typeof error === 'string' 
    ? error 
    : error?.message || 'An unexpected error occurred';

  return (
    <div className="bg-red-900/20 border border-red-500/50 rounded-lg p-4 mb-4">
      <div className="flex gap-3">
        <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <h3 className="font-semibold text-red-300 mb-1">{title}</h3>
          <p className="text-red-200 text-sm mb-3">{errorMessage}</p>
          <div className="flex gap-2">
            {actionLabel && onAction && (
              <button
                onClick={onAction}
                className="text-xs px-3 py-1 bg-red-500/20 hover:bg-red-500/30 rounded text-red-300 transition-colors"
              >
                {actionLabel}
              </button>
            )}
            {onDismiss && (
              <button
                onClick={onDismiss}
                className="text-xs px-3 py-1 bg-gray-700/20 hover:bg-gray-700/30 rounded text-gray-300 transition-colors"
              >
                Dismiss
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Empty State Component
 */
export const EmptyState = ({ 
  icon: Icon = InboxX,
  title = 'No items found',
  description = 'Nothing to display here',
  actionLabel,
  onAction,
  image
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      {image ? (
        <img src={image} alt={title} className="w-24 h-24 mb-4 opacity-50" />
      ) : (
        <Icon className="w-16 h-16 mb-4 text-gray-500" />
      )}
      <h3 className="text-lg font-semibold text-gray-300 mb-2">{title}</h3>
      <p className="text-gray-400 text-sm mb-6 max-w-xs">{description}</p>
      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="px-4 py-2 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 rounded-lg transition-colors text-sm font-medium"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};

/**
 * Loading Skeleton Component
 */
export const SkeletonLoader = ({ count = 3, className = '' }) => {
  return (
    <div className={className}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-gray-800/30 rounded-lg h-24 mb-4 animate-pulse"
        />
      ))}
    </div>
  );
};

/**
 * Form Error Component
 */
export const FormError = ({ errors, field }) => {
  if (!errors || !errors[field]) return null;

  return (
    <p className="text-red-400 text-sm mt-1">
      {errors[field]}
    </p>
  );
};

/**
 * Success Toast Notification (can be expanded with toast library)
 */
export const SuccessNotification = ({ message, duration = 3000 }) => {
  const [show, setShow] = React.useState(true);

  React.useEffect(() => {
    const timer = setTimeout(() => setShow(false), duration);
    return () => clearTimeout(timer);
  }, [duration]);

  if (!show) return null;

  return (
    <div className="fixed bottom-4 right-4 bg-green-500/20 border border-green-500/50 rounded-lg p-4 text-green-300 text-sm animate-fade-in">
      {message}
    </div>
  );
};

/**
 * Loading Button Component
 */
export const LoadingButton = ({ 
  loading = false, 
  disabled = false,
  children,
  loadingText = 'Loading...',
  ...props 
}) => {
  return (
    <button
      disabled={loading || disabled}
      className="px-4 py-2 bg-cyan-500/20 hover:bg-cyan-500/30 disabled:opacity-50 disabled:cursor-not-allowed text-cyan-300 rounded-lg transition-colors flex items-center gap-2"
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {loading ? loadingText : children}
    </button>
  );
};

/**
 * Data Loading Container
 * Handles loading, error, and empty states automatically
 */
export const DataContainer = ({
  loading = false,
  error = null,
  data = null,
  isEmpty = false,
  children,
  loadingComponent = <LoadingSpinner />,
  errorComponent,
  emptyComponent,
  onRetry
}) => {
  if (loading) {
    return loadingComponent;
  }

  if (error) {
    return errorComponent || (
      <ErrorAlert
        error={error}
        actionLabel={onRetry ? 'Try again' : undefined}
        onAction={onRetry}
      />
    );
  }

  if (isEmpty || !data) {
    return emptyComponent || <EmptyState />;
  }

  return children;
};

export default {
  LoadingSpinner,
  ErrorAlert,
  EmptyState,
  SkeletonLoader,
  FormError,
  SuccessNotification,
  LoadingButton,
  DataContainer
};
