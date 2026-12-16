'use client';

import Button from './Button';
import { MoonIcon, SunIcon } from './Icons';
import { useTheme } from '../../context/ThemeContext';

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      aria-pressed={isDark}
    >
      {isDark ? <SunIcon size={15} /> : <MoonIcon size={15} />}
      <span>{isDark ? 'Light' : 'Dark'}</span>
    </Button>
  );
}

export default ThemeToggle;
