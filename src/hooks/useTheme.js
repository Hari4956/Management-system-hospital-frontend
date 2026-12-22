import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setTheme, toggleTheme, syncSystemTheme } from '@/store/slices/themeSlice';

/** Current theme preference and actions. */
export const useTheme = () => {
  const dispatch = useDispatch();
  const { mode, resolved } = useSelector((state) => state.theme);
  return {
    mode, // 'light' | 'dark' | 'system'
    resolved, // 'light' | 'dark'
    isDark: resolved === 'dark',
    setTheme: (m) => dispatch(setTheme(m)),
    toggleTheme: () => dispatch(toggleTheme()),
  };
};

/**
 * Mount once at the app root: follows OS changes while in 'system' mode and
 * enables colour transitions after the first paint (avoids a fade on load).
 */
export const useThemeSync = () => {
  const dispatch = useDispatch();
  const mode = useSelector((state) => state.theme.mode);

  useEffect(() => {
    const id = requestAnimationFrame(() => document.documentElement.classList.add('theme-ready'));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (mode !== 'system' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => dispatch(syncSystemTheme());
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, [mode, dispatch]);
};

/**
 * Chart colours read from CSS variables in globals.css, re-read when the theme changes,
 * so Recharts (which needs concrete colour strings) matches light/dark mode.
 */
const CHART_VARS = ['--chart-1', '--chart-2', '--chart-3', '--chart-4', '--chart-5', '--chart-6', '--chart-grid', '--chart-axis', '--surface', '--surface-fg', '--surface-border'];

const readChartTheme = () => {
  const cs = getComputedStyle(document.documentElement);
  const v = (name) => cs.getPropertyValue(name).trim();
  const series = CHART_VARS.slice(0, 6).map(v);
  return {
    series,
    primary: series[0],
    accent: series[1],
    success: series[2],
    warning: series[3],
    danger: series[4],
    purple: series[5],
    grid: v('--chart-grid'),
    axis: v('--chart-axis'),
    tooltip: {
      contentStyle: {
        background: v('--surface'),
        border: `1px solid ${v('--surface-border')}`,
        borderRadius: 10,
        color: v('--surface-fg'),
        fontSize: 12,
        boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
      },
      labelStyle: { color: v('--surface-fg'), fontWeight: 700 },
      itemStyle: { color: v('--surface-fg') },
      cursor: { fill: v('--chart-grid'), opacity: 0.4 },
    },
  };
};

export const useChartTheme = () => {
  const resolved = useSelector((state) => state.theme.resolved);
  const [theme, setThemeState] = useState(readChartTheme);
  useEffect(() => {
    // On a fresh page load the stylesheet can arrive after the first render, leaving the
    // CSS variables empty (invisible chart lines). Re-read on the next frames until they resolve.
    let frame;
    let tries = 0;
    const read = () => {
      const next = readChartTheme();
      setThemeState(next);
      if (!next.primary && tries++ < 60) frame = requestAnimationFrame(read);
    };
    read();
    return () => cancelAnimationFrame(frame);
  }, [resolved]);
  return theme;
};

export default useTheme;
