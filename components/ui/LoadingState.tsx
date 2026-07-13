/**
 * LoadingState Component
 * Reusable loading state with Carbon Loading component
 */

'use client';

import { Loading } from '@carbon/react';

interface LoadingStateProps {
  message?: string;
  size?: 'sm' | 'md' | 'lg';
}

export default function LoadingState({ 
  message = 'Loading...', 
  size = 'md' 
}: LoadingStateProps) {
  const sizeMap = {
    sm: 'small',
    md: 'default',
    lg: 'default',
  };

  return (
    <div className="flex flex-col items-center justify-center p-8 min-h-[200px]">
      <Loading 
        description={message} 
        withOverlay={false}
        small={size === 'sm'}
      />
      <p className="text-gray-600 mt-4">{message}</p>
    </div>
  );
}

// Made with Bob
