import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import useAuth from '@/hooks/useAuth';
import usePermission from '@/hooks/usePermission';

export const ProtectedRoute = ({ children, permission }) => {
  const { isAuthenticated } = useAuth();
  const { hasPermission, hasAnyPermission } = usePermission();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // `permission` may be one key or a list (allowed when the user has any of them).
  const allowed = Array.isArray(permission) ? hasAnyPermission(permission) : hasPermission(permission);
  if (permission && !allowed) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};

export default ProtectedRoute;
