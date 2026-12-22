import React, { createContext, useContext } from 'react';
import { APP_CONFIG } from '@/constants';

/*
 * Building blocks for printed paper documents (patient invoice, purchase invoice).
 * Always light: no dark-mode variants, since this is what ends up on paper.
 */

const inrFormatter = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const inr = (v) => {
  const n = Number(v) || 0;
  return `${n < 0 ? '−' : ''}₹${inrFormatter.format(Math.abs(n))}`;
};

/** "30 Sep 2026" — unambiguous on paper (no 9/30 vs 30/9 confusion). */
export const printDate = (d) => {
  if (!d) return '—';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const printTime = (d) => {
  if (!d) return '';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
};

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
  'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

const twoDigits = (n) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ''}`);
const threeDigits = (n) => {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return [h ? `${ONES[h]} Hundred` : '', r ? twoDigits(r) : ''].filter(Boolean).join(' ');
};

/** Indian numbering: 1,25,430.50 -> "Rupees One Lakh Twenty Five Thousand Four Hundred Thirty and Fifty Paise Only". */
export const amountInWords = (value) => {
  const amount = Math.round((Math.abs(Number(value) || 0)) * 100) / 100;
  let rupees = Math.floor(amount);
  const paise = Math.round((amount - rupees) * 100);
  if (rupees === 0 && paise === 0) return 'Rupees Zero Only';

  const parts = [];
  const crore = Math.floor(rupees / 10000000);
  rupees %= 10000000;
  const lakh = Math.floor(rupees / 100000);
  rupees %= 100000;
  const thousand = Math.floor(rupees / 1000);
  rupees %= 1000;
  if (crore) parts.push(`${crore > 99 ? threeDigits(crore) : twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (rupees) parts.push(threeDigits(rupees));

  const rupeeText = parts.length ? `Rupees ${parts.join(' ')}` : 'Rupees Zero';
  return `${rupeeText}${paise ? ` and ${twoDigits(paise)} Paise` : ''} Only`;
};

/*
 * Paper size of the sheet being drawn: 'a4' (default) or 'a5'. An A5 page is only 148 mm wide
 * (narrower than the sm: breakpoint when printed), so A5 parts use smaller type and fixed
 * side-by-side layouts instead of sm: responsive classes.
 */
const PrintSizeContext = createContext('a4');
export const usePrintSize = () => useContext(PrintSizeContext);
const useCompact = () => useContext(PrintSizeContext) === 'a5';

const SHEET_SIZE = {
  a4: 'px-7 py-7 sm:px-9 sm:py-8 text-[12px]',
  // On screen the A5 preview keeps the sheet's shape; printed, the page itself is A5.
  a5: 'print-a5 max-w-[148mm] min-h-[210mm] print:min-h-0 px-6 py-6 text-[10.5px]',
};

/** The paper itself: white page with a soft shadow on screen, plain page when printed. */
export const PrintSheet = ({ children, className = '', size = 'a4' }) => (
  <PrintSizeContext.Provider value={size === 'a5' ? 'a5' : 'a4'}>
    <div
      className={`printable-area print-sheet mx-auto w-full bg-white text-slate-900 rounded-md shadow-[0_1px_3px_rgba(15,23,42,0.12),0_8px_24px_-8px_rgba(15,23,42,0.18)] ring-1 ring-slate-200 leading-relaxed font-sans ${SHEET_SIZE[size] || SHEET_SIZE.a4} ${className}`}
    >
      {children}
    </div>
  </PrintSizeContext.Provider>
);

/** Grey "desk" behind the paper in the popup preview. */
export const PrintPreviewDesk = ({ children }) => (
  <div className="-mx-5 sm:-mx-6 -my-5 px-3 sm:px-6 py-6 bg-slate-100 dark:bg-slate-950/60">{children}</div>
);

