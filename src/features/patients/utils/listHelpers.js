import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { getErrorMessage } from '@/utils/apiHelper';

/** Returns `value` after it has stopped changing for `delay` ms. */
export const useDebouncedValue = (value, delay = 300) => {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
};

/**
 * Hands out increasing request ids; `isLatest(id)` is false once a newer
 * request has started (or the component unmounted), so stale responses can be dropped.
 */
export const useLatestRequest = () => {
  const counter = useRef(0);
  useEffect(() => {
    const ref = counter;
    return () => {
      ref.current += 1;
    };
  }, []);
  const next = useCallback(() => {
    counter.current += 1;
    return counter.current;
  }, []);
  const isLatest = useCallback((id) => id === counter.current, []);
  return useMemo(() => ({ next, isLatest }), [next, isLatest]);
};

/** Error text from an axios error (works whether or not api.js unwraps it). */
export const errorText = (err, fallback = 'Something went wrong') =>
  err?.response?.data?.message || getErrorMessage(err, fallback) || fallback;

/** Format a number as fixed 2dp, treating invalid values as 0. */
export const money = (v) => {
  const n = Number(v);
  return (Number.isFinite(n) ? n : 0).toFixed(2);
};

const csvCell = (v) => {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Build a CSV file from headers + rows and trigger a download. */
export const downloadCsv = (filename, headers, rows) => {
  const content = [headers, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');
  const blob = new Blob(['﻿' + content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
