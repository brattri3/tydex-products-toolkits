import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AppStatCard } from './AppStatCard';
import '@testing-library/jest-dom';

describe('AppStatCard', () => {
  it('renders title, value with tabular-nums, unit, and description', () => {
    render(
      <AppStatCard
        title="RMS Retardance Error"
        value="0.042"
        unit="rad"
        description="Calculated across 0.1–3.0 THz"
      />
    );

    expect(screen.getByText('RMS Retardance Error')).toBeInTheDocument();
    const valueEl = screen.getByText('0.042');
    expect(valueEl).toBeInTheDocument();
    expect(valueEl).toHaveClass('tabular-nums');
    expect(valueEl).toHaveClass('font-mono');
    expect(screen.getByText('rad')).toBeInTheDocument();
    expect(screen.getByText('Calculated across 0.1–3.0 THz')).toBeInTheDocument();
  });
});
