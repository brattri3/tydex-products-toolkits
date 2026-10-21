import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HomePage } from './HomePage';
import '@testing-library/jest-dom';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Mock react-i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, defaultVal?: string) => defaultVal || key,
    i18n: { language: 'en' },
  }),
}));

describe('HomePage Bento Grid Architecture', () => {
  const renderHomePage = () => {
    return render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );
  };

  it('renders hero title, subtitle, and branding badge', () => {
    renderHomePage();

    expect(screen.getByTestId('hero-badge')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.getByTestId('hero-subtitle')).toBeInTheDocument();
    expect(screen.getByTestId('landing-footer')).toBeInTheDocument();
  });

  it('renders all 4 Bento Grid cards with correct test IDs', () => {
    renderHomePage();

    expect(screen.getByTestId('bento-broadband')).toBeInTheDocument();
    expect(screen.getByTestId('bento-attenuator')).toBeInTheDocument();
    expect(screen.getByTestId('bento-constructor')).toBeInTheDocument();
    expect(screen.getByTestId('bento-platform-strip')).toBeInTheDocument();
  });

  it('supports mousemove radial hover glow tracking without errors', () => {
    renderHomePage();

    const broadbandCard = screen.getByTestId('bento-broadband');
    fireEvent.mouseMove(broadbandCard, { clientX: 150, clientY: 80 });

    const attenuatorCard = screen.getByTestId('bento-attenuator');
    fireEvent.mouseMove(attenuatorCard, { clientX: 100, clientY: 50 });

    const constructorCard = screen.getByTestId('bento-constructor');
    fireEvent.mouseMove(constructorCard, { clientX: 80, clientY: 40 });
  });

  it('supports 4-state focus and keyboard Enter / Space activation', () => {
    renderHomePage();
    mockNavigate.mockClear();

    const broadbandCard = screen.getByTestId('bento-broadband');
    expect(broadbandCard).toHaveAttribute('tabIndex', '0');
    expect(broadbandCard).toHaveAttribute('role', 'button');

    // Focus and Enter
    broadbandCard.focus();
    expect(broadbandCard).toHaveFocus();
    fireEvent.keyDown(broadbandCard, { key: 'Enter' });
    expect(mockNavigate).toHaveBeenCalledWith('/broadband');

    // Space on Attenuator
    mockNavigate.mockClear();
    const attenuatorCard = screen.getByTestId('bento-attenuator');
    attenuatorCard.focus();
    expect(attenuatorCard).toHaveFocus();
    fireEvent.keyDown(attenuatorCard, { key: ' ' });
    expect(mockNavigate).toHaveBeenCalledWith('/attenuator');

    // Click on Constructor
    mockNavigate.mockClear();
    const constructorCard = screen.getByTestId('bento-constructor');
    fireEvent.click(constructorCard);
    expect(mockNavigate).toHaveBeenCalledWith('/constructor');
  });

  it('renders tabular monospace metrics and capability chips', () => {
    renderHomePage();

    const metricValues = screen.getAllByTestId('bento-metric-val');
    expect(metricValues.length).toBeGreaterThanOrEqual(7);

    for (const val of metricValues) {
      expect(val).toHaveClass('font-mono');
      expect(val).toHaveClass('tabular-nums');
    }

    const tags = screen.getAllByTestId('bento-tag');
    expect(tags.length).toBe(3);

    const features = screen.getAllByTestId('bento-feature');
    expect(features.length).toBe(5);
  });

  it('renders pure SVG micro-visuals inside cards', () => {
    const { container } = renderHomePage();

    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBeGreaterThanOrEqual(3);
  });
});