/** Hospital letterhead + document title block. */
export const Letterhead = ({ hospital = {}, docTitle, docNumber, meta = [] }) => {
  const c = useCompact();
  const name = hospital.name || APP_CONFIG.name;
  const contact = [hospital.phone && `Ph: ${hospital.phone}`, hospital.email, hospital.website].filter(Boolean);
  const regs = [
    hospital.gst && `GSTIN: ${hospital.gst}`,
    hospital.dlNo && `DL No: ${hospital.dlNo}`,
    hospital.registrationNumber && `Reg No: ${hospital.registrationNumber}`,
  ].filter(Boolean);

  return (
    <header className="print-avoid-break">
      <div className={`flex items-start justify-between ${c ? 'gap-3' : 'gap-6'}`}>
        <div className={`flex items-start min-w-0 ${c ? 'gap-2' : 'gap-3'}`}>
          <img
            src={hospital.logo || APP_CONFIG.logoPrint}
            alt=""
            className={`${c ? 'w-11 h-11' : 'w-16 h-16'} object-contain shrink-0`}
          />
          <div className="min-w-0">
            <h1 className={`${c ? 'text-[14px]' : 'text-[19px]'} font-extrabold leading-tight uppercase tracking-[0.05em] text-slate-900`}>{name}</h1>
            {hospital.address && <p className={`${c ? 'text-[9px] max-w-[62mm]' : 'text-[11px] max-w-[340px]'} text-slate-600 mt-0.5`}>{hospital.address}</p>}
            {contact.length > 0 && <p className={`${c ? 'text-[9px]' : 'text-[11px]'} text-slate-600`}>{contact.join('  •  ')}</p>}
            {regs.length > 0 && <p className={`${c ? 'text-[9px]' : 'text-[11px]'} text-slate-600`}>{regs.join('  •  ')}</p>}
          </div>
        </div>

        <div className="text-right shrink-0">
          <p className={`${c ? 'text-[8.5px] tracking-[0.12em]' : 'text-[11px] tracking-[0.18em]'} font-bold uppercase text-primary-700`}>{docTitle}</p>
          <p className={`${c ? 'mt-0.5 text-[12.5px]' : 'mt-1 text-[16px]'} font-bold font-mono text-slate-900`}>{docNumber}</p>
          <dl className={`${c ? 'mt-1 text-[9px]' : 'mt-1.5 text-[11px]'} space-y-0.5`}>
            {meta.filter((m) => m && m.value).map((m) => (
              <div key={m.label} className="flex justify-end gap-2">
                <dt className="text-slate-500">{m.label}</dt>
                <dd className="font-semibold text-slate-800">{m.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className={`${c ? 'mt-2.5 h-[2px]' : 'mt-4 h-[3px]'} rounded-full bg-primary-600`} />
    </header>
  );
};

/** Labelled box such as "Billed To" with key/value rows. */
export const InfoBlock = ({ title, heading, rows = [], align = 'left' }) => {
  const c = useCompact();
  const right = align === 'right';
  return (
    <section className={`print-avoid-break ${right ? (c ? 'text-right' : 'sm:text-right') : ''}`}>
      <p className={`${c ? 'text-[8.5px]' : 'text-[10px]'} font-bold uppercase tracking-[0.14em] text-slate-500`}>{title}</p>
      {heading && <p className={`${c ? 'mt-0.5 text-[12px]' : 'mt-1 text-[14px]'} font-bold text-slate-900`}>{heading}</p>}
      <dl className={`${c ? 'mt-0.5 text-[9.5px]' : 'mt-1 text-[11.5px]'} space-y-0.5`}>
        {rows.filter((r) => r && r.value).map((r) => (
          <div key={r.label} className={`flex gap-1.5 ${right ? (c ? 'justify-end' : 'sm:justify-end') : ''}`}>
            <dt className="text-slate-500">{r.label}:</dt>
            <dd className="font-medium text-slate-800">{r.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

/**
 * Line items table. columns: [{ key, label, align, className, render(row, index) }]
 */
export const ItemsTable = ({ columns, rows, emptyText = 'No items' }) => {
  const c = useCompact();
  const cell = c ? 'px-1.5 py-1.5' : 'px-2.5 py-2';
  return (
  <table className={`w-full border-collapse ${c ? 'text-[9.5px]' : 'text-[11.5px]'}`}>
    <thead>
      <tr className="bg-slate-100 text-slate-700">
        {columns.map((col) => (
          <th
            key={col.key}
            className={`${cell} ${c ? 'text-[8px]' : 'text-[10px]'} font-bold uppercase tracking-wider border-y border-slate-300 ${
              col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
            } ${col.headClassName || ''}`}
          >
            {col.label}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.length === 0 ? (
        <tr>
          <td colSpan={columns.length} className={`${c ? 'px-1.5' : 'px-2.5'} py-6 text-center text-slate-500 border-b border-slate-200`}>
            {emptyText}
          </td>
        </tr>
      ) : (
        rows.map((row, i) => (
          <tr key={row._id || i} className="border-b border-slate-200 align-top">
            {columns.map((col) => (
              <td
                key={col.key}
                className={`${cell} ${
                  col.align === 'right' ? 'text-right tabular-nums' : col.align === 'center' ? 'text-center tabular-nums' : 'text-left'
                } ${col.className || ''}`}
              >
                {col.render ? col.render(row, i) : row[col.key]}
              </td>
            ))}
          </tr>
        ))
      )}
    </tbody>
  </table>
  );
};

/** Totals box. lines: [{ label, value, strong, tone }] */
export const TotalsBox = ({ lines, grandLabel = 'Grand Total', grandValue }) => {
  const c = useCompact();
  return (
  <div className={`print-avoid-break ${c ? 'w-[62mm] text-[10px]' : 'w-full sm:w-[290px] text-[12px]'}`}>
    <dl className="space-y-1 px-1">
      {lines.filter(Boolean).map((l) => (
        <div key={l.label} className="flex justify-between gap-4">
          <dt className="text-slate-600">{l.label}</dt>
          <dd className="tabular-nums font-medium text-slate-900">{l.value}</dd>
        </div>
      ))}
    </dl>
    <div className={`${c ? 'mt-1.5 px-2.5 py-1.5' : 'mt-2 px-3 py-2'} flex justify-between items-center gap-4 rounded-md bg-primary-50 border border-primary-200`}>
      <span className={`${c ? 'text-[10px]' : 'text-[12px]'} font-bold uppercase tracking-wide text-primary-800`}>{grandLabel}</span>
      <span className={`${c ? 'text-[13px]' : 'text-[16px]'} font-extrabold tabular-nums text-primary-800`}>{inr(grandValue)}</span>
    </div>
  </div>
  );
};

/** Payment state shown as a word on paper (colour alone does not photocopy). */
export const StatusStamp = ({ status }) => {
  const c = useCompact();
  if (!status) return null;
  const tone =
    status === 'Paid'
      ? 'border-emerald-600 text-emerald-700'
      : status === 'Partially Paid'
        ? 'border-amber-600 text-amber-700'
        : 'border-rose-600 text-rose-700';
  return (
    <span className={`inline-block rounded border-2 ${c ? 'px-2 py-px text-[9px]' : 'px-2.5 py-0.5 text-[11px]'} font-extrabold uppercase tracking-[0.14em] ${tone}`}>
      {status}
    </span>
  );
};

/** Signature line + small print at the bottom of the document. */
export const SignatureFooter = ({ hospitalName, leftNotes = [], printedBy }) => {
  const c = useCompact();
  return (
  <footer className={`print-avoid-break ${c ? 'mt-5' : 'mt-10'}`}>
    <div className={`flex items-end justify-between ${c ? 'gap-4' : 'gap-8'}`}>
      <div className={`${c ? 'text-[8.5px]' : 'text-[10.5px]'} text-slate-500 space-y-0.5 max-w-[60%]`}>
        {leftNotes.filter(Boolean).map((n) => (
          <p key={n}>{n}</p>
        ))}
      </div>
      <div className="text-center shrink-0">
        <div className={c ? 'h-7' : 'h-10'} />
        <div className={`${c ? 'w-36 text-[9px]' : 'w-48 text-[11px]'} border-t border-slate-400 pt-1 font-semibold text-slate-700`}>Authorised Signatory</div>
        <p className={`${c ? 'text-[8px]' : 'text-[10px]'} text-slate-500`}>for {hospitalName || APP_CONFIG.name}</p>
      </div>
    </div>
    <p className={`${c ? 'mt-3 pt-1.5 text-[8px]' : 'mt-6 pt-2 text-[10px]'} border-t border-slate-200 text-center text-slate-400`}>
      This is a computer-generated document. Printed{printedBy ? ` by ${printedBy}` : ''} on {printDate(new Date())}, {printTime(new Date())}.
    </p>
  </footer>
  );
};
