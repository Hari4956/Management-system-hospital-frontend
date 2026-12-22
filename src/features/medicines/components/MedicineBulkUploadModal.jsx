import React, { useMemo, useRef, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { FileSpreadsheet, FileUp, Download, RotateCcw, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import medicineService from '../services/medicineService';
import { showToast } from '@/utils/toastUtility';
import { errorText } from '@/features/patients/utils/listHelpers';
import {
  IMPORT_COLUMNS,
  IMPORT_BATCH_SIZE,
  MAX_IMPORT_ROWS,
  readMedicineFile,
  recordKey,
  downloadBlob,
  templateCsvBlob,
  templateXlsxBlob,
  problemRowsCsvBlob,
} from '../utils/medicineImport';

const PREVIEW_LIMIT = 300;
const REQUIRED = IMPORT_COLUMNS.filter((c) => c.required).map((c) => c.header);

const STATUS_STYLE = {
  ready: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  created: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  exists: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  error: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300',
};
const STATUS_LABEL = { ready: 'Ready', created: 'Added', exists: 'Skipped', error: 'Problem' };

const chunk = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));

/**
 * Bulk add medicines from a CSV or Excel file.
 * pick → (read + server check) → preview → importing → done
 */
export const MedicineBulkUploadModal = ({ isOpen, onClose, onImported, categories = [] }) => {
  const inputRef = useRef(null);
  const [phase, setPhase] = useState('pick');
  const [busyText, setBusyText] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileError, setFileError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [ignoredColumns, setIgnoredColumns] = useState([]);
  const [records, setRecords] = useState([]); // parsed rows, by sheet row number
  const [results, setResults] = useState([]); // { rowNumber, status, message, medicineId, data }
  const [newCategories, setNewCategories] = useState([]);
  const [filter, setFilter] = useState('all');

  const isBusy = phase === 'checking' || phase === 'importing';
  const recordByRow = useMemo(() => new Map(records.map((r) => [r.rowNumber, r])), [records]);
  const counts = useMemo(() => {
    const c = { ready: 0, created: 0, exists: 0, error: 0 };
    results.forEach((r) => {
      c[r.status] = (c[r.status] || 0) + 1;
    });
    return c;
  }, [results]);
  const problems = results.filter((r) => r.status === 'error');

  const reset = () => {
    setPhase('pick');
    setFileName('');
    setFileError('');
    setIgnoredColumns([]);
    setRecords([]);
    setResults([]);
    setNewCategories([]);
    setFilter('all');
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleClose = () => {
    if (isBusy) return; // never leave an import half-way from the dialog
    onClose();
  };

  /** Server check (dry run) in batches; repeats inside the file are caught here across batches. */
  const checkRecords = async (recs, name) => {
    const seen = new Map();
    const local = [];
    const toSend = [];
    recs.forEach((r) => {
      const key = r.medicineName ? recordKey(r) : null;
      if (key && seen.has(key)) {
        local.push({ rowNumber: r.rowNumber, status: 'error', message: `Same medicine as row ${seen.get(key)}` });
      } else {
        if (key) seen.set(key, r.rowNumber);
        toSend.push(r);
      }
    });
    const merged = [...local];
    const cats = new Set();
    const batches = chunk(toSend, IMPORT_BATCH_SIZE);
    for (let i = 0; i < batches.length; i += 1) {
      setBusyText(`Checking rows ${i * IMPORT_BATCH_SIZE + 1}–${i * IMPORT_BATCH_SIZE + batches[i].length} of ${toSend.length}…`);
      const res = await medicineService.bulkImportMedicines({ rows: batches[i], dryRun: true, fileName: name });
      if (!res?.success) throw new Error(res?.message || 'Could not check the file');
      merged.push(...res.data.rows);
      res.data.summary.newCategories.forEach((c) => cats.add(c));
    }
    merged.sort((a, b) => a.rowNumber - b.rowNumber);
    return { rows: merged, newCategories: [...cats] };
  };

  const handleFile = async (file) => {
    if (!file || isBusy) return;
    setFileError('');
    setFileName(file.name);
    setPhase('checking');
    setBusyText('Reading file…');
    try {
      const parsed = await readMedicineFile(file);
      if (parsed.missingColumns.length) {
        throw new Error(
          `Required column${parsed.missingColumns.length > 1 ? 's' : ''} not found: ${parsed.missingColumns.join(', ')}. Use the template, or name the columns ${REQUIRED.join(', ')}.`
        );
      }
      if (!parsed.records.length) throw new Error('The file has headers but no medicine rows');
      // Use the catalogue's spelling of known categories ("pain killers" -> "Pain Killers").
      const known = new Map(categories.map((c) => [String(c).trim().toLowerCase(), c]));
      parsed.records.forEach((r) => {
        const k = r.category?.toLowerCase();
        if (k && known.has(k)) r.category = known.get(k);
      });
      if (parsed.records.length > MAX_IMPORT_ROWS) {
        throw new Error(`The file has ${parsed.records.length} rows. Upload at most ${MAX_IMPORT_ROWS} at a time (split the file).`);
      }
      const checked = await checkRecords(parsed.records, file.name);
      setRecords(parsed.records);
      setIgnoredColumns(parsed.ignoredColumns);
      setResults(checked.rows);
      setNewCategories(checked.newCategories);
      setFilter('all');
      setPhase('preview');
    } catch (err) {
      setFileError(errorText(err, err?.message || 'Could not read the file'));
      setPhase('pick');
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleImport = async () => {
    const ready = results.filter((r) => r.status === 'ready').map((r) => recordByRow.get(r.rowNumber)).filter(Boolean);
    if (!ready.length || isBusy) return;
    setPhase('importing');
    const byRow = new Map(results.map((r) => [r.rowNumber, r]));
    const cats = new Set();
    let failedBatch = '';
    const batches = chunk(ready, IMPORT_BATCH_SIZE);
    for (let i = 0; i < batches.length; i += 1) {
      setBusyText(`Adding ${Math.min((i + 1) * IMPORT_BATCH_SIZE, ready.length)} of ${ready.length} medicines…`);
      try {
        const res = await medicineService.bulkImportMedicines({ rows: batches[i], dryRun: false, fileName });
        if (!res?.success) throw new Error(res?.message || 'Import failed');
        res.data.rows.forEach((r) => byRow.set(r.rowNumber, r));
        res.data.summary.newCategories.forEach((c) => cats.add(c));
      } catch (err) {
        // Stop here: earlier batches are saved; re-uploading the file skips them.
        failedBatch = errorText(err, 'Import failed');
        batches.slice(i).flat().forEach((r) =>
          byRow.set(r.rowNumber, { rowNumber: r.rowNumber, status: 'error', message: `Not added: ${failedBatch}` })
        );
        break;
      }
    }
    const final = [...byRow.values()].sort((a, b) => a.rowNumber - b.rowNumber);
    const created = final.filter((r) => r.status === 'created').length;
    setResults(final);
    setNewCategories([...cats]);
    setFilter('all');
    setPhase('done');
    if (created) {
      showToast.success(`${created} medicine${created === 1 ? '' : 's'} added to the catalogue`);
      onImported?.({ created, newCategories: [...cats] });
    }
    if (failedBatch) showToast.error(`Import stopped: ${failedBatch}. Upload the same file again to add the rest.`);
  };

  const downloadProblems = () =>
    downloadBlob(
      problemRowsCsvBlob(problems.map((p) => ({ record: recordByRow.get(p.rowNumber) || { rowNumber: p.rowNumber }, message: p.message }))),
      `${fileName.replace(/\.[^.]+$/, '') || 'medicines'}-problems.csv`
    );

  const visible = results.filter((r) => filter === 'all' || r.status === filter);

  const footer =
    phase === 'preview' ? (
      <>
        <Button variant="outline" size="sm" onClick={reset} leftIcon={RotateCcw}>
          Choose another file
        </Button>
        <Button size="sm" onClick={handleImport} isDisabled={!counts.ready} leftIcon={FileUp}>
          {counts.ready ? `Add ${counts.ready} medicine${counts.ready === 1 ? '' : 's'}` : 'Nothing to add'}
        </Button>
      </>
    ) : phase === 'done' ? (
      <>
        <Button variant="outline" size="sm" onClick={reset} leftIcon={RotateCcw}>
          Upload another file
        </Button>
        <Button size="sm" onClick={onClose}>
          Done
        </Button>
      </>
    ) : (
      <Button variant="outline" size="sm" onClick={handleClose} isDisabled={isBusy}>
        Cancel
      </Button>
    );

  const chip = (key, label, n, tone) => (
    <button
      type="button"
      onClick={() => setFilter(key)}
      className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold transition-colors ${
        filter === key ? 'border-primary-500 ring-1 ring-primary-500' : 'border-slate-200 dark:border-slate-700'
      } ${tone}`}
    >
      {label}: {n}
    </button>
  );

  return (
    <Modal
      icon={FileSpreadsheet}
      isOpen={isOpen}
      onClose={handleClose}
      title="Bulk Upload Medicines"
      subtitle="Add many medicines to the catalogue from an Excel (.xlsx) or CSV file"
      maxWidth="max-w-4xl"
      confirmDiscard={false}
      footer={footer}
    >
      <div className="space-y-4 text-xs">
        {(phase === 'pick' || phase === 'checking') && (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
              <div>
                <p className="font-semibold text-slate-800 dark:text-slate-200">1. Download the template and fill one medicine per row</p>
                <p className="text-slate-500 mt-0.5">
                  Required: {REQUIRED.join(', ')}. Everything else is optional. The Excel template has dropdowns and a Guide sheet.
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <Button variant="outline" size="sm" leftIcon={Download} onClick={() => downloadBlob(templateXlsxBlob(), 'medicine-upload-template.xlsx')}>
                  Excel template
                </Button>
                <Button variant="ghost" size="sm" leftIcon={Download} onClick={() => downloadBlob(templateCsvBlob(), 'medicine-upload-template.csv')}>
                  CSV
                </Button>
              </div>
            </div>

            <label
              htmlFor="medicine-upload-file"
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFile(e.dataTransfer.files?.[0]);
              }}
              className={`flex flex-col items-center justify-center gap-2 p-8 rounded-xl border-2 border-dashed text-center transition-colors ${
                isBusy ? 'cursor-wait' : 'cursor-pointer'
              } ${
                isDragging
                  ? 'border-primary-500 bg-primary-50/60 dark:bg-primary-950/30'
                  : 'border-slate-300 dark:border-slate-700 hover:border-primary-400'
              }`}
            >
              <FileUp className="w-8 h-8 text-primary-600" />
              {phase === 'checking' ? (
                <>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">{fileName}</p>
                  <p className="text-slate-500 animate-pulse">{busyText}</p>
                </>
              ) : (
                <>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">2. Drop the file here, or click to choose</p>
                  <p className="text-slate-500">.xlsx or .csv · up to {MAX_IMPORT_ROWS.toLocaleString('en-IN')} rows · nothing is added until you confirm</p>
                </>
              )}
              <input
                id="medicine-upload-file"
                ref={inputRef}
                type="file"
                accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className="sr-only"
                disabled={isBusy}
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </label>

            {fileError && (
              <p className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-px" />
                <span>
                  {fileName ? `${fileName}: ` : ''}
                  {fileError}
                </span>
              </p>
            )}

            <p className="flex items-start gap-2 text-slate-500">
              <Info className="w-4 h-4 shrink-0" />
              A medicine already in the catalogue (same name, strength and manufacturer) is skipped and never changed, so uploading
              the same file twice is safe. Column names like “Price”, “Company” or “HSN” are recognised too.
            </p>
          </>
        )}

        {(phase === 'preview' || phase === 'importing' || phase === 'done') && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <FileSpreadsheet className="w-4 h-4 text-primary-600" />
                {fileName} · {results.length} row{results.length === 1 ? '' : 's'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {chip('all', 'All', results.length, 'text-slate-700 dark:text-slate-200')}
                {phase === 'done'
                  ? chip('created', 'Added', counts.created, STATUS_STYLE.created)
                  : chip('ready', 'Ready', counts.ready, STATUS_STYLE.ready)}
                {chip('exists', 'Already in catalogue', counts.exists, STATUS_STYLE.exists)}
                {chip('error', 'Problems', counts.error, STATUS_STYLE.error)}
              </div>
            </div>

            {phase === 'importing' && (
              <p className="p-3 rounded-lg bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 font-semibold animate-pulse">
                {busyText} Keep this window open.
              </p>
            )}
            {phase === 'done' && (
              <p className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                {counts.created} added · {counts.exists} skipped (already in catalogue) · {counts.error} with problems
              </p>
            )}

            {newCategories.length > 0 && (
              <p className="text-slate-600 dark:text-slate-400">
                {phase === 'done' ? 'New categories created' : 'New categories that will be created'}:{' '}
                <span className="font-semibold">{newCategories.join(', ')}</span>
              </p>
            )}
            {ignoredColumns.length > 0 && (
              <p className="text-amber-700 dark:text-amber-400">
                Columns not recognised and ignored: <span className="font-semibold">{ignoredColumns.join(', ')}</span>
              </p>
            )}
            {problems.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300">
                <span className="font-semibold">
                  {problems.length} row{problems.length === 1 ? '' : 's'} {phase === 'done' ? (problems.length === 1 ? 'was' : 'were') : 'will'} not
                  {phase === 'done' ? ' ' : ' be '}added. Download them, fix and upload that file.
                </span>
                <Button variant="outline" size="sm" leftIcon={Download} onClick={downloadProblems}>
                  Download problem rows
                </Button>
              </div>
            )}

            <div className="max-h-[45vh] overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left">
                <thead className="sticky top-0 bg-slate-50 dark:bg-slate-900 text-[10px] uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2 w-14">Row</th>
                    <th className="px-3 py-2">Medicine</th>
                    <th className="px-3 py-2">Category</th>
                    <th className="px-3 py-2">Type / Unit</th>
                    <th className="px-3 py-2 text-right">Price / MRP</th>
                    <th className="px-3 py-2">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {visible.slice(0, PREVIEW_LIMIT).map((r) => {
                    const rec = recordByRow.get(r.rowNumber) || {};
                    const d = r.data || {};
                    return (
                      <tr key={r.rowNumber} className="align-top">
                        <td className="px-3 py-2 font-mono text-slate-500">{r.rowNumber}</td>
                        <td className="px-3 py-2">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">{d.medicineName || rec.medicineName || '—'}</span>
                          <span className="block text-slate-500">
                            {[d.strength || rec.strength, d.manufacturer || rec.manufacturer].filter(Boolean).join(' · ')}
                          </span>
                        </td>
                        <td className="px-3 py-2">{d.category || rec.category || '—'}</td>
                        <td className="px-3 py-2">{[d.medicineType || rec.medicineType, d.unit || rec.unit].filter(Boolean).join(' / ') || '—'}</td>
                        <td className="px-3 py-2 text-right font-mono">
                          {d.sellingPrice ?? rec.sellingPrice ?? '—'}
                          {(d.mrp ?? rec.mrp) !== undefined && <span className="text-slate-500"> / {d.mrp ?? rec.mrp}</span>}
                        </td>
                        <td className="px-3 py-2">
                          <span className={`inline-block px-1.5 py-0.5 rounded font-semibold ${STATUS_STYLE[r.status] || ''}`}>
                            {STATUS_LABEL[r.status] || r.status}
                            {r.status === 'created' && r.medicineId ? ` · ${r.medicineId}` : ''}
                          </span>
                          {r.message && r.status !== 'created' && <span className="block mt-0.5 text-slate-600 dark:text-slate-400">{r.message}</span>}
                        </td>
                      </tr>
                    );
                  })}
                  {visible.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-3 py-6 text-center text-slate-400">
                        No rows here.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {visible.length > PREVIEW_LIMIT && (
              <p className="text-slate-500">
                Showing the first {PREVIEW_LIMIT} of {visible.length} rows. The counts above include every row.
              </p>
            )}
          </>
        )}
      </div>
    </Modal>
  );
};

export default MedicineBulkUploadModal;
