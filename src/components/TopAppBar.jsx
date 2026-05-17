import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { motion } from 'framer-motion';
import { authApi } from '../services/api';
import logoImg from '../assets/logo.png';

const TopAppBar = () => {
  const { user, logout } = useAuth();
  const { isDark } = useTheme();
  
  const [userStats, setUserStats] = useState({ xp: 0, level: 'Novice', rank: '-' });

  // Helper pour identifier le User de la même façon que sur le reste de l'app
  const getNumericUserId = () => {
    try {
      const token = localStorage.getItem('auth_token');
      if (token) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const realId = payload.userId || payload.id || (!isNaN(parseInt(payload.sub)) ? parseInt(payload.sub) : null);
        if (realId) return realId;
      }
    } catch (e) {}

    if (user) {
      const uniqueKey = user.uid || user.email;
      if (uniqueKey) {
        let hash = 0;
        for (let i = 0; i < uniqueKey.length; i++) {
          const char = uniqueKey.charCodeAt(i);
          hash = (hash << 5) - hash + char;
          hash = hash & hash;
        }
        return Math.abs(hash) || 1;
      }
    }
    return 1;
  };

  const getLevelLabel = (xpVal) => {
    if (xpVal >= 1000) return 'Légende';
    if (xpVal >= 600) return 'Architecte';
    if (xpVal >= 300) return 'Intermédiaire';
    if (xpVal >= 100) return 'Junior';
    return 'Novice';
  };

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await authApi.getLeaderboard();
        if (res.data) {
          const currentId = getNumericUserId();
          const me = res.data.find(s => s.id === currentId);
          if (me) {
            setUserStats({
              xp: me.xp,
              level: getLevelLabel(me.xp),
              rank: res.data.findIndex(s => s.id === currentId) + 1
            });
          }
        }
      } catch (err) {
        console.error("Erreur chargement stats navbar", err);
      }
    };
    
    fetchStats();
    // Rafraîchir les stats de temps en temps
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, [user]);

  return (
    <header className="fixed top-0 w-full z-50 flex justify-between items-center px-lg h-16 bg-surface border-b-4 border-on-surface transition-colors">
      <div className="flex items-center gap-xl">
        {/* LOGO DIGENTOR */}
        <Link to="/" className="flex items-center gap-3 group">
          {/* Nouveau robot mascotte haute définition sans arrière-plan */}
          <img 
            src={logoImg} 
            alt="Degintor Mascot" 
            className="h-11 w-auto object-contain transform group-hover:scale-110 transition-transform"
            onError={(e) => {
              e.target.onerror = null; 
              e.target.src = '/vite.svg'; 
            }}
          />
          {/* Nom "Degintor" avec un style brutaliste premium compatible avec le site */}
          <span className="font-display-md text-2xl font-black uppercase italic tracking-tighter text-[#38bdf8] group-hover:text-primary transition-colors">
            Degintor
          </span>
        </Link>
        
        {/* TOP NAV LINKS */}
        <nav className="hidden lg:flex items-center gap-lg ml-8">
          <Link className="font-label-md uppercase tracking-widest font-black text-on-surface hover:text-primary transition-colors hover:-translate-y-1 transform" to="/">
            Workspace
          </Link>
          <Link className="font-label-md uppercase tracking-widest font-black text-on-surface hover:text-primary transition-colors hover:-translate-y-1 transform" to="/learning">
            Badges
          </Link>
        </nav>
      </div>

      <div className="flex items-center gap-md">
        {/* BARRE DE RECHERCHE */}
        <div className="hidden md:flex items-center bg-surface-variant px-sm py-1 border-2 border-on-surface hard-shadow focus-within:translate-y-1 focus-within:translate-x-1 focus-within:shadow-none transition-all">
          <span className="material-symbols-outlined text-on-surface font-black">search</span>
          <input 
            className="bg-transparent border-none focus:ring-0 text-label-md ml-2 w-32 xl:w-48 outline-none text-on-surface font-bold placeholder:text-on-surface/50 uppercase text-xs" 
            placeholder="Rechercher..." 
            type="text"
          />
        </div>

        {/* STATS RAPIDES (XP) DYNAMIQUES */}
        <Link to="/my-profile" className="hidden sm:flex items-center bg-secondary text-on-primary border-2 border-on-surface px-3 py-1 font-black hard-shadow hover:bg-primary transition-colors cursor-pointer group">
          <span className="material-symbols-outlined text-sm mr-1 group-hover:animate-bounce">local_fire_department</span>
          <span className="text-sm">{userStats.xp} XP</span>
        </Link>

        {/* NOTIFICATIONS */}
        <motion.button 
          whileHover={{ scale: 1.1, rotate: 10 }}
          whileTap={{ scale: 0.9 }}
          className="w-10 h-10 flex items-center justify-center bg-surface-variant border-2 border-on-surface hard-shadow text-on-surface"
        >
          <span className="material-symbols-outlined">notifications_active</span>
        </motion.button>
        
        {/* PROFIL UTILISATEUR DYNAMIQUE */}
        <div className="flex items-center gap-sm px-sm border-l-4 border-on-surface ml-xs pl-md">
          <Link to="/my-profile" className="flex items-center gap-sm group">
            <div className="w-10 h-10 bg-primary border-2 border-on-surface hard-shadow overflow-hidden group-hover:bg-secondary transition-colors flex items-center justify-center">
              {user?.photoURL ? (
                <img 
                  alt="User profile avatar" 
                  className="w-full h-full object-cover" 
                  src={user.photoURL}
                />
              ) : (
                <span className="font-black text-on-primary text-lg">
                  {user?.displayName ? user.displayName.charAt(0).toUpperCase() : 'U'}
                </span>
              )}
            </div>
            <div className="hidden sm:block text-left">
              <p className="font-bold text-on-surface leading-none uppercase text-xs group-hover:text-primary transition-colors truncate max-w-[100px]">
                {user?.displayName || 'Étudiant'}
              </p>
              <p className="text-[10px] uppercase font-black text-secondary leading-none mt-1">
                {userStats.level}
              </p>
            </div>
          </Link>
          <div className="ml-sm">
            <button 
              onClick={logout}
              className="w-8 h-8 flex items-center justify-center bg-red-500 text-white border-2 border-on-surface hard-shadow hover:bg-red-600 transition-colors"
              title="Se déconnecter"
            >
              <span className="material-symbols-outlined text-sm">logout</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default TopAppBar;
