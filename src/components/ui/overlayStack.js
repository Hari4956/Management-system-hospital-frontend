/**
 * Shared bookkeeping for stacked overlays (Modal, Drawer).
 *
 * - Only the top-most overlay reacts to Escape, so a popup opened from another
 *   popup closes on its own instead of closing both.
 * - Body scroll stays locked until the LAST overlay closes, and the scrollbar
 *   width is padded so the page behind does not jump sideways.
 */
const stack = [];
let savedOverflow = '';
let savedPaddingRight = '';

const lockScroll = () => {
  const body = document.body;
  savedOverflow = body.style.overflow;
  savedPaddingRight = body.style.paddingRight;
  const scrollbar = window.innerWidth - document.documentElement.clientWidth;
  if (scrollbar > 0) {
    const current = parseFloat(window.getComputedStyle(body).paddingRight) || 0;
    body.style.paddingRight = `${current + scrollbar}px`;
  }
  body.style.overflow = 'hidden';
};

const unlockScroll = () => {
  document.body.style.overflow = savedOverflow;
  document.body.style.paddingRight = savedPaddingRight;
};

export const pushOverlay = (id) => {
  if (stack.length === 0) lockScroll();
  stack.push(id);
};

export const popOverlay = (id) => {
  const idx = stack.lastIndexOf(id);
  if (idx !== -1) stack.splice(idx, 1);
  if (stack.length === 0) unlockScroll();
};

export const isTopOverlay = (id) => stack.length > 0 && stack[stack.length - 1] === id;

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const getFocusable = (root) =>
  root
    ? Array.from(root.querySelectorAll(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      )
    : [];

/** Keep Tab / Shift+Tab inside the overlay. */
export const trapTab = (e, root) => {
  const items = getFocusable(root);
  if (items.length === 0) {
    e.preventDefault();
    root?.focus();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  if (e.shiftKey && (active === first || !root.contains(active))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (active === last || !root.contains(active))) {
    e.preventDefault();
    first.focus();
  }
};

/**
 * Initial focus: an element marked data-autofocus wins; otherwise the first form
 * field (desktop only, so phones don't pop the keyboard up); otherwise the panel.
 */
export const focusInitial = (root, bodyEl) => {
  if (!root) return;
  const marked = root.querySelector('[data-autofocus]');
  if (marked) {
    marked.focus();
    return;
  }
  const finePointer = window.matchMedia?.('(pointer: fine)').matches;
  if (finePointer && bodyEl) {
    const field = Array.from(
      bodyEl.querySelectorAll('input:not([disabled]):not([readonly]):not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="date"]), textarea:not([disabled]):not([readonly])')
    ).find((el) => el.offsetParent !== null);
    if (field) {
      field.focus({ preventScroll: true });
      return;
    }
  }
  root.focus({ preventScroll: true });
};
