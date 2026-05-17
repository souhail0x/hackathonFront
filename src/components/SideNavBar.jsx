import React from 'react';
import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';

const SideNavBar = () => {
  const { isDark, toggleTheme } = useTheme();

  const navItems = [
    { name: 'Dashboard', icon: 'dashboard', path: '/' },
    { name: 'My learning', icon: 'school', path: '/learning' },
    { name: 'Progression', icon: 'insights', path: '/skills' },
    { name: 'Leaderboard', icon: 'leaderboard', path: '/leaderboard' },
    { name: 'Workspaces', icon: 'terminal', path: '/workspaces' },
  ];

  return (
    <aside className="fixed left-0 top-16 h-[calc(100vh-64px)] w-64 bg-surface-container border-r border-outline-variant flex flex-col p-md z-40 transition-colors">
      <div className="mb-xl px-xs">
        <h3 className="font-headline-sm text-headline-sm text-on-surface">Welcome back</h3>
        <p className="font-label-sm text-on-surface-variant">Continue your path</p>
      </div>
      <nav className="flex-1 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-md px-md py-sm transition-all ${
                isActive 
                  ? 'bg-primary/10 text-primary font-bold border-l-4 border-primary' 
                  : 'text-on-surface-variant hover:bg-surface-variant'
              }`
            }
          >
            <span className="material-symbols-outlined">{item.icon}</span>
            <span className="font-label-md">{item.name}</span>
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto space-y-md">
        {/* Sidebar Theme Toggle */}
        <button 
          onClick={toggleTheme}
          className="w-full flex items-center justify-between px-md py-sm bg-surface-variant border border-outline-variant rounded-xl text-on-surface hover:border-primary transition-all group"
        >
          <div className="flex items-center gap-md">
            <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors">
              {isDark ? 'dark_mode' : 'light_mode'}
            </span>
            <span className="font-label-md">{isDark ? 'Dark Mode' : 'Light Mode'}</span>
          </div>
          <div className={`w-10 h-5 rounded-full relative transition-colors ${isDark ? 'bg-primary' : 'bg-outline'}`}>
            <motion.div 
              animate={{ x: isDark ? 20 : 2 }}
              className="absolute top-1 w-3 h-3 bg-white rounded-full shadow-sm"
            />
          </div>
        </button>

        <div className="p-md bg-surface-variant border border-outline-variant hard-shadow">
          <p className="font-label-sm text-on-surface-variant mb-md uppercase tracking-wider font-bold">Pro Access</p>
          <p className="font-label-sm text-on-surface mb-md">Unlock professional certificates and projects.</p>
          <button className="w-full bg-primary text-on-primary font-label-md py-sm uppercase tracking-widest hover:translate-y-[-2px] transition-all">
            Try for free
          </button>
        </div>
      </div>
    </aside>
  );
};

export default SideNavBar;
