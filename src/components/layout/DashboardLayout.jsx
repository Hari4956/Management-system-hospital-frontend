import React, { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import Breadcrumb from './Breadcrumb';
import { useSessionRefresh } from '@/hooks/useSessionRefresh';

/** Id of the scrolling content area (the window itself never scrolls in the app shell). */
export const APP_SCROLL_ID = 'app-main';

/** Scroll the app's content area, e.g. back to the top after changing a list page. */
export const scrollAppContent = (options = { top: 0, behavior: 'smooth' }) => {
  const el = document.getElementById(APP_SCROLL_ID);
  if (el) el.scrollTo(options);
  else window.scrollTo(options);
};

export const DashboardLayout = () => {
  const { pathname } = useLocation();
  const mainRef = useRef(null);

  // Role/permission changes made by an admin reach this session without signing out.
  useSessionRefresh();

  // Opening another page starts at its top, not at the previous page's scroll position.
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    // Fixed to the viewport: the sidebar and top bar stay put, only <main> scrolls.
    <div className="flex h-dvh overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Sidebar Navigation */}
      <Sidebar />

      {/* Main Container */}
      <div className="flex flex-1 flex-col overflow-hidden min-w-0 min-h-0">
        {/* Top Navbar */}
        <Navbar />

        {/* Dynamic Breadcrumbs */}
        <Breadcrumb />

        {/* Main Content Viewport */}
        <main id={APP_SCROLL_ID} ref={mainRef} className="flex-1 min-h-0 overflow-y-auto px-4 pb-8 md:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
