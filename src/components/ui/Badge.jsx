import React from 'react';
import { STATUS_COLORS } from '@/constants';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export const Badge = ({ children, variant = 'default', className, dot = false, ...props }) => {
  const colorClass = STATUS_COLORS[variant] || STATUS_COLORS.default;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border transition-colors',
        colorClass,
        className
      )}
      {...props}
    >
      {dot && (
        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      )}
      <span>{children}</span>
    </span>
  );
};

export default Badge;
