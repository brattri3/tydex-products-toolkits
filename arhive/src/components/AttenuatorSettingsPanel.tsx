import React from 'react';
import { X, Save } from 'lucide-react';
import { FormSection, RadioGroup } from './SettingsControls';

export interface AttenuatorSettingsPanelProps {
  noiseMethod: 'dark' | 'hf';
  onChange: (updates: any) => void;
  onClose: () => void;
}

export const AttenuatorSettingsPanel: React.FC<AttenuatorSettingsPanelProps> = ({ 
  noiseMethod, onChange, onClose 
}) => {
  return (
    <>
      <div className="fixed inset-0 bg-dusty-100/20 dark:bg-midnight-900/80 backdrop-blur-sm z-40" onClick={onClose} />
      
      <div className="fixed right-0 top-0 bottom-0 w-full sm:w-[450px] bg-dusty-800 dark:bg-midnight-800 shadow-2xl z-50 flex flex-col transform transition-transform duration-300">
        <div className="px-6 py-4 border-b border-dusty-600 dark:border-midnight-600 flex items-center justify-between bg-dusty-900 dark:bg-midnight-900">
          <h2 className="text-lg font-bold text-dusty-100 dark:text-midnight-100">Attenuator Settings</h2>
          <button onClick={onClose} className="p-1 hover:bg-dusty-700 dark:hover:bg-midnight-700 rounded-md text-dusty-400 dark:text-midnight-400 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 overflow-x-hidden">
          <FormSection title="Dynamic Range Evaluation">
            <div className="flex flex-col gap-3 mb-2">
              <label className="text-xs font-semibold text-dusty-400 dark:text-midnight-400">Noise Method</label>
              <RadioGroup 
                value={noiseMethod} 
                onChange={(v: 'dark' | 'hf') => onChange({ noiseMethod: v })}
                options={[
                  { value: 'dark', label: 'Dark Signal' },
                  { value: 'hf', label: 'Noise Floor' }
                ]}
              />
            </div>
          </FormSection>
        </div>

        <div className="px-6 py-4 border-t border-dusty-600 dark:border-midnight-600 bg-dusty-800 dark:bg-midnight-800 flex justify-end gap-3 shadow-[0_-4px_10px_rgba(0,0,0,0.02)]">
          <button 
            onClick={onClose}
            className="flex items-center justify-center px-6 py-2 bg-teal dark:bg-teal hover:bg-teal-hover dark:hover:bg-teal-hover text-white font-medium rounded-lg transition-colors"
          >
            <Save size={16} className="mr-2" />
            Close & Apply
          </button>
        </div>
      </div>
    </>
  );
};
