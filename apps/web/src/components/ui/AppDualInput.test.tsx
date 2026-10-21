import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AppDualInput } from './AppDualInput';
import '@testing-library/jest-dom';

describe('AppDualInput', () => {
  it('renders value and tolerance inputs with tabular nums', () => {
    const handleChange = vi.fn();
    render(
      <AppDualInput
        label="Thickness ± Tolerance"
        unit="mm"
        value={2.5}
        tolerance={0.05}
        precision={2}
        tolPrecision={2}
        onChange={handleChange}
      />
    );

    expect(screen.getByText('Thickness ± Tolerance')).toBeInTheDocument();
    expect(screen.getByText('mm')).toBeInTheDocument();
    expect(screen.getByText('±')).toBeInTheDocument();

    const inputs = screen.getAllByRole('textbox') as HTMLInputElement[];
    expect(inputs).toHaveLength(2);
    expect(inputs[0].value).toBe('2.50');
    expect(inputs[1].value).toBe('0.05');
    expect(inputs[0]).toHaveClass('tabular-nums');
    expect(inputs[1]).toHaveClass('tabular-nums');
  });

  it('updates value and tolerance independently', () => {
    const handleChange = vi.fn();
    render(
      <AppDualInput
        label="Frequency"
        unit="THz"
        value={1.0}
        tolerance={0.1}
        precision={1}
        tolPrecision={1}
        onChange={handleChange}
      />
    );

    const inputs = screen.getAllByRole('textbox');
    fireEvent.change(inputs[0], { target: { value: '1.5' } });
    fireEvent.keyDown(inputs[0], { key: 'Enter' });
    expect(handleChange).toHaveBeenCalledWith(1.5, 0.1);

    fireEvent.change(inputs[1], { target: { value: '0.2' } });
    fireEvent.keyDown(inputs[1], { key: 'Enter' });
    expect(handleChange).toHaveBeenCalledWith(1.0, 0.2);
  });
});
