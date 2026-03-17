import { create } from 'zustand';

// Store colors as RGB channel values so Tailwind opacity modifiers work
// e.g., --color-primary: 124 58 237  →  rgb(var(--color-primary) / 0.8)
const themes = {
  phantom: {
    name: 'Phantom',
    emoji: '👻',
    primary: '124 58 237',
    primaryLight: '167 139 250',
    accentGhost: '99 102 241',
    accentGreen: '16 185 129',
    darkBg: '15 15 26',
    darkSurface: '26 26 46',
    darkPanel: '22 33 62',
  },
  ocean: {
    name: 'Ocean',
    emoji: '🌊',
    primary: '14 165 233',
    primaryLight: '56 189 248',
    accentGhost: '6 182 212',
    accentGreen: '16 185 129',
    darkBg: '12 18 34',
    darkSurface: '22 32 50',
    darkPanel: '26 41 66',
  },
  emerald: {
    name: 'Emerald',
    emoji: '🌿',
    primary: '16 185 129',
    primaryLight: '52 211 153',
    accentGhost: '20 184 166',
    accentGreen: '34 197 94',
    darkBg: '10 22 18',
    darkSurface: '18 38 32',
    darkPanel: '22 56 48',
  },
  rose: {
    name: 'Rose',
    emoji: '🌸',
    primary: '225 29 72',
    primaryLight: '251 113 133',
    accentGhost: '236 72 153',
    accentGreen: '16 185 129',
    darkBg: '22 10 18',
    darkSurface: '42 21 32',
    darkPanel: '61 26 46',
  },
};

const useThemeStore = create((set, get) => ({
  currentTheme: localStorage.getItem('ghostchat_theme') || 'phantom',
  themes,

  setTheme: (themeKey) => {
    localStorage.setItem('ghostchat_theme', themeKey);
    set({ currentTheme: themeKey });
    applyTheme(themeKey);
  },

  getThemeConfig: () => {
    return themes[get().currentTheme] || themes.phantom;
  },
}));

function applyTheme(themeKey) {
  const theme = themes[themeKey] || themes.phantom;
  const root = document.documentElement;
  root.style.setProperty('--color-primary', theme.primary);
  root.style.setProperty('--color-primary-light', theme.primaryLight);
  root.style.setProperty('--color-accent-ghost', theme.accentGhost);
  root.style.setProperty('--color-accent-green', theme.accentGreen);
  root.style.setProperty('--color-dark-bg', theme.darkBg);
  root.style.setProperty('--color-dark-surface', theme.darkSurface);
  root.style.setProperty('--color-dark-panel', theme.darkPanel);
}

// Apply on first load
applyTheme(localStorage.getItem('ghostchat_theme') || 'phantom');

export default useThemeStore;
