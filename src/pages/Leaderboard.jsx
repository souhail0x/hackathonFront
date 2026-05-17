import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/api';
import tutorIcon from '../assets/tutor_icon.png';

const Leaderboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [leaderboard, setLeaderboard] = useState([]);

  // Helper to get deterministic user ID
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

  useEffect(() => {
    const fetchLeaderboard = async () => {
      setLoading(true);
      const startTime = Date.now();
      try {
        const response = await authApi.getLeaderboard();
        if (response.data) {
          setLeaderboard(response.data);
        }
      } catch (err) {
        console.error("Failed to load leaderboard:", err);
      } finally {
        const elapsed = Date.now() - startTime;
        const remainingDelay = Math.max(0, 1500 - elapsed);
        setTimeout(() => {
          setLoading(false);
        }, remainingDelay);
      }
    };

    fetchLeaderboard();
  }, []);

  const getRankBadge = (index) => {
    if (index === 0) return '🏆';
    if (index === 1) return '🥈';
    if (index === 2) return '🥉';
    return `#${index + 1}`;
  };

  const getLevelLabel = (xpVal) => {
    if (xpVal >= 1000) return 'Légende';
    if (xpVal >= 600) return 'Architecte';
    if (xpVal >= 300) return 'Intermédiaire';
    if (xpVal >= 100) return 'Junior';
    return 'Novice';
  };

  const currentUserId = getNumericUserId();

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center space-y-xl">
        <motion.div
          animate={{
            y: [-12, 12, -12],
            rotate: [-3, 3, -3]
          }}
          transition={{
            repeat: Infinity,
            duration: 2.5,
            ease: "easeInOut"
          }}
          className="relative flex flex-col items-center justify-center"
        >
          {/* Shadow beneath the mascot */}
          <div className="absolute w-24 h-6 bg-on-surface/20 blur-lg rounded-[100%] top-28 animate-pulse"></div>
          
          {/* Neon Glow & Mascot Image */}
          <div className="w-28 h-28 filter drop-shadow-[0_0_20px_var(--secondary)] relative">
            <img 
              src={tutorIcon} 
              alt="Mascotte" 
              className="w-full h-full object-contain mix-blend-multiply scale-110" 
            />
          </div>
        </motion.div>
        
        <p className="font-mono text-sm uppercase tracking-[0.2em] text-on-surface-variant animate-pulse font-black text-center pt-6">
          Calcul du classement mondial en cours...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-xxl pb-20 select-text selection:bg-secondary/30 text-on-surface">
      {/* Header */}
      <motion.header 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-md"
      >
        <div className="inline-block bg-secondary text-on-primary px-4 py-1 border-2 border-on-surface hard-shadow text-xs uppercase font-bold tracking-widest">
          Classement Général des Étudiants
        </div>
        <h1 className="text-display-lg uppercase italic leading-tight font-black">
          Le <span className="text-secondary">Leaderboard</span>
        </h1>
      </motion.header>

      {/* Leaderboard Table */}
      <div className="bg-surface-variant border-4 border-on-surface hard-shadow overflow-hidden">
        {/* Table Header */}
        <div className="grid grid-cols-12 bg-on-surface text-surface p-md font-black uppercase tracking-widest text-[10px] sm:text-xs">
          <div className="col-span-2 sm:col-span-1 text-center">Rang</div>
          <div className="col-span-5 sm:col-span-5 px-md">Étudiant</div>
          <div className="col-span-3 sm:col-span-2 text-center">Niveau</div>
          <div className="col-span-2 text-center">Points XP</div>
          <div className="hidden sm:block col-span-2 text-center">Domaine</div>
        </div>

        {/* Table Body */}
        <div className="divide-y-4 divide-on-surface">
          {leaderboard.length > 0 ? (
            leaderboard.map((student, i) => {
              const isMe = student.id === currentUserId;
              return (
                <motion.div
                  key={student.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => navigate(`/profile/${student.id}`)}
                  className={`grid grid-cols-12 p-md items-center cursor-pointer transition-colors group ${
                    isMe ? 'bg-primary/20 hover:bg-primary/30 font-black' : 'hover:bg-surface-container'
                  }`}
                >
                  {/* Rank Badge */}
                  <div className="col-span-2 sm:col-span-1 text-center font-display-md italic text-secondary text-lg sm:text-xl font-black">
                    {getRankBadge(i)}
                  </div>

                  {/* Student Info */}
                  <div className="col-span-5 sm:col-span-5 px-md flex items-center gap-sm sm:gap-md truncate">
                    <div className={`w-9 h-9 sm:w-10 sm:h-10 border-2 border-on-surface ${
                      isMe ? 'bg-primary' : 'bg-secondary text-on-primary'
                    } flex items-center justify-center font-bold text-sm shrink-0 shadow-sm`}>
                      {student.prenom ? student.prenom.charAt(0) : student.nom.charAt(0)}
                    </div>
                    <span className="font-bold text-on-surface group-hover:text-secondary transition-colors text-xs sm:text-sm truncate">
                      {student.prenom} {student.nom} {isMe && <span className="ml-1 text-[10px] bg-primary text-on-primary px-1.5 py-0.5 rounded border border-on-surface uppercase font-black">Vous</span>}
                    </span>
                  </div>

                  {/* Level Name */}
                  <div className="col-span-3 sm:col-span-2 text-center font-bold text-xs sm:text-sm">
                    {getLevelLabel(student.xp)}
                  </div>

                  {/* XP Value */}
                  <div className="col-span-2 text-center font-mono font-bold text-xs text-secondary-variant">
                    {student.xp.toLocaleString()} XP
                  </div>

                  {/* Chosen Domain */}
                  <div className="hidden sm:block col-span-2 text-center text-xs opacity-80 font-semibold truncate px-sm">
                    {student.domaineNom || 'Non spécifié'}
                  </div>
                </motion.div>
              );
            })
          ) : (
            <div className="p-xl text-center text-on-surface-variant italic font-semibold">
              Aucun étudiant enregistré pour le moment.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;
