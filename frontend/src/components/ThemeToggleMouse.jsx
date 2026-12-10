import { useState, useEffect, useRef } from 'react';

export default function ThemeToggleMouse() {
  const [theme, setTheme] = useState('dark');
  const skipFirstThemeEffect = useRef(true);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('theme') || 'dark';
      document.documentElement.setAttribute('data-theme', savedTheme);
      setTheme(savedTheme);
    } catch {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  }, []);

  useEffect(() => {
    if (skipFirstThemeEffect.current) {
      skipFirstThemeEffect.current = false;
      return;
    }
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('theme', theme);
    } catch {
      // Theme still changes for this session if storage is unavailable.
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <button
      type="button"
      className="mouse-toggle-wrapper"
      onClick={toggleTheme}
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
      title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
    >
      <div className="mouse-cable"></div>
      <div className="mouse-body">
        <div className="mouse-wheel"></div>
        <div className="mouse-line"></div>
      </div>
    </button>
  );
}
