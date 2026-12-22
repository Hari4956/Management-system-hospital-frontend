import React from 'react';
import { NavLink } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { setMobileSidebarOpen } from '@/store/slices/appSlice';
import usePermission from '@/hooks/usePermission';
import useAuth from '@/hooks/useAuth';
import { NAV_ITEMS, APP_CONFIG } from '@/constants';
import { BrandLogo, BrandWordmark } from '@/components/common/BrandLogo';
import {
  LayoutDashboard,
  Users,
  Calendar,
  Stethoscope,
  Receipt,
  Pill,
  Package,
  ShoppingCart,
  Truck,
  BarChart3,
  UserCheck,
  Settings,
  Activity,
  Bell,
  PillBottle,
  CalendarClock,
  ClipboardList,
  KeyRound,
  Building2,
  Sparkles,
} from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { ProfileAvatar } from '@/features/profile/components/ProfileAvatar';

const iconMap = {
  LayoutDashboard,
  Bell,
  Users,
  Calendar,
  CalendarClock,
  ClipboardList,
  Stethoscope,
  Receipt,
  Pill,
  PillBottle,
  Package,
  ShoppingCart,
  Truck,
  BarChart3,
  UserCheck,
  Building2,
  KeyRound,
  Sparkles,
  Settings,
};

export const Sidebar = () => {
  const dispatch = useDispatch();
  const { sidebarCollapsed, mobileSidebarOpen } = useSelector((state) => state.app);
  const { hasPermission, hasAnyPermission } = usePermission();
  const { user, role } = useAuth();

  // Filter items dynamically strictly using permissions
  const authorizedNavItems = NAV_ITEMS.filter(
    (item) =>
      (Array.isArray(item.permission) ? hasAnyPermission(item.permission) : hasPermission(item.permission)) &&
      !(item.hideForRoles || []).includes(role)
  );

  const renderNavList = (isMobile = false) => (
    <nav className="flex-1 min-h-0 overflow-y-auto space-y-1 px-3 py-3">
      {authorizedNavItems.map((item) => {
        const IconComponent = iconMap[item.icon] || Activity;
        return (
          <NavLink
            key={item.id}
            to={item.path}
            onClick={() => isMobile && dispatch(setMobileSidebarOpen(false))}
            className={({ isActive }) =>
              `group relative flex items-center gap-3 px-3 py-2.5 rounded-xl font-semibold text-xs transition-all duration-200 ${
                isActive
                  ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/50 dark:text-primary-300 before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:rounded-r-full before:bg-primary-600 dark:before:bg-primary-400'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
              }`
            }
          >
            <IconComponent className="w-4.5 h-4.5 shrink-0" />
            {(!sidebarCollapsed || isMobile) && (
              <span className="truncate flex-1">{item.title}</span>
            )}
            {(!sidebarCollapsed || isMobile) && item.badge && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                {item.badge}
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 h-full min-h-0 border-r border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 transition-all duration-300 ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        {/* Hospital Branding */}
        <div className={`flex h-16 shrink-0 items-center border-b border-slate-200/80 dark:border-slate-800 ${sidebarCollapsed ? 'justify-center px-2' : 'px-4'}`}>
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo className="w-10 h-10 drop-shadow-sm" />
            {!sidebarCollapsed && (
              <div className="animate-fade-in overflow-hidden">
                <BrandWordmark />
              </div>
            )}
          </div>
        </div>

        {/* Dynamic Permission Nav Links */}
        {renderNavList(false)}

        {/* User Role Card in Sidebar Footer */}
        {!sidebarCollapsed && user && (
          <div className="shrink-0 p-3 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 m-2 rounded-xl">
            <div className="flex items-center gap-2">
              <ProfileAvatar name={user.name} photo={user.profilePhoto} size="xs" className="shadow-none ring-slate-50 dark:ring-slate-900" />
              <div className="overflow-hidden">
                <p className="text-xs font-extrabold text-slate-800 dark:text-slate-200 truncate">{user.name}</p>
                <p className="text-[10px] text-primary-600 dark:text-primary-400 font-semibold">{role} Role</p>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Drawer Navigation */}
      <Drawer
        isOpen={mobileSidebarOpen}
        onClose={() => dispatch(setMobileSidebarOpen(false))}
        title={APP_CONFIG.name}
        subtitle={`${role} Portal`}
        position="left"
        size="max-w-xs"
      >
        {renderNavList(true)}
      </Drawer>
    </>
  );
};

export default Sidebar;
