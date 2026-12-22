import React from 'react';
import { FlaskConical } from 'lucide-react';

const AVAILABLE_TESTS = [
  'Blood Test (CBC, LFT, KFT)',
  'Urine Routine & Culture',
  'ECG (Electrocardiogram)',
  'Chest X-Ray',
  'Abdominal Ultrasound',
  'Brain / Spine MRI',
  'Chest / Abdomen CT Scan',
  'HbA1c Blood Sugar Test',
];

export const LabRecommendationCard = ({ selectedTests = [], onChange }) => {
  const handleToggleTest = (testName) => {
    if (selectedTests.includes(testName)) {
      onChange(selectedTests.filter((t) => t !== testName));
    } else {
      onChange([...selectedTests, testName]);
    }
  };

  return (
    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <FlaskConical className="w-4 h-4 text-purple-600 dark:text-purple-400" />
        <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
          Recommended Lab Tests & Diagnostics ({selectedTests.length} Selected)
        </h4>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        {AVAILABLE_TESTS.map((test) => {
          const isSelected = selectedTests.includes(test);
          return (
            <button
              key={test}
              type="button"
              onClick={() => handleToggleTest(test)}
              className={`p-2.5 rounded-lg border text-left font-medium transition-all cursor-pointer flex items-center gap-2 ${
                isSelected
                  ? 'bg-purple-50 dark:bg-purple-950/60 border-purple-300 dark:border-purple-800 text-purple-900 dark:text-purple-200 font-bold shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => {}}
                className="rounded text-purple-600 focus:ring-purple-500 shrink-0"
              />
              <span className="truncate">{test}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default LabRecommendationCard;
