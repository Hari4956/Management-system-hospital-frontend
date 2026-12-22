import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { toggleSidebar, toggleMobileSidebar } from '@/store/slices/appSlice';
import { ThemeMenu } from '@/components/layout/ThemeMenu';
import useAuth from '@/hooks/useAuth';
import { Menu, Search, User, ChevronDown, LogOut, KeyRound } from 'lucide-react';
import NotificationBell from '@/features/notifications/components/NotificationBell';
import { resetNotificationState } from '@/features/notifications/hooks/useNotificationSync';
import { Button } from '@/components/ui/Button';
import { ProfileAvatar } from '@/features/profile/components/ProfileAvatar';
import { showToast } from '@/utils/toastUtility';

export const Navbar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, role, logout } = useAuth();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const handleLogout = async () => {
    setShowProfileMenu(false);
    await logout();
    resetNotificationState();
    showToast.info('Logged out successfully');
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 px-4 md:px-6 backdrop-blur-md transition-colors">
      {/* Left section: Sidebar toggle & quick search */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            if (window.innerWidth < 768) {
              dispatch(toggleMobileSidebar());
            } else {
              dispatch(toggleSidebar());
            }
          }}
          className="p-2 rounded-lg text-slate-600 dark:text-slate-300"
          title="Toggle Sidebar"
        >
          <Menu className="w-5 h-5" />
        </Button>

        {/* Global Search Bar */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-400 text-xs w-60">
          <Search className="w-4 h-4 shrink-0" />
          <span className="truncate">Search system records...</span>
          <kbd className="ml-auto text-[10px] bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 px-1.5 py-0.5 rounded font-mono">⌘K</kbd>
        </div>
      </div>

      {/* Right section: Theme toggle, Notifications, User profile */}
      <div className="flex items-center gap-2">
        {/* Theme Toggle */}
        <ThemeMenu />

        {/* Notifications (every signed-in user) */}
        <NotificationBell
          open={showNotifications}
          onOpenChange={(next) => {
            setShowNotifications(next);
            if (next) setShowProfileMenu(false);
          }}
        />

        {/* Profile Dropdown */}
        <div className="relative ml-1 border-l border-slate-200 dark:border-slate-800 pl-3">
          <button
            type="button"
            onClick={() => {
              setShowProfileMenu(!showProfileMenu);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2.5 rounded-lg p-1 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left"
          >
            <ProfileAvatar name={user?.name} photo={user?.profilePhoto} size="xs" className="shadow-none" />
            <div className="hidden sm:block">
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-none">{user?.name || 'User'}</p>
              <p className="text-[10px] font-semibold text-primary-600 dark:text-primary-400 mt-0.5">{role || 'Role'}</p>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-400 hidden sm:block" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-52 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1.5 shadow-xl animate-fade-in z-50">
              <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{user?.name}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{user?.email}</p>
              </div>
              <div className="pt-1 space-y-0.5">
                <Link
                  to="/profile"
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  <User className="w-4 h-4" />
                  <span>My profile</span>
                </Link>
                <Link
                  to="/profile?tab=security"
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>Security &amp; password</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 text-left px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
