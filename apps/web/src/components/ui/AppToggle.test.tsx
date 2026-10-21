import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AppToggle } from './AppToggle';
import '@testing-library/jest-dom';

describe('AppToggle', () => {
  it('renders label and handles change events', () => {
    const handleChange = vi.fn();
    render(<AppToggle checked={false} onChange={handleChange} label="Achromatic Mode" />);

    expect(screen.getByText('Achromatic Mode')).toBeInTheDocument();
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).not.toBeChecked();

    fireEvent.click(checkbox);
    expect(handleChange).toHaveBeenCalledWith(true);
  });

  it('respects disabled state', () => {
    const handleChange = vi.fn();
    render(<AppToggle checked={true} onChange={handleChange} label="Locked Toggle" isDisabled />);

    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toBeDisabled();
    fireEvent.click(checkbox);
    expect(handleChange).not.toHaveBeenCalled();
  });
});
