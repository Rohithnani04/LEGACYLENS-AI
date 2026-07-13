/**
 * EmptyState Component
 * Reusable empty state with icon and action button
 */

'use client';

import { Button } from '@carbon/react';
import { Add } from '@carbon/icons-react';

interface EmptyStateProps {
  icon?: React.ComponentType<any>;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export default function EmptyState({ 
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-12 min-h-[400px] text-center">
      {Icon && (
        <div className="mb-4 text-gray-400">
          <Icon size={64} />
        </div>
      )}
      <h3 className="text-xl font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 max-w-md mb-6">{description}</p>
      {actionLabel && onAction && (
        <Button
          kind="primary"
          size="lg"
          renderIcon={Add}
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

// Made with Bob
