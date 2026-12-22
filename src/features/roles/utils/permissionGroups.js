/** Module order follows the sidebar, so the matrix reads like the app. */
const MODULE_ORDER = [
  'Dashboard',
  'Patients',
  'Appointments',
  'Doctor Schedules',
  'Consultations',
  'Prescriptions',
  'Billing',
  'Payments',
  'Medicines',
  'Inventory',
  'Purchases',
  'Suppliers',
  'Reports',
  'Users',
  'Settings',
];

/**
 * Catalog modules with no screen in the app yet. They are hidden from the matrix, but a
 * role that already holds one of these keys keeps it (the form only edits what it shows).
 */
export const HIDDEN_MODULES = new Set(['Expenses']);

const ACTION_ORDER = ['view', 'create', 'edit', 'adjust', 'dispense', 'leave', 'manage', 'export', 'delete'];

const actionRank = (key) => {
  const action = String(key).split('.').pop();
  const i = ACTION_ORDER.indexOf(action);
  return i === -1 ? ACTION_ORDER.length : i;
};

const moduleRank = (name) => {
  const i = MODULE_ORDER.indexOf(name);
  return i === -1 ? MODULE_ORDER.length : i;
};

/** Short action label for a key, e.g. 'billing.create' -> 'Create'. */
export const actionLabel = (key) => {
  const [resource, ...rest] = String(key).split('.');
  const action = rest.pop() || key;
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  // Several "manage" keys share a module (e.g. roles/settings/backup), so name what they manage.
  if (action === 'manage' && resource && resource !== action) return `Manage ${cap(resource)}`;
  return cap(action);
};

/**
 * Group the catalog by module: [{ module, items: [{ permissionKey, module, description }] }].
 * Hidden modules are left out.
 */
export const groupPermissions = (catalog = []) => {
  const map = new Map();
  for (const p of catalog) {
    if (!p || !p.permissionKey || HIDDEN_MODULES.has(p.module)) continue;
    const mod = p.module || 'Other';
    if (!map.has(mod)) map.set(mod, []);
    map.get(mod).push(p);
  }
  return [...map.entries()]
    .sort(([a], [b]) => moduleRank(a) - moduleRank(b) || a.localeCompare(b))
    .map(([module, items]) => ({
      module,
      items: [...items].sort(
        (a, b) => actionRank(a.permissionKey) - actionRank(b.permissionKey) || a.permissionKey.localeCompare(b.permissionKey)
      ),
    }));
};

export const isFullAccess = (role) =>
  !!role && (role.roleName === 'Admin' || (Array.isArray(role.permissions) && role.permissions.includes('*')));
