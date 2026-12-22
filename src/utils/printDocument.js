/**
 * Printing helpers shared by every "Print ..." popup.
 *
 * - printDocument(title): prints with a meaningful document title, which browsers use
 *   as the default PDF file name ("Invoice BILL-000006.pdf" instead of the app name).
 * - While a printable document is on screen, dark mode is switched off for the
 *   duration of the print (also for Ctrl+P), so paper never gets dark boxes or
 *   light-grey text meant for a dark background.
 */
let savedDark = false;
let savedTitle = null;
const PAGE_STYLE_ID = 'print-page-size';

/**
 * Paper size for documents that are not A4. A page-wide @page rule is injected only while
 * printing, because not every browser honours named @page rules (`page: token-a6`).
 */
const PAGE_SIZES = [
  { selector: '.print-a5', size: 'A5 portrait' }, // A5 patient invoice (148 x 210 mm)
  { selector: '.print-a6', size: '105mm 148mm' }, // A6 portrait (CSS has no 'A6' keyword)
  { selector: '.print-thermal', size: '80mm 297mm' },
];

const applyPageSize = () => {
  const match = PAGE_SIZES.find((p) => document.querySelector(`.printable-area${p.selector}`));
  let el = document.getElementById(PAGE_STYLE_ID);
  if (!match) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('style');
    el.id = PAGE_STYLE_ID;
    document.head.appendChild(el); // last in <head>, so it wins over the default A4 rule
  }
  el.textContent = `@media print { @page { size: ${match.size}; margin: 0; } }`;
};

const clearPageSize = () => {
  const el = document.getElementById(PAGE_STYLE_ID);
  if (el) el.remove();
};

const hasPrintable = () => typeof document !== 'undefined' && !!document.querySelector('.printable-area');

const beforePrint = () => {
  if (!hasPrintable()) return;
  applyPageSize();
  const root = document.documentElement;
  savedDark = root.classList.contains('dark');
  if (savedDark) root.classList.remove('dark');
};

const afterPrint = () => {
  clearPageSize();
  if (savedDark) {
    document.documentElement.classList.add('dark');
    savedDark = false;
  }
  if (savedTitle !== null) {
    document.title = savedTitle;
    savedTitle = null;
  }
};

if (typeof window !== 'undefined' && !window.__hmsPrintHooks) {
  window.__hmsPrintHooks = true;
  window.addEventListener('beforeprint', beforePrint);
  window.addEventListener('afterprint', afterPrint);
}

export const printDocument = (title) => {
  if (title) {
    savedTitle = document.title;
    document.title = String(title).replace(/[\\/:*?"<>|]+/g, '-');
  }
  applyPageSize(); // also done in beforeprint; doing it here first avoids a race in some browsers
  window.print();
};

export default printDocument;
