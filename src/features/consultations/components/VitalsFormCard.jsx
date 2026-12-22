import React from 'react';
import { Activity, Heart, Thermometer, Wind, Zap, Scale, Ruler } from 'lucide-react';
import { Input } from '@/components/ui/Input';

export const VitalsFormCard = ({ vitals, onChange }) => {
  const handleInputChange = (field, value) => {
    onChange({
      ...vitals,
      [field]: value,
    });
  };

  return (
    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/40 space-y-3">
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <Activity className="w-4 h-4 text-primary-600 dark:text-primary-400" />
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
          Patient Vital Signs
        </h4>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <Input
          label="Blood Pressure (BP)"
          placeholder="120/80 mmHg"
          value={vitals.bp || ''}
          onChange={(e) => handleInputChange('bp', e.target.value)}
          leftIcon={Activity}
        />

        <Input
          label="Pulse Rate"
          placeholder="72 bpm"
          value={vitals.pulse || ''}
          onChange={(e) => handleInputChange('pulse', e.target.value)}
          leftIcon={Heart}
        />

        <Input
          label="Temperature"
          placeholder="98.6 °F"
          value={vitals.temperature || ''}
          onChange={(e) => handleInputChange('temperature', e.target.value)}
          leftIcon={Thermometer}
        />

        <Input
          label="SpO2 Saturation"
          placeholder="99 %"
          value={vitals.spo2 || ''}
          onChange={(e) => handleInputChange('spo2', e.target.value)}
          leftIcon={Zap}
        />

        <Input
          label="Weight"
          placeholder="68 kg"
          value={vitals.weight || ''}
          onChange={(e) => handleInputChange('weight', e.target.value)}
          leftIcon={Scale}
        />

        <Input
          label="Height"
          placeholder="172 cm"
          value={vitals.height || ''}
          onChange={(e) => handleInputChange('height', e.target.value)}
          leftIcon={Ruler}
        />

        <Input
          label="Resp Rate"
          placeholder="16 bpm"
          value={vitals.respRate || ''}
          onChange={(e) => handleInputChange('respRate', e.target.value)}
          leftIcon={Wind}
        />
      </div>
    </div>
  );
};

export default VitalsFormCard;
