import React, { useEffect, useState } from 'react';
import { Sparkles, Plus, Trash2, Search } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import procedureService from '@/features/procedures/services/procedureService';
import { useDebouncedValue, useLatestRequest, money } from '@/features/patients/utils/listHelpers';

export const ProcedurePickerCard = ({ procedures = [], onChange }) => {
  const [activeIndex, setActiveIndex] = useState(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const debouncedQuery = useDebouncedValue(query, 250);
  const lookupReq = useLatestRequest();

  useEffect(() => {
    if (activeIndex === null) return undefined;
    const reqId = lookupReq.next();
    procedureService
      .lookupProcedures(debouncedQuery.trim())
      .then((res) => {
        if (!lookupReq.isLatest(reqId)) return;
        setResults(res?.success ? res.data || [] : []);
      })
      .catch(() => {
        if (lookupReq.isLatest(reqId)) setResults([]);
      });
    return undefined;
  }, [activeIndex, debouncedQuery, lookupReq]);

  const handleAddRow = () => {
    onChange([...procedures, { procedureId: null, procedureName: '', notes: '' }]);
  };

  const handleRemoveRow = (index) => {
    onChange(procedures.filter((_, i) => i !== index));
    if (activeIndex === index) setActiveIndex(null);
  };

  const handleChangeRow = (index, patch) => {
    const next = [...procedures];
    next[index] = { ...next[index], ...patch };
    onChange(next);
  };

  const handlePickProcedure = (index, proc) => {
    handleChangeRow(index, {
      procedureId: proc._id,
      procedureName: proc.procedureName,
    });
    setActiveIndex(null);
    setQuery('');
    setResults([]);
  };

  return (
    <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary-600 dark:text-primary-400" />
          <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
            Procedures &amp; Treatments ({procedures.length} Selected)
          </h4>
        </div>
        <Button size="sm" variant="outline" type="button" onClick={handleAddRow} leftIcon={Plus}>
          Add Procedure
        </Button>
      </div>

      {procedures.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          No procedures added. Click &ldquo;Add Procedure&rdquo; to link clinic treatments for billing or record-keeping.
        </p>
      ) : (
        <div className="space-y-2.5">
          {procedures.map((proc, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start p-2.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40"
            >
              <div className="sm:col-span-6 relative">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" />
                  <input
                    type="text"
                    value={proc.procedureName}
                    placeholder="Search or enter procedure name..."
                    onFocus={() => {
                      setActiveIndex(idx);
                      setQuery(proc.procedureName || '');
                    }}
                    onChange={(e) => {
                      setActiveIndex(idx);
                      setQuery(e.target.value);
                      handleChangeRow(idx, { procedureId: null, procedureName: e.target.value });
                    }}
                    className="w-full h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-2.5 text-xs text-slate-900 dark:text-slate-100"
                  />
                </div>
                {activeIndex === idx && results.length > 0 && (
                  <div className="absolute top-full left-0 right-0 mt-1 z-50 max-h-44 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl divide-y divide-slate-100 dark:divide-slate-800">
                    {results.map((item) => (
                      <button
                        key={item._id}
                        type="button"
                        onClick={() => handlePickProcedure(idx, item)}
                        className="w-full text-left px-3 py-2 hover:bg-primary-50 dark:hover:bg-slate-800 text-xs flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 dark:text-slate-100 truncate">{item.procedureName}</p>
                          <p className="text-[10px] text-slate-500 truncate">
                            {item.category}
                            {item.durationMinutes ? ` • ${item.durationMinutes} min` : ''}
                          </p>
                        </div>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                          ₹{money(item.price)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="sm:col-span-5">
                <input
                  type="text"
                  value={proc.notes || ''}
                  placeholder="Session / treatment notes (optional)"
                  onChange={(e) => handleChangeRow(idx, { notes: e.target.value })}
                  className="w-full h-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="sm:col-span-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => handleRemoveRow(idx)}
                  className="p-1.5 text-rose-500 hover:text-rose-700 cursor-pointer"
                  title="Remove procedure"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProcedurePickerCard;
