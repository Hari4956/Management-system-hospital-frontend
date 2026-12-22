import { useCallback, useMemo } from 'react';
import useAuth from '@/hooks/useAuth';
import usePermission from '@/hooks/usePermission';
import { isFullAccess } from '../utils/permissionGroups';

/**
 * What the signed-in admin may change on the Access Control page. Mirrors the server rules
 * (roleController / userController) so controls are disabled up front instead of failing on save.
 */
export const useActorAccess = () => {
  const { user, permissions } = useAuth();
  const { hasPermission } = usePermission();
  const actorIsSuper = (permissions || []).includes('*');
  const mine = useMemo(() => new Set(permissions || []), [permissions]);
  const myId = user?.id ? String(user.id) : '';
  const myRoleId = user?.roleId ? String(user.roleId) : '';

  /** A non-super actor may only hand out permissions they hold themselves. */
  const canGrant = useCallback((key) => actorIsSuper || mine.has(key), [actorIsSuper, mine]);

  /** Why this role's permissions can't be edited by me ('' when they can). */
  const roleLockReason = useCallback(
    (role) => {
      if (!role) return '';
      if (role.roleName === 'Admin') return 'The Admin role always has full access.';
      if (isFullAccess(role) && !actorIsSuper) return 'Only a full administrator can change an administrator role.';
      if (!actorIsSuper && myRoleId && String(role._id) === myRoleId) return 'You cannot change the permissions of your own role.';
      return '';
    },
    [actorIsSuper, myRoleId]
  );

  /** Can I assign this role to a user? (no role with permissions beyond mine) */
  const canAssignRole = useCallback(
    (role) => {
      if (!role) return false;
      if (actorIsSuper) return true;
      if (isFullAccess(role)) return false;
      return (role.permissions || []).every((p) => mine.has(p));
    },
    [actorIsSuper, mine]
  );

  return {
    actorIsSuper,
    myId,
    myRoleId,
    canGrant,
    roleLockReason,
    canAssignRole,
    canEditUsers: hasPermission('users.edit'),
    canViewUsers: hasPermission('users.view'),
  };
};

export default useActorAccess;
