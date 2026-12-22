import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Maximize2, Minimize2, AlertTriangle } from 'lucide-react';
import { pushOverlay, popOverlay, isTopOverlay, trapTab, focusInitial } from './overlayStack';

/** Accent colours for the header icon tile. */
const TONES = {
  primary: 'bg-primary-50 text-primary-600 ring-primary-100 dark:bg-primary-950/60 dark:text-primary-300 dark:ring-primary-900',
  success: 'bg-emerald-50 text-emerald-600 ring-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-900',
  warning: 'bg-amber-50 text-amber-600 ring-amber-100 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-900',
  danger: 'bg-rose-50 text-rose-600 ring-rose-100 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-900',
  info: 'bg-sky-50 text-sky-600 ring-sky-100 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-900',
};

/**
 * Shared popup used by every page.
 *
 * Desktop: centred card. Phones: bottom sheet with full-width footer buttons.
 * Escape, the close button and a backdrop click all close it, but if the user has
 * typed into a form inside it, they are asked before their changes are thrown away
 * (opt out with confirmDiscard={false}). Footer buttons that call onClose directly
 * (e.g. "Cancel") are treated as a deliberate choice and close straight away.
 */
export const Modal = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon: Icon,
  tone = 'primary',
  children,
  footer,
  maxWidth = 'max-w-3xl',
  allowMaximize = true,
  defaultMaximized = false,
  hideHeader = false,
  closeOnBackdrop = true,
  confirmDiscard = true,
  bodyClassName = '',
}) => {
  const id = useId();
  const titleId = `${id}-title`;
  const descId = `${id}-desc`;

  const panelRef = useRef(null);
  const bodyRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [isMaximized, setIsMaximized] = useState(defaultMaximized);
  const [isDirty, setIsDirty] = useState(false);
  const [showDiscard, setShowDiscard] = useState(false);
  const [scrollEdge, setScrollEdge] = useState({ top: true, bottom: true });

  const dirtyRef = useRef(false);
  dirtyRef.current = isDirty;
  const discardRef = useRef(false);
  discardRef.current = showDiscard;

  // Fresh state every time the popup opens.
  useEffect(() => {
    if (isOpen) {
      setIsMaximized(defaultMaximized);
      setIsDirty(false);
      setShowDiscard(false);
    }
  }, [isOpen, defaultMaximized]);

  const requestClose = useCallback(() => {
    if (confirmDiscard && dirtyRef.current) {
      setShowDiscard(true);
      return;
    }
    onCloseRef.current?.();
  }, [confirmDiscard]);

  // Stack registration, scroll lock, keyboard handling and focus restore.
  useEffect(() => {
    if (!isOpen) return undefined;
    const previouslyFocused = document.activeElement;
    pushOverlay(id);

    const raf = requestAnimationFrame(() => focusInitial(panelRef.current, bodyRef.current));

    const handleKeyDown = (e) => {
      if (!isTopOverlay(id)) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (discardRef.current) setShowDiscard(false);
        else requestClose();
      } else if (e.key === 'Tab') {
        trapTab(e, panelRef.current);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', handleKeyDown);
      popOverlay(id);
      if (previouslyFocused && typeof previouslyFocused.focus === 'function' && document.contains(previouslyFocused)) {
        previouslyFocused.focus({ preventScroll: true });
      }
    };
  }, [isOpen, id, requestClose]);

  // Focus the "Keep editing" button when the discard prompt appears.
  useEffect(() => {
    if (showDiscard) {
      panelRef.current?.querySelector('[data-discard-keep]')?.focus();
    }
  }, [showDiscard]);

  // Scroll shadows: show a divider shadow only when content is hidden above/below.
  const updateScrollEdge = useCallback(() => {
    const el = bodyRef.current;
    if (!el) return;
    const top = el.scrollTop <= 2;
    const bottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
    setScrollEdge((prev) => (prev.top === top && prev.bottom === bottom ? prev : { top, bottom }));
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;
    const el = bodyRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    updateScrollEdge();
    const ro = new ResizeObserver(updateScrollEdge);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [isOpen, isMaximized, updateScrollEdge]);

  // Typing into a form inside the popup marks it as having unsaved changes.
  const markDirty = (e) => {
    if (!confirmDiscard || dirtyRef.current) return;
    const t = e.target;
    if (t && t.closest && t.closest('form') && !t.closest('[data-no-dirty]')) setIsDirty(true);
  };

  if (!isOpen) return null;

  const showHeader = !hideHeader && (title || onClose);

  const modalContent = (
    <div className="fixed inset-0 z-[9999]">
      {/* Backdrop (covers navbar and sidebar) */}
      <div
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-[3px] animate-modal-backdrop"
        onClick={closeOnBackdrop ? requestClose : undefined}
        aria-hidden="true"
      />

      {/* Positioner: bottom sheet on phones, centred card from sm upwards */}
      <div
        className="fixed inset-0 flex items-end sm:items-center justify-center sm:p-6 pointer-events-none"
      >
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? titleId : undefined}
          aria-describedby={subtitle ? descId : undefined}
          tabIndex={-1}
          onInputCapture={markDirty}
          onChangeCapture={markDirty}
          className={`pointer-events-auto relative w-full flex flex-col overflow-hidden text-left bg-white dark:bg-slate-900 ring-1 ring-slate-900/5 dark:ring-white/10 shadow-[0_24px_64px_-12px_rgba(15,23,42,0.35)] dark:shadow-[0_24px_64px_-12px_rgba(0,0,0,0.8)] focus:outline-none animate-modal-enter rounded-t-2xl sm:rounded-2xl ${
            isMaximized
              ? 'max-h-[96dvh] sm:max-w-none sm:w-[98vw] sm:h-[94vh] sm:max-h-none'
              : `max-h-[92dvh] sm:max-h-[88vh] ${maxWidth}`
          }`}
        >
          {/* Grab handle (phones) */}
          <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 shrink-0" aria-hidden="true">
            <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
          </div>

          {/* Header */}
          {showHeader && (
            <div
              className={`relative z-10 flex items-start gap-3 px-5 sm:px-6 pt-3 sm:pt-5 pb-4 shrink-0 bg-white dark:bg-slate-900 border-b transition-shadow duration-200 ${
                scrollEdge.top
                  ? 'border-slate-100 dark:border-slate-800'
                  : 'border-slate-200 dark:border-slate-700 shadow-[0_6px_12px_-8px_rgba(15,23,42,0.18)]'
              }`}
            >
              {Icon && (
                <div
                  className={`hidden min-[420px]:flex w-10 h-10 shrink-0 items-center justify-center rounded-xl ring-4 ${TONES[tone] || TONES.primary}`}
                  aria-hidden="true"
                >
                  <Icon className="w-5 h-5" />
                </div>
              )}

              <div className="min-w-0 flex-1 pt-0.5">
                {title && (
                  <h3
                    id={titleId}
                    className="text-base sm:text-lg font-bold leading-snug text-slate-900 dark:text-slate-100 break-words"
                  >
                    {title}
                  </h3>
                )}
                {subtitle && (
                  <p id={descId} className="text-xs sm:text-[13px] leading-relaxed text-slate-500 dark:text-slate-400 mt-0.5">
                    {subtitle}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1 -mr-1.5 shrink-0">
                {allowMaximize && (
                  <button
                    type="button"
                    onClick={() => setIsMaximized((m) => !m)}
                    title={isMaximized ? 'Restore size' : 'Expand to full screen'}
                    aria-label={isMaximized ? 'Restore size' : 'Expand to full screen'}
                    className="hidden sm:inline-flex p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 transition-colors cursor-pointer"
                  >
                    {isMaximized ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                )}
                {onClose && (
                  <button
                    type="button"
                    onClick={requestClose}
                    title="Close (Esc)"
                    aria-label="Close"
                    className="inline-flex p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Scrollable body */}
          <div
            ref={bodyRef}
            onScroll={updateScrollEdge}
            className={`px-5 sm:px-6 py-5 overflow-y-auto overscroll-contain flex-1 min-h-0 ${bodyClassName}`}
          >
            {children}
          </div>

          {/* Footer: stacked full-width buttons on phones, right-aligned row from sm */}
          {footer && (
            <div
              className={`relative z-10 shrink-0 px-5 sm:px-6 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:pb-3.5 bg-slate-50/90 dark:bg-slate-900/95 border-t transition-shadow duration-200 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end sm:gap-2.5 [&>button]:w-full sm:[&>button]:w-auto [&_button]:min-h-9 [&_button]:px-4 ${
                scrollEdge.bottom
                  ? 'border-slate-100 dark:border-slate-800'
                  : 'border-slate-200 dark:border-slate-700 shadow-[0_-6px_12px_-8px_rgba(15,23,42,0.18)]'
              }`}
            >
              {footer}
            </div>
          )}

          {/* Unsaved-changes prompt */}
          {showDiscard && (
            <div className="absolute inset-0 z-20 flex items-center justify-center p-5 bg-white/70 dark:bg-slate-950/70 backdrop-blur-[2px] animate-modal-backdrop">
              <div
                role="alertdialog"
                aria-labelledby={`${id}-discard-title`}
                aria-describedby={`${id}-discard-desc`}
                className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 ring-1 ring-slate-900/10 dark:ring-white/10 shadow-xl p-5 text-center animate-modal-enter"
              >
                <div className="mx-auto w-11 h-11 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 ring-4 ring-amber-100 dark:ring-amber-900 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h4 id={`${id}-discard-title`} className="mt-3 text-base font-bold text-slate-900 dark:text-slate-100">
                  Discard unsaved changes?
                </h4>
                <p id={`${id}-discard-desc`} className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  You have entered details that have not been saved yet.
                </p>
                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    data-discard-keep
                    onClick={() => setShowDiscard(false)}
                    className="min-h-10 px-4 rounded-lg text-sm font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 cursor-pointer"
                  >
                    Keep editing
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowDiscard(false);
                      onCloseRef.current?.();
                    }}
                    className="min-h-10 px-4 rounded-lg text-sm font-semibold bg-rose-600 hover:bg-rose-700 text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 cursor-pointer"
                  >
                    Discard
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};

export default Modal;
