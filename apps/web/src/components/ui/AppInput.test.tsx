import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AppInput } from './AppInput';
import '@testing-library/jest-dom';

describe('AppInput', () => {
  it('renders label, unit and formatted numeric value', () => {
    const handleChange = vi.fn();
    render(
      <AppInput label="Wavelength" unit="μm" value={100} precision={2} onChange={handleChange} />
    );

    expect(screen.getByText('Wavelength')).toBeInTheDocument();
    expect(screen.getByText('μm')).toBeInTheDocument();
    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.value).toBe('100.00');
    expect(input).toHaveClass('tabular-nums');
  });

  it('updates value on change and evaluates simple math expressions', () => {
    const handleChange = vi.fn();
    render(<AppInput label="Angle" unit="deg" value={45} precision={1} onChange={handleChange} />);

    const input = screen.getByRole('textbox') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '90' } });
    expect(handleChange).toHaveBeenCalledWith(90);

    fireEvent.change(input, { target: { value: '45+15' } });
    expect(handleChange).toHaveBeenCalledWith(60);
  });

  it('handles arrow key stepping', () => {
    const handleChange = vi.fn();
    render(
      <AppInput label="Thickness" value={1.0} step={0.1} precision={1} onChange={handleChange} />
    );

    const input = screen.getByRole('textbox');
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(handleChange).toHaveBeenCalledWith(1.1);

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(handleChange).toHaveBeenCalledWith(0.9);
  });

  it('renders locked state as disabled textbox', () => {
    const handleChange = vi.fn();
    render(<AppInput label="Locked Field" value={50} isLocked onChange={handleChange} />);

    const input = screen.getByRole('textbox');
    expect(input).toBeDisabled();
  });
});
