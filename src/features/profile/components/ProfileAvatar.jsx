import React, { useState } from 'react';
import { getInitials } from '../profileUtils';

const SIZES = {
  xs: 'w-8 h-8 text-[11px] ring-2',
  sm: 'w-10 h-10 text-sm ring-4',
  md: 'w-16 h-16 text-xl ring-4',
  lg: 'w-24 h-24 text-3xl ring-4',
};

/** Photo when available (falls back on load error), otherwise initials on the brand gradient. */
export const ProfileAvatar = ({ name, photo, size = 'lg', className = '' }) => {
  const [failedSrc, setFailedSrc] = useState(null);
  const showPhoto = photo && failedSrc !== photo;

  return (
    <div
      className={`${SIZES[size] || SIZES.lg} shrink-0 rounded-full overflow-hidden flex items-center justify-center font-extrabold text-white bg-gradient-to-br from-primary-500 to-accent-600 dark:from-primary-600 dark:to-accent-700 ring-white dark:ring-slate-900 shadow-lg shadow-primary-900/20 ${className}`}
    >
      {showPhoto ? (
        <img src={photo} alt={`${name || 'User'} profile photo`} className="w-full h-full object-cover" onError={() => setFailedSrc(photo)} />
      ) : (
        <span aria-label={`${name || 'User'} initials`}>{getInitials(name)}</span>
      )}
    </div>
  );
};

export default ProfileAvatar;
