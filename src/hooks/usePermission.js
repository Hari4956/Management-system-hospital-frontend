import useAuth from './useAuth';

export const usePermission = () => {
  const { permissions } = useAuth();

  const hasPermission = (permissionKey) => {
    if (!permissionKey) return true;
    if (!permissions || !Array.isArray(permissions)) return false;
    return permissions.includes('*') || permissions.includes(permissionKey);
  };

  const hasAnyPermission = (permissionKeys = []) => {
    if (!permissionKeys || permissionKeys.length === 0) return true;
    return permissionKeys.some((key) => hasPermission(key));
  };

  const hasAllPermissions = (permissionKeys = []) => {
    if (!permissionKeys || permissionKeys.length === 0) return true;
    return permissionKeys.every((key) => hasPermission(key));
  };

  return {
    permissions,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
  };
};

export default usePermission;
