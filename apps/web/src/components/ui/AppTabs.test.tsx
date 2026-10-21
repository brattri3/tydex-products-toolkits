import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AppTabs } from './AppTabs';
import '@testing-library/jest-dom';

describe('AppTabs', () => {
  const tabs = [
    { id: 'tab1', label: 'Broadband' },
    { id: 'tab2', label: 'Attenuator' },
    { id: 'tab3', label: 'Constructor' },
  ];

  it('renders all tab items and highlights the active one', () => {
    const handleChange = vi.fn();
    render(<AppTabs tabs={tabs} activeTab="tab1" onChange={handleChange} />);

    expect(screen.getByText('Broadband')).toBeInTheDocument();
    expect(screen.getByText('Attenuator')).toBeInTheDocument();
    expect(screen.getByText('Constructor')).toBeInTheDocument();

    const broadbandTab = screen.getByRole('button', { name: /broadband/i });
    expect(broadbandTab).toHaveClass('text-dusty-100');
  });

  it('triggers onChange when inactive tab is clicked', () => {
    const handleChange = vi.fn();
    render(<AppTabs tabs={tabs} activeTab="tab1" onChange={handleChange} />);

    const attenuatorTab = screen.getByRole('button', { name: /attenuator/i });
    fireEvent.click(attenuatorTab);
    expect(handleChange).toHaveBeenCalledWith('tab2');
  });
});
