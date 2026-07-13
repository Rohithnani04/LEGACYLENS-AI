/**
 * Unit tests for LoadingState component
 */

import { render, screen } from '@testing-library/react';
import LoadingState from '@/components/ui/LoadingState';

describe('LoadingState', () => {
  it('renders with default message', () => {
    render(<LoadingState />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('renders with custom message', () => {
    render(<LoadingState message="Analyzing code..." />);
    expect(screen.getByText('Analyzing code...')).toBeInTheDocument();
  });

  it('renders with small size', () => {
    const { container } = render(<LoadingState size="sm" />);
    expect(container.querySelector('.cds--loading--small')).toBeInTheDocument();
  });
});

// Made with Bob
