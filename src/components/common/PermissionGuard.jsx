import React from 'react';
import usePermission from '@/hooks/usePermission';

export const PermissionGuard = ({
  children,
  permission,
  anyPermissions,
  allPermissions,
  fallback = null,
}) => {
  const { hasPermission, hasAnyPermission, hasAllPermissions } = usePermission();

  let isAllowed = true;

  if (permission) {
    isAllowed = hasPermission(permission);
  } else if (anyPermissions && anyPermissions.length > 0) {
    isAllowed = hasAnyPermission(anyPermissions);
  } else if (allPermissions && allPermissions.length > 0) {
    isAllowed = hasAllPermissions(allPermissions);
  }

  if (!isAllowed) {
    return fallback;
  }

  return <>{children}</>;
};

export default PermissionGuard;
