import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { InputPanel } from './InputPanel';
import { AppState } from '../types';
import '@testing-library/jest-dom';

// Mock react-i18next
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en' },
  }),
}));

describe('InputPanel', () => {
  const defaultState: AppState = {
    inputAzimuth: 0,
    inputEllipticity: 0,
    targetAzimuth: 45,
    targetEllipticity: 0,
    targetAzimuthDev: 0.5,
    targetEllipticityDev: 0.05,
    wlStart: 100,
    wlEnd: 200,
    optMode: 'achromatic',
    priority: 'accuracy',
    angleError: 1.0,
    bwThresh: 0.1,
    autoRecalculate: false,
    angles: [],
    enableBootstrap: false,
    enablePoincare: true,
    reachabilityPts: 2000,
    thicknessesString: '2.5, 3.0',
    materialName: 'Quartz',
    bootstrapIters: 50,
    sparsePts: 5,
    optPoints: 50,
    weightEll: 1.0,
    weightAz: 1.0,
    weightPur: 0.5,
    useFlatness: false,
    flatnessWeight: 0.5,
    useRobustness: false,
    robustnessWeight: 0.5,
    plotWlStart: 100,
    plotWlEnd: 200,
    plotWlPoints: 100,
    showExperimentalOverlay: false,
    experimentalData: null,
    experimentalWindowSize: 500,
    useExperimentalGating: true,
    expSourceType: 'tds',
    expAzimuthOffset: 0,
    expAzimuthFlip: false,
    expAzimuthUnfold: false,
    wlMin: 50,
    wlMax: 300,
    displayUnit: 'um',
    azimuthUnit: 'deg',
    plateAngleUnit: 'deg',
    ellipticityUnit: 'a/b',
  };

  const setup = (props = {}) => {
    const onChange = vi.fn();
    const onCalculate = vi.fn();
    const onRecalculate = vi.fn();

    const { container } = render(
      <InputPanel
        state={{ ...defaultState, ...props }}
        onChange={onChange}
        onCalculate={onCalculate}
        onRecalculate={onRecalculate}
      />
    );

    return { onChange, onCalculate, onRecalculate, container };
  };

  it('renders input sections correctly', () => {
    setup();
    expect(screen.getByText('lbl_input_state')).toBeInTheDocument();
    expect(screen.getByText('lbl_target_pol')).toBeInTheDocument();
    expect(screen.getByText('lbl_opt_mode')).toBeInTheDocument();
  });

  it('calls onCalculate when the Calculate button is clicked', () => {
    const { onCalculate } = setup();
    const button = screen.getByText('btn_calculate');
    fireEvent.click(button);
    expect(onCalculate).toHaveBeenCalledTimes(1);
  });

  it('calls onChange when values are updated', () => {
    const { onChange, container } = setup();
    const inputs = container.querySelectorAll('input');
    expect(inputs.length).toBeGreaterThan(0);
    fireEvent.change(inputs[0], { target: { value: '10' } });

    expect(onChange).toHaveBeenCalled();
  });

  it('applies input polarization presets correctly', () => {
    const { onChange } = setup();
    const vButtons = screen.getAllByRole('button', { name: 'V' });
    // First 'V' button is in Input State section
    fireEvent.click(vButtons[0]);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        inputAzimuth: 90,
        inputEllipticity: 0,
        isInputAzimuthValid: true,
        isInputEllipticityValid: true,
      })
    );

    const rcpButtons = screen.getAllByRole('button', { name: 'RCP' });
    fireEvent.click(rcpButtons[0]);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        inputAzimuth: 0,
        inputEllipticity: 1,
        isInputAzimuthValid: true,
        isInputEllipticityValid: true,
      })
    );
  });

  it('applies target polarization presets correctly', () => {
    const { onChange } = setup();
    const lcpButtons = screen.getAllByRole('button', { name: 'LCP' });
    // Second 'LCP' button is in Target Polarization section
    fireEvent.click(lcpButtons[1]);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        targetAzimuth: 0,
        targetEllipticity: -1,
        isTargetAzimuthValid: true,
        isTargetEllipticityValid: true,
      })
    );

    const diagButtons = screen.getAllByRole('button', { name: '+45°' });
    fireEvent.click(diagButtons[1]);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        targetAzimuth: 45,
        targetEllipticity: 0,
        isTargetAzimuthValid: true,
        isTargetEllipticityValid: true,
      })
    );
  });

  it('converts preset units when azimuthUnit is rad and ellipticityUnit is deg', () => {
    const { onChange } = setup({
      azimuthUnit: 'rad',
      ellipticityUnit: 'deg',
    });

    const vButtons = screen.getAllByRole('button', { name: 'V' });
    fireEvent.click(vButtons[0]);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        inputAzimuth: 1.571, // 90 deg -> 1.571 rad
        inputEllipticity: 0,
      })
    );

    const rcpButtons = screen.getAllByRole('button', { name: 'RCP' });
    fireEvent.click(rcpButtons[0]);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        inputAzimuth: 0,
        inputEllipticity: 45, // +1.0 -> 45 deg
      })
    );
  });

  it('handles AppSelect changes for optimization mode and priority', () => {
    const { onChange } = setup();
    const selects = screen.getAllByRole('combobox');
    expect(selects.length).toBeGreaterThanOrEqual(2);

    // Change mode
    fireEvent.change(selects[0], { target: { value: 'mono' } });
    expect(onChange).toHaveBeenCalledWith({ optMode: 'mono' });

    // Change priority
    fireEvent.change(selects[1], { target: { value: 'stability' } });
    expect(onChange).toHaveBeenCalledWith({ priority: 'stability' });
  });
});
