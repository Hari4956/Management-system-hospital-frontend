import brandLogo from '@/assets/brand/cosmoplanet-logo-256.webp';
import brandLogoPrint from '@/assets/brand/cosmoplanet-logo-512.webp';

export const APP_CONFIG = {
  name: 'Cosmoplanet Aesthetics',
  // Brand lockup, as on the logo: "COSMOPLANET" over "AESTHETICS".
  brandPrimary: 'Cosmoplanet',
  brandSecondary: 'Aesthetics',
  logo: brandLogo,
  // Higher resolution copy for printed documents.
  logoPrint: brandLogoPrint,
  subtitle: 'Inventory & Billing Management System',
  version: '2.0.0',
  contact: {
    phone: '+91 11 4567 8900',
    email: 'support@carepulse.com',
  },
  apiBaseUrl: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
};

export const NAV_ITEMS = [
  {
    id: 'dashboard',
    title: 'Dashboard',
    path: '/',
    icon: 'LayoutDashboard',
    permission: 'dashboard.view',
    badge: null,
  },
  {
    // Pharmacists already land on this view at '/', so the extra link is hidden for them.
    id: 'pharmacy',
    title: 'Pharmacy',
    path: '/pharmacy',
    icon: 'PillBottle',
    permission: 'inventory.view',
    hideForRoles: ['Pharmacist'],
    badge: null,
  },
  {
    id: 'patients',
    title: 'Patients',
    path: '/patients',
    icon: 'Users',
    permission: 'patients.view',
    badge: null,
  },
  {
    id: 'appointments',
    title: 'Appointments',
    path: '/appointments',
    icon: 'Calendar',
    permission: 'appointments.view',
    badge: null,
  },
  {
    id: 'schedules',
    title: 'Doctor Schedules',
    path: '/schedules',
    icon: 'CalendarClock',
    permission: ['appointments.view', 'consultations.view', 'users.view', 'schedules.manage', 'schedules.leave'],
    badge: null,
  },
  {
    id: 'consultations',
    title: 'Consultations',
    path: '/consultations',
    icon: 'Stethoscope',
    permission: 'consultations.view',
    badge: null,
  },
  {
    id: 'procedures',
    title: 'Procedures',
    path: '/procedures',
    icon: 'Sparkles',
    permission: 'procedures.view',
    badge: null,
  },
  {
    // Pharmacy hand-off: prescriptions from consultations, waiting to be dispensed.
    id: 'prescriptions',
    title: 'Prescriptions',
    path: '/prescriptions',
    icon: 'ClipboardList',
    permission: 'prescriptions.dispense',
    badge: null,
  },
  {
    id: 'billing',
    title: 'Billing',
    path: '/billing',
    icon: 'Receipt',
    permission: 'billing.view',
    badge: null,
  },
  {
    id: 'medicines',
    title: 'Medicines',
    path: '/medicines',
    icon: 'Pill',
    permission: 'medicines.view',
    badge: null,
  },
  {
    id: 'inventory',
    title: 'Inventory',
    path: '/inventory',
    icon: 'Package',
    permission: 'inventory.view',
    badge: null,
  },
  {
    id: 'purchases',
    title: 'Purchases',
    path: '/purchases',
    icon: 'ShoppingCart',
    permission: 'purchases.view',
    badge: null,
  },
  {
    id: 'suppliers',
    title: 'Suppliers',
    path: '/suppliers',
    icon: 'Truck',
    permission: 'suppliers.view',
    badge: null,
  },
  {
    id: 'reports',
    title: 'Reports',
    path: '/reports',
    icon: 'BarChart3',
    permission: 'reports.view',
    badge: null,
  },
  {
    id: 'users',
    title: 'Users',
    path: '/users',
    icon: 'UserCheck',
    permission: 'users.view',
    badge: null,
  },
  {
    // Managed list of hospital departments staff are assigned to.
    id: 'departments',
    title: 'Departments',
    path: '/departments',
    icon: 'Building2',
    permission: 'departments.manage',
    badge: null,
  },
  {
    // Roles, permission matrix and user role assignment.
    id: 'access-control',
    title: 'Access Control',
    path: '/access-control',
    icon: 'KeyRound',
    permission: 'roles.manage',
    badge: null,
  },
  {
    id: 'notifications',
    title: 'Notifications',
    path: '/notifications',
    icon: 'Bell',
    permission: null, // visible to every signed-in user
    badge: null,
  },
  {
    id: 'settings',
    title: 'Settings',
    path: '/settings',
    icon: 'Settings',
    permission: ['settings.view', 'settings.manage'],
    badge: null,
  },
];

export const STATUS_COLORS = {
  success: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  warning: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  danger: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-200 dark:border-rose-800',
  info: 'bg-primary-100 text-primary-800 dark:bg-primary-950/60 dark:text-primary-300 border-primary-200 dark:border-primary-800',
  default: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
};
