/**
 * ErrorState Component
 * Reusable error state with retry functionality
 */

'use client';

import { InlineNotification, Button } from '@carbon/react';
import { Renew } from '@carbon/icons-react';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  showRetry?: boolean;
}

export default function ErrorState({ 
  title = 'Error',
  message,
  onRetry,
  showRetry = true,
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-8 min-h-[200px]">
      <InlineNotification
        kind="error"
        title={title}
        subtitle={message}
        lowContrast
        hideCloseButton
      />
      {showRetry && onRetry && (
        <Button
          kind="tertiary"
          size="md"
          renderIcon={Renew}
          onClick={onRetry}
          className="mt-4"
        >
          Try Again
        </Button>
      )}
    </div>
  );
}

// Made with Bob
