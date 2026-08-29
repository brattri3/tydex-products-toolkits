import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AppSelect } from './AppSelect';
import '@testing-library/jest-dom';

describe('AppSelect', () => {
  const options = [
    { value: 'opt1', label: 'Option 1' },
    { value: 'opt2', label: 'Option 2' },
    { value: 'opt3', label: 'Option 3', disabled: true },
  ];

  it('renders label and options correctly', () => {
    const onChange = vi.fn();
    render(<AppSelect label="Test Select" value="opt1" onChange={onChange} options={options} />);

    expect(screen.getByText('Test Select')).toBeInTheDocument();
    expect(screen.getByRole('combobox')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Option 1' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Option 2' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Option 3' })).toBeInTheDocument();
  });

  it('calls onChange when user selects an option', () => {
    const onChange = vi.fn();
    render(<AppSelect label="Choose Mode" value="opt1" onChange={onChange} options={options} />);

    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'opt2' } });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('opt2');
  });

  it('respects the disabled state', () => {
    const onChange = vi.fn();
    render(
      <AppSelect
        label="Disabled Select"
        value="opt1"
        onChange={onChange}
        options={options}
        disabled={true}
      />
    );

    const select = screen.getByRole('combobox');
    expect(select).toBeDisabled();
  });

  it('renders tooltip when tooltipText is provided', () => {
    const onChange = vi.fn();
    const { container } = render(
      <AppSelect
        label="Tooltip Select"
        value="opt1"
        onChange={onChange}
        options={options}
        tooltipText="Helpful explanation"
      />
    );

    const helpIcon = container.querySelector('.cursor-help');
    expect(helpIcon).toBeInTheDocument();
  });

  it('renders placeholder option when provided', () => {
    const onChange = vi.fn();
    render(
      <AppSelect value="" onChange={onChange} options={options} placeholder="Select an option..." />
    );

    expect(screen.getByText('Select an option...')).toBeInTheDocument();
  });
});
