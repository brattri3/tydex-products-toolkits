import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AppCard } from './AppCard';
import '@testing-library/jest-dom';

describe('AppCard', () => {
  it('renders title, subtitle, header action and children', () => {
    render(
      <AppCard
        title="Simulation Parameters"
        subtitle="Configure device settings"
        headerAction={<button>Export</button>}
      >
        <p>Card body content</p>
      </AppCard>
    );

    expect(screen.getByText('Simulation Parameters')).toBeInTheDocument();
    expect(screen.getByText('Configure device settings')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export/i })).toBeInTheDocument();
    expect(screen.getByText('Card body content')).toBeInTheDocument();
  });
});
