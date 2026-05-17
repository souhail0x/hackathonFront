import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { motion } from 'framer-motion';

const TopAppBar = () => {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  return (
    <header className="fixed top-0 w-full z-50 flex justify-between items-center px-lg h-16 bg-surface border-b border-outline-variant transition-colors">
      <div className="flex items-center gap-xl">
        <Link to="/" className="font-headline-md text-headline-md font-bold text-on-surface hover:text-primary transition-colors">Codecademy</Link>
        <nav className="hidden lg:flex items-center gap-lg">
          <Link className="font-headline-sm text-[16px] text-secondary border-b-2 border-secondary pb-1" to="/">My Home</Link>
          <a className="font-headline-sm text-[16px] text-on-surface-variant hover:text-secondary transition-colors" href="#">Catalog</a>
          <a className="font-headline-sm text-[16px] text-on-surface-variant hover:text-secondary transition-colors" href="#">Resources</a>
          <a className="font-headline-sm text-[16px] text-on-surface-variant hover:text-secondary transition-colors" href="#">Community</a>
          <a className="font-headline-sm text-[16px] text-on-surface-variant hover:text-secondary transition-colors" href="#">Pricing</a>
        </nav>
      </div>
      <div className="flex items-center gap-md">
        <div className="hidden md:flex items-center bg-surface-variant px-md py-xs border border-outline-variant rounded-lg">
          <span className="material-symbols-outlined text-on-surface-variant">search</span>
          <input 
            className="bg-transparent border-none focus:ring-0 text-label-md ml-xs w-32 xl:w-48 outline-none text-on-surface" 
            placeholder="Search" 
            type="text"
          />
        </div>

        {/* Theme Toggle Button */}
        <motion.button
          whileHover={{ scale: 1.1, rotate: 15 }}
          whileTap={{ scale: 0.9 }}
          onClick={toggleTheme}
          className="w-10 h-10 flex items-center justify-center bg-surface-variant border border-outline-variant rounded-xl text-on-surface transition-all overflow-hidden"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          <motion.span 
            key={isDark ? 'dark' : 'light'}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            className="material-symbols-outlined"
          >
            {isDark ? 'dark_mode' : 'light_mode'}
          </motion.span>
        </motion.button>

        <button className="material-symbols-outlined text-on-surface-variant p-xs">notifications</button>
        
        <div className="flex items-center gap-sm px-sm border-l border-outline-variant ml-xs">
          <Link to="/my-profile" className="flex items-center gap-sm hover:opacity-80 transition-opacity group">
            <div className="w-8 h-8 bg-primary rounded-full overflow-hidden border border-outline group-hover:border-primary transition-colors">
              <img 
                alt="User profile avatar" 
                className="w-full h-full object-cover" 
                src={user?.photoURL || "https://api.dicebear.com/7.x/bottts/svg?seed=Felix"}
              />
            </div>
            <div className="hidden sm:block text-left">
              <p className="font-label-sm text-on-surface leading-none group-hover:text-primary transition-colors">{user?.displayName || 'User'}</p>
              <p className="text-[10px] uppercase font-black text-on-surface-variant leading-none mt-1">View Profile</p>
            </div>
          </Link>
          <div className="ml-md">
            <button 
              onClick={logout}
              className="font-label-sm text-secondary hover:underline leading-none"
            >
              Sign out
            </button>
          </div>
        </div>

        <button className="hidden md:block bg-primary text-on-primary font-label-md px-md py-xs border border-primary hover:translate-y-[-2px] transition-all hard-shadow">
          Upgrade to Pro
        </button>
      </div>
    </header>
  );
};

export default TopAppBar;
