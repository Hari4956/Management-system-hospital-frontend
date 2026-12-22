import React from 'react';

/**
 * Form field label. A trailing "*" in the label text (e.g. "Age *") is drawn as a
 * red required marker, and screen readers hear "required" instead of "star".
 */
export const FieldLabel = ({ htmlFor, children }) => {
  let text = children;
  let required = false;
  if (typeof children === 'string' && /\s*\*\s*$/.test(children)) {
    text = children.replace(/\s*\*\s*$/, '');
    required = true;
  }

  return (
    <label
      htmlFor={htmlFor}
      className="field-label block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300"
    >
      {text}
      {required && (
        <>
          <span className="ml-0.5 text-rose-500 dark:text-rose-400" aria-hidden="true">*</span>
          <span className="sr-only"> (required)</span>
        </>
      )}
    </label>
  );
};

export default FieldLabel;
