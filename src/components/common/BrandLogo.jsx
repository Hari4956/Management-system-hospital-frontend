import React from 'react';
import { APP_CONFIG } from '@/constants';

/** The round Cosmoplanet Aesthetics emblem. */
export const BrandLogo = ({ className = 'w-10 h-10', print = false, decorative = false }) => (
  <img
    src={print ? APP_CONFIG.logoPrint : APP_CONFIG.logo}
    alt={decorative ? '' : `${APP_CONFIG.name} logo`}
    className={`object-contain shrink-0 select-none ${className}`}
    draggable={false}
  />
);

/**
 * Name lockup matching the logo: COSMOPLANET in bold, AESTHETICS spaced out beneath.
 * `tone="light"` is for dark backgrounds (e.g. the login brand panel).
 */
export const BrandWordmark = ({ tone = 'default', size = 'md', caption }) => {
  const primary =
    tone === 'light' ? 'text-white' : 'text-slate-900 dark:text-slate-100';
  const secondary =
    tone === 'light' ? 'text-white/75' : 'text-primary-700 dark:text-primary-300';
  const big = size === 'lg';

  return (
    <div className="min-w-0 leading-none">
      <p className={`font-extrabold uppercase tracking-[0.08em] truncate ${big ? 'text-lg' : 'text-[13px]'} ${primary}`}>
        {APP_CONFIG.brandPrimary}
      </p>
      <p className={`mt-1 font-semibold uppercase tracking-[0.32em] truncate ${big ? 'text-[11px]' : 'text-[9px]'} ${secondary}`}>
        {APP_CONFIG.brandSecondary}
      </p>
      {caption && (
        <p className={`mt-1.5 text-[10px] font-medium normal-case tracking-normal truncate ${tone === 'light' ? 'text-white/60' : 'text-slate-500 dark:text-slate-400'}`}>
          {caption}
        </p>
      )}
    </div>
  );
};

export default BrandLogo;
