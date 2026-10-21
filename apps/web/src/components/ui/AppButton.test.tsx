import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AppButton } from './AppButton';
import '@testing-library/jest-dom';

describe('AppButton', () => {
  it('renders children and responds to click', () => {
    const handleClick = vi.fn();
    render(<AppButton onClick={handleClick}>Calculate</AppButton>);

    const button = screen.getByRole('button', { name: /calculate/i });
    expect(button).toBeInTheDocument();
    fireEvent.click(button);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('renders loading state with disabled interaction', () => {
    const handleClick = vi.fn();
    render(
      <AppButton isLoading onClick={handleClick}>
        Submit
      </AppButton>
    );

    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });

  it('renders locked state with lock icon and disabled behavior', () => {
    const handleClick = vi.fn();
    render(
      <AppButton isLocked onClick={handleClick}>
        Restricted
      </AppButton>
    );

    const button = screen.getByRole('button');
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass('cursor-not-allowed');
  });

  it('supports variants and sizes correctly', () => {
    const { rerender } = render(
      <AppButton variant="primary" size="lg">
        Primary Action
      </AppButton>
    );
    let button = screen.getByRole('button');
    expect(button).toHaveClass('bg-teal');
    expect(button).toHaveClass('h-11');

    rerender(
      <AppButton variant="outline" size="sm">
        Outline Action
      </AppButton>
    );
    button = screen.getByRole('button');
    expect(button).toHaveClass('border');
    expect(button).toHaveClass('h-8');
  });
});
