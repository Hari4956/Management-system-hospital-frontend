import React from 'react';
import { Pill, Plus, Trash2, Info } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import MedicineSearchInput from './MedicineSearchInput';

// Default dose when a medicine is picked and the dosage is still empty.
const DEFAULT_DOSAGE = {
  Tablet: '1 Tab',
  Capsule: '1 Cap',
  Syrup: '5 ml',
  Drops: '2 drops',
  Injection: '1 Inj',
  Cream: 'Apply thin layer',
  Inhaler: '2 puffs',
  Powder: '1 sachet',
};

export const PrescriptionBuilder = ({ medicines = [], onChange }) => {
  const handleAddMedicine = () => {
    onChange([
      ...medicines,
      {
        medicineId: null,
        medicineName: '',
        strength: '',
        dosage: '',
        frequency: '1-0-1',
        duration: '',
        morning: true,
        afternoon: false,
        night: true,
        timing: 'After Food',
        instructions: '',
      },
    ]);
  };

  const handleRemoveMedicine = (index) => {
    const updated = medicines.filter((_, i) => i !== index);
    onChange(updated);
  };

  const handleFieldChange = (index, field, value) => handleFieldsChange(index, { [field]: value });

  const handleFieldsChange = (index, patch) => {
    const updated = [...medicines];
    updated[index] = { ...updated[index], ...patch };
    onChange(updated);
  };

  // Picked from the pharmacy catalogue: link the row and fill strength / a default dose.
  const handlePickMedicine = (index, med) => {
    const row = medicines[index] || {};
    handleFieldsChange(index, {
      medicineId: med._id,
      medicineName: med.medicineName,
      strength: med.strength || row.strength || '',
      dosage: row.dosage || DEFAULT_DOSAGE[med.medicineType] || '',
      inStock: med.inStock,
    });
  };

  return (
    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <Pill className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
            Prescription Rx Builder ({medicines.length} Items)
          </h4>
        </div>
        <Button size="sm" variant="outline" onClick={handleAddMedicine} leftIcon={Plus}>
          Add Medicine Row
        </Button>
      </div>

      {medicines.length === 0 ? (
        <div className="p-6 rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-500">
          <Pill className="w-8 h-8 text-slate-400 mx-auto mb-2 opacity-50" />
          <p>No medicines prescribed yet.</p>
          <Button size="sm" variant="ghost" onClick={handleAddMedicine} className="mt-2 text-emerald-600">
            + Click to add first medicine
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {medicines.map((med, idx) => (
            <div
              key={idx}
              className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-3 animate-fade-in relative"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 font-mono">Item #{idx + 1}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveMedicine(idx)}
                  className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer transition-colors"
                  title="Remove Medicine"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Medicine Name & Strength */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <MedicineSearchInput
                    id={`rx-med-${idx}`}
                    value={med.medicineName}
                    linked={!!med.medicineId}
                    onPick={(m) => handlePickMedicine(idx, m)}
                    // Editing the text breaks the catalogue link until a medicine is picked again.
                    onType={(text) => handleFieldsChange(idx, { medicineName: text, medicineId: null, inStock: undefined })}
                  />
                  {med.medicineId ? (
                    <p className={`mt-1 text-[10px] font-semibold ${med.inStock === false ? 'text-rose-600' : 'text-emerald-600 dark:text-emerald-400'}`}>
                      {med.inStock === false ? 'From pharmacy catalogue · currently out of stock' : 'From pharmacy catalogue'}
                    </p>
                  ) : String(med.medicineName || '').trim() ? (
                    <p className="mt-1 text-[10px] font-semibold text-amber-600">
                      Not linked to the pharmacy catalogue · pick from the list so the pharmacy can dispense it
                    </p>
                  ) : null}
                </div>

                <Input
                  label="Strength / Vol"
                  placeholder="500mg / 10ml"
                  value={med.strength}
                  onChange={(e) => handleFieldChange(idx, 'strength', e.target.value)}
                />
              </div>

              {/* Dosage, Duration, Timing */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <Input
                  label="Dosage"
                  placeholder="1 Tab"
                  value={med.dosage}
                  onChange={(e) => handleFieldChange(idx, 'dosage', e.target.value)}
                />

                <Input
                  label="Duration"
                  placeholder="5 Days"
                  value={med.duration}
                  onChange={(e) => handleFieldChange(idx, 'duration', e.target.value)}
                  helperText={String(med.duration || '').trim() ? undefined : 'Lets the pharmacy calculate the quantity'}
                />

                <Select
                  label="Food Timing"
                  options={[
                    { value: 'After Food', label: 'After Food' },
                    { value: 'Before Food', label: 'Before Food' },
                    { value: 'With Food', label: 'With Food' },
                  ]}
                  value={med.timing}
                  onChange={(e) => handleFieldChange(idx, 'timing', e.target.value)}
                />

                {/* Dosage Schedule Matrix Checkboxes */}
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase">Frequency</label>
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                    <label className="flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={med.morning}
                        onChange={(e) => handleFieldChange(idx, 'morning', e.target.checked)}
                        className="rounded text-emerald-600 focus:ring-emerald-500"
                      />
                      <span className="text-[10px] font-bold">Morn</span>
                    </label>
                    <label className="flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={med.afternoon}
                        onChange={(e) => handleFieldChange(idx, 'afternoon', e.target.checked)}
                        className="rounded text-emerald-600 focus:ring-emerald-500"
                      />
                      <span className="text-[10px] font-bold">Noon</span>
                    </label>
                    <label className="flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={med.night}
                        onChange={(e) => handleFieldChange(idx, 'night', e.target.checked)}
                        className="rounded text-emerald-600 focus:ring-emerald-500"
                      />
                      <span className="text-[10px] font-bold">Night</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Instructions */}
              <Input
                placeholder="Special instructions (e.g. Dissolve in warm water before bedtime)"
                value={med.instructions}
                onChange={(e) => handleFieldChange(idx, 'instructions', e.target.value)}
                leftIcon={Info}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PrescriptionBuilder;
