import React, { useEffect, useRef, useState } from 'react';
import { Search, Loader2, PackageCheck, PackageX, PenLine } from 'lucide-react';
import { FieldLabel } from '@/components/ui/FieldLabel';
import medicineService from '@/features/medicines/services/medicineService';

/**
 * Medicine name field for prescriptions: searches the pharmacy catalogue as the doctor types.
 * Picking a result links the row to that medicine (medicineId) so the pharmacy can dispense it
 * exactly; typing something that is not in the catalogue is still allowed (free text).
 *
 * onPick(med)   – a catalogue medicine was chosen
 * onType(text)  – the text changed (clears any catalogue link)
 */
export const MedicineSearchInput = ({ id, value, linked, onPick, onType }) => {
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [searched, setSearched] = useState('');
  const reqSeq = useRef(0);
  const listId = `${id}-options`;

  const query = String(value || '').trim();

  // Debounced catalogue search while the field is open and the text is not a picked medicine.
  useEffect(() => {
    if (!open || linked || !query) {
      setResults([]);
      setLoading(false);
      setSearched('');
      return undefined;
    }
    const seq = ++reqSeq.current;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const response = await medicineService.lookupMedicines(query);
        if (seq !== reqSeq.current) return;
        setResults(Array.isArray(response?.data) ? response.data : []);
      } catch {
        if (seq !== reqSeq.current) return;
        setResults([]);
      } finally {
        if (seq === reqSeq.current) {
          setLoading(false);
          setSearched(query);
          setHighlight(0);
        }
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [query, open, linked]);

  const pick = (med) => {
    onPick(med);
    setOpen(false);
    setResults([]);
  };

  const onKeyDown = (e) => {
    if (!open || !results.length) {
      if (e.key === 'ArrowDown' && !linked && query) setOpen(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => (h + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => (h - 1 + results.length) % results.length);
    } else if (e.key === 'Enter') {
      e.preventDefault(); // never submit the consultation form from here
      pick(results[highlight] || results[0]);
    } else if (e.key === 'Escape') {
      e.stopPropagation(); // close the list, not the modal
      setOpen(false);
    }
  };

  const showList = open && !linked && query;
  const noMatch = showList && !loading && searched === query && results.length === 0;

  return (
    <div className="w-full space-y-1.5 relative">
      <FieldLabel htmlFor={id}>Medicine Name *</FieldLabel>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
        </div>
        <input
          id={id}
          type="text"
          autoComplete="off"
          role="combobox"
          aria-expanded={!!showList}
          aria-controls={listId}
          aria-autocomplete="list"
          placeholder="Search pharmacy medicines..."
          value={value}
          onChange={(e) => {
            onType(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          // Delay so a click on a result lands before the list closes.
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={onKeyDown}
          className={`block w-full rounded-lg border bg-white dark:bg-slate-900 pl-9.5 pr-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 ${
            linked ? 'border-emerald-400 dark:border-emerald-700' : 'border-slate-300 dark:border-slate-700'
          }`}
        />
      </div>

      {showList && (results.length > 0 || noMatch) && (
        <div
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 top-full mt-1 z-50 max-h-64 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl divide-y divide-slate-100 dark:divide-slate-800"
        >
          {results.map((m, i) => (
            <button
              key={m._id}
              type="button"
              role="option"
              aria-selected={i === highlight}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setHighlight(i)}
              onClick={() => pick(m)}
              className={`w-full text-left px-3 py-2 flex items-center justify-between gap-3 cursor-pointer ${
                i === highlight ? 'bg-primary-50 dark:bg-slate-800' : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
              }`}
            >
              <span className="min-w-0">
                <span className="block text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                  {m.medicineName}
                  {m.strength ? <span className="font-semibold text-slate-500"> {m.strength}</span> : null}
                </span>
                <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {[m.genericName && m.genericName !== m.medicineName ? m.genericName : '', m.brandName, m.medicineType].filter(Boolean).join(' · ')}
                </span>
              </span>
              <span
                className={`shrink-0 inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  m.inStock
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                }`}
              >
                {m.inStock ? <PackageCheck className="w-3 h-3" /> : <PackageX className="w-3 h-3" />}
                {m.inStock ? 'In stock' : 'Out of stock'}
              </span>
            </button>
          ))}
          {noMatch && (
            <div className="px-3 py-2.5 text-[11px] text-slate-500 dark:text-slate-400 flex items-start gap-2">
              <PenLine className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>
                No medicine matching “{query}” in the pharmacy. You can still prescribe it as typed; the patient may need to buy it outside.
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MedicineSearchInput;
