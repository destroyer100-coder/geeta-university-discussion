export const APPEARANCE_STORAGE_KEY = 'gu_appearance';

export const THEME_PRESETS = {
  forest: {
    id: 'forest',
    label: 'Forest Green',
    primary: '#0b5d2a',
    primaryHover: '#064e1f',
    primaryLight: '#ecfdf3',
    primaryBorder: '#bbf7d0',
    focus: '#16a34a',
    sidebarTop: '#06441e',
    sidebarBottom: '#022c13',
  },
  royal: {
    id: 'royal',
    label: 'Royal Blue',
    primary: '#1e3a8a',
    primaryHover: '#1e40af',
    primaryLight: '#eff6ff',
    primaryBorder: '#bfdbfe',
    focus: '#3b82f6',
    sidebarTop: '#0f2557',
    sidebarBottom: '#091636',
  },
  purple: {
    id: 'purple',
    label: 'Deep Purple',
    primary: '#6d28d9',
    primaryHover: '#5b21b6',
    primaryLight: '#f5f3ff',
    primaryBorder: '#ddd6fe',
    focus: '#8b5cf6',
    sidebarTop: '#3b1578',
    sidebarBottom: '#230b4a',
  },
  teal: {
    id: 'teal',
    label: 'Teal',
    primary: '#0f766e',
    primaryHover: '#115e59',
    primaryLight: '#f0fdfa',
    primaryBorder: '#99f6e4',
    focus: '#14b8a6',
    sidebarTop: '#0a4a44',
    sidebarBottom: '#052e2a',
  },
  amber: {
    id: 'amber',
    label: 'Amber',
    primary: '#b45309',
    primaryHover: '#92400e',
    primaryLight: '#fffbeb',
    primaryBorder: '#fde68a',
    focus: '#f59e0b',
    sidebarTop: '#592804',
    sidebarBottom: '#381802',
  },
  crimson: {
    id: 'crimson',
    label: 'Crimson',
    primary: '#be123c',
    primaryHover: '#9f1239',
    primaryLight: '#fff1f2',
    primaryBorder: '#fecdd3',
    focus: '#f43f5e',
    sidebarTop: '#630a22',
    sidebarBottom: '#3d0514',
  },
};

export const DEFAULT_APPEARANCE = {
  themeColor: 'forest',
  displayMode: 'light',
  fontSize: 'medium',
  compactView: false,
  animations: true,
};

export const loadAppearance = () => {
  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_APPEARANCE,
      ...parsed,
      themeColor: THEME_PRESETS[parsed?.themeColor] ? parsed.themeColor : DEFAULT_APPEARANCE.themeColor,
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
};

export const applyAppearance = (prefs = loadAppearance()) => {
  const root = document.documentElement;
  const preset = THEME_PRESETS[prefs.themeColor] || THEME_PRESETS.forest;

  const resolvedDark =
    prefs.displayMode === 'dark' ||
    (prefs.displayMode === 'system' &&
      window.matchMedia?.('(prefers-color-scheme: dark)').matches);

  root.style.setProperty('--primary', preset.primary);
  root.style.setProperty('--primary-hover', preset.primaryHover);
  root.style.setProperty('--primary-light', resolvedDark ? '#14291d' : preset.primaryLight);
  root.style.setProperty('--primary-border', resolvedDark ? '#27523a' : preset.primaryBorder);
  root.style.setProperty('--primary-text', resolvedDark ? '#6ee7b7' : preset.primary);
  root.style.setProperty('--border-focus', preset.focus);
  root.style.setProperty('--sidebar-top', preset.sidebarTop);
  root.style.setProperty('--sidebar-bottom', preset.sidebarBottom);

  root.setAttribute('data-theme', resolvedDark ? 'dark' : 'light');
  root.setAttribute('data-font-size', prefs.fontSize || 'medium');
  root.setAttribute('data-compact', prefs.compactView ? 'true' : 'false');
  root.setAttribute('data-animations', prefs.animations === false ? 'false' : 'true');
};

export const saveAppearance = (prefs) => {
  const next = { ...DEFAULT_APPEARANCE, ...prefs };
  try {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(next));
  } catch {}
  applyAppearance(next);
  return next;
};
