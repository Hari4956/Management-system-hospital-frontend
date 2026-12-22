import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { pushOverlay, popOverlay, isTopOverlay, trapTab } from './overlayStack';

export const Drawer = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  position = 'right',
  size = 'max-w-md',
}) => {
  const id = useId();
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return undefined;
    const previouslyFocused = document.activeElement;
    pushOverlay(id);
    const raf = requestAnimationFrame(() => panelRef.current?.focus({ preventScroll: true }));

    const handleKeyDown = (e) => {
      if (!isTopOverlay(id)) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current?.();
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
  }, [isOpen, id]);

  if (!isOpen) return null;

  const isLeft = position === 'left';

  const drawerContent = (
    <div className="fixed inset-0 z-[9999] overflow-hidden">
      <div
        className="fixed inset-0 bg-slate-950/55 backdrop-blur-[3px] animate-modal-backdrop"
        onClick={() => onCloseRef.current?.()}
        aria-hidden="true"
      />

      <div className={`fixed inset-y-0 ${isLeft ? 'left-0 pr-10' : 'right-0 pl-10'} flex ${size} w-full z-10 pointer-events-none`}>
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? `${id}-title` : undefined}
          tabIndex={-1}
          className={`pointer-events-auto relative w-full bg-white dark:bg-slate-900 ${
            isLeft ? 'border-r animate-drawer-left' : 'border-l animate-drawer-right'
          } border-slate-200/80 dark:border-slate-700/60 shadow-[0_0_60px_-12px_rgba(15,23,42,0.45)] dark:shadow-[0_0_60px_-12px_rgba(0,0,0,0.8)] flex flex-col focus:outline-none`}
        >
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 px-5 py-4 shrink-0">
            <div className="min-w-0">
              {title && (
                <h3 id={`${id}-title`} className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {title}
                </h3>
              )}
              {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>}
            </div>
            <button
              type="button"
              onClick={() => onCloseRef.current?.()}
              title="Close (Esc)"
              aria-label="Close"
              className="-mr-1.5 p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">{children}</div>

          {footer && (
            <div className="flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/95 px-5 py-4 shrink-0">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(drawerContent, document.body);
};

export default Drawer;
