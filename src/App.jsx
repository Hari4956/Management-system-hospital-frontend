import React from "react";
import { Provider } from "react-redux";
import { Toaster } from "react-hot-toast";
import { store } from "@/store";
import AppRouter from "@/routes/AppRouter";
import { useThemeSync } from "@/hooks/useTheme";

// Toasts use the theme CSS variables from globals.css, so they follow light/dark mode.
const toastOptions = {
  style: {
    background: "var(--surface)",
    color: "var(--surface-fg)",
    border: "1px solid var(--surface-border)",
    borderRadius: "12px",
    fontSize: "13px",
    fontWeight: 600,
    boxShadow: "0 10px 30px -12px rgba(0, 0, 0, 0.25)",
  },
  success: {
    iconTheme: { primary: "var(--chart-3)", secondary: "var(--surface)" },
  },
  error: {
    iconTheme: { primary: "var(--chart-5)", secondary: "var(--surface)" },
  },
};

const ThemeSync = () => {
  useThemeSync();
  return null;
};

export function App() {
  return (
    <Provider store={store}>
      <ThemeSync />
      <AppRouter />
      {/* Single global toast container (covers public pages such as /login) */}
      {/* Above popups (z 9999), so messages raised while a popup is open stay visible */}
      <Toaster
        position="top-right"
        toastOptions={toastOptions}
        containerStyle={{ zIndex: 10050 }}
      />
    </Provider>
  );
}

export default App;
