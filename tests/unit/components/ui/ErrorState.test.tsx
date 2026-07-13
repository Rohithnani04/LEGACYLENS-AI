/**
 * Unit tests for ErrorState component
 */

import { render, screen, fireEvent } from '@testing-library/react';
import ErrorState from '@/components/ui/ErrorState';

describe('ErrorState', () => {
  it('renders with error message', () => {
    render(<ErrorState message="Something went wrong" />);
    expect(screen.getByText('Error')).toBeInTheDocument();
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
  });

  it('renders with custom title', () => {
    render(<ErrorState title="Custom Error" message="Error details" />);
    expect(screen.getByText('Custom Error')).toBeInTheDocument();
  });

  it('shows retry button when onRetry is provided', () => {
    const onRetry = jest.fn();
    render(<ErrorState message="Error" onRetry={onRetry} />);
    
    const retryButton = screen.getByText('Try Again');
    expect(retryButton).toBeInTheDocument();
    
    fireEvent.click(retryButton);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('hides retry button when showRetry is false', () => {
    render(<ErrorState message="Error" showRetry={false} />);
    expect(screen.queryByText('Try Again')).not.toBeInTheDocument();
  });
});

// Made with Bob
