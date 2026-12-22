import { createSlice } from '@reduxjs/toolkit';

const appSlice = createSlice({
  name: 'app',
  initialState: {
    sidebarCollapsed: false,
    mobileSidebarOpen: false,
    pageTitle: 'Dashboard',
    activeNavId: 'dashboard',
  },
  reducers: {
    toggleSidebar: (state) => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setSidebarCollapsed: (state, action) => {
      state.sidebarCollapsed = action.payload;
    },
    toggleMobileSidebar: (state) => {
      state.mobileSidebarOpen = !state.mobileSidebarOpen;
    },
    setMobileSidebarOpen: (state, action) => {
      state.mobileSidebarOpen = action.payload;
    },
    setPageHeader: (state, action) => {
      const { title, navId } = action.payload;
      if (title) state.pageTitle = title;
      if (navId) state.activeNavId = navId;
    },
  },
});

export const {
  toggleSidebar,
  setSidebarCollapsed,
  toggleMobileSidebar,
  setMobileSidebarOpen,
  setPageHeader,
} = appSlice.actions;

export default appSlice.reducer;
