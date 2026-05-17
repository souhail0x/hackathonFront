import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { authApi, roadmapApi, badgeApi } from '../services/api';
import tutorIcon from '../assets/tutor_icon.png';

const UserProfile = () => {
  const { id } = useParams();
  const userId = parseInt(id);
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [userData, setUserData] = useState(null);
  const [roadmapProgress, setRoadmapProgress] = useState(0);
  const [badges, setBadges] = useState([]);

  const getLevelLabel = (xpVal) => {
    if (xpVal >= 1000) return 'Légende';
    if (xpVal >= 600) return 'Architecte';
    if (xpVal >= 300) return 'Intermédiaire';
    if (xpVal >= 100) return 'Junior';
    return 'Novice';
  };

  const getBadgeIcon = (nom) => {
    if (nom.includes('PIONEER')) return 'rocket_launch';
    if (nom.includes('SHIFTER')) return 'bolt';
    if (nom.includes('QUANTUM')) return 'diamond';
    return 'workspace_premium';
  };

  useEffect(() => {
    const fetchProfileData = async () => {
      setLoading(true);
      try {
        // 1. Get from leaderboard to get rank, xp, name, domaine
        const lbRes = await authApi.getLeaderboard();
        if (lbRes.data) {
          const studentIndex = lbRes.data.findIndex(s => s.id === userId);
          if (studentIndex !== -1) {
            const student = lbRes.data[studentIndex];
            setUserData({
              ...student,
              rank: studentIndex + 1,
              levelName: getLevelLabel(student.xp)
            });
          }
        }

        // 2. Get Roadmap progress
        try {
          const rmRes = await roadmapApi.getFull(userId);
          if (rmRes.data && rmRes.data.phases) {
            let total = 0;
            let completed = 0;
            rmRes.data.phases.forEach(p => {
              const cours = p.cours || [];
              total += cours.length;
              cours.forEach(c => {
                if (c.noteCours && c.noteCours >= 70) completed++;
              });
            });
            const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
            setRoadmapProgress(pct);
          }
        } catch(e) { console.error("Error fetching roadmap for user", e); }

        // 3. Get Badges
        try {
          const badgeRes = await badgeApi.getBadges(userId);
          if (badgeRes.data) {
            setBadges(badgeRes.data);
          }
        } catch(e) { console.error("Error fetching badges for user", e); }

      } catch (err) {
        console.error("Error fetching user profile", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfileData();
  }, [userId]);

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center space-y-xl">
        <motion.div
          animate={{ y: [-12, 12, -12], rotate: [-3, 3, -3] }}
          transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
          className="relative flex flex-col items-center justify-center"
        >
          <div className="absolute w-24 h-6 bg-on-surface/20 blur-lg rounded-[100%] top-28 animate-pulse"></div>
          <div className="w-28 h-28 filter drop-shadow-[0_0_20px_var(--primary)] relative">
            <img src={tutorIcon} alt="Mascotte" className="w-full h-full object-contain mix-blend-multiply scale-110" />
          </div>
        </motion.div>
        <p className="font-mono text-sm uppercase tracking-widest animate-pulse mt-6 font-black">
          Recherche du Profil...
        </p>
      </div>
    );
  }

  if (!userData) {
    return (
      <div className="max-w-4xl mx-auto space-y-xl pb-20">
        <button onClick={() => navigate('/leaderboard')} className="flex items-center gap-2 text-primary hover:underline font-label-md uppercase font-black">
          <span className="material-symbols-outlined">arrow_back</span> Retour au Leaderboard
        </button>
        <div className="p-xl text-center bg-surface-variant border-4 border-on-surface hard-shadow">
          <p className="text-xl font-black uppercase">Étudiant introuvable</p>
        </div>
      </div>
    );
  }

  const initial = userData.prenom ? userData.prenom.charAt(0).toUpperCase() : userData.nom.charAt(0).toUpperCase();
  const fullName = `${userData.prenom} ${userData.nom}`;
  const domaineName = userData.domaineNom || 'Développeur';

  return (
    <div className="max-w-4xl mx-auto space-y-xxl pb-20 selection:bg-primary/30">
      {/* Back Button */}
      <motion.button
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        onClick={() => navigate('/leaderboard')}
        className="flex items-center gap-2 text-primary hover:underline font-label-md uppercase tracking-widest font-black"
      >
        <span className="material-symbols-outlined">arrow_back</span>
        Retour au Leaderboard
      </motion.button>

      {/* Profile Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-surface border-4 border-on-surface p-xxl hard-shadow space-y-xxl"
      >
        <div className="flex flex-col md:flex-row items-center md:items-start gap-xl text-center md:text-left">
          <div className="w-40 h-40 bg-primary border-4 border-on-surface hard-shadow flex items-center justify-center text-6xl font-bold text-on-primary">
            {initial}
          </div>
          <div className="flex-1 space-y-md">
            <div className="space-y-xs">
              <h1 className="text-display-lg uppercase italic leading-none font-black">{fullName}</h1>
              <p className="text-primary font-bold uppercase tracking-widest text-lg">Spécialiste {domaineName}</p>
            </div>
            
            <div className="flex flex-wrap justify-center md:justify-start gap-md pt-md">
              <div className="bg-surface-variant px-xl py-md border-2 border-on-surface hard-shadow">
                <span className="block text-xs uppercase opacity-50 font-bold mb-1">Rang Global</span>
                <span className="text-3xl font-black">#{userData.rank}</span>
              </div>
              <div className="bg-surface-variant px-xl py-md border-2 border-on-surface hard-shadow">
                <span className="block text-xs uppercase opacity-50 font-bold mb-1">Niveau</span>
                <span className="text-3xl font-black truncate max-w-[150px] inline-block">{userData.levelName}</span>
              </div>
              <div className="bg-surface-variant px-xl py-md border-2 border-on-surface hard-shadow">
                <span className="block text-xs uppercase opacity-50 font-bold mb-1">Total XP</span>
                <span className="text-3xl font-black text-secondary">{userData.xp}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Roadmap Progress Section */}
        <div className="space-y-xl">
          <div className="flex items-center gap-4">
            <h2 className="text-title-xl uppercase italic whitespace-nowrap font-black">Progression Roadmap</h2>
            <div className="h-1 bg-on-surface flex-1"></div>
          </div>
          
          <div className="space-y-md">
            <div className="flex justify-between font-black uppercase text-lg tracking-tighter">
              <span>Parcours {domaineName}</span>
              <span className="text-primary">{roadmapProgress}%</span>
            </div>
            <div className="h-12 bg-surface-container border-4 border-on-surface p-1.5 relative overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${roadmapProgress}%` }}
                transition={{ duration: 1.5, ease: "easeOut" }}
                className="h-full bg-primary relative"
              >
                {/* Diagonal stripes on progress bar */}
                <div className="absolute inset-0 opacity-20 bg-[linear-gradient(45deg,rgba(255,255,255,0.2)_25%,transparent_25%,transparent_50%,rgba(255,255,255,0.2)_50%,rgba(255,255,255,0.2)_75%,transparent_75%,transparent)] bg-[length:20px_20px]"></div>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Achievements / Badges Section */}
        <div className="space-y-md">
          <h3 className="text-title-xl uppercase italic border-b-4 border-on-surface pb-2 flex items-center gap-3 font-black">
            <span className="material-symbols-outlined text-primary">emoji_events</span>
            Badges Débloqués
          </h3>
          {badges.length > 0 ? (
            <div className="flex flex-wrap gap-md pt-md">
              {badges.map(badge => (
                <BadgeItem key={badge.id} badge={{ name: badge.nom, icon: getBadgeIcon(badge.nom) }} />
              ))}
            </div>
          ) : (
            <div className="bg-surface-variant p-md border-2 border-on-surface italic font-bold text-on-surface-variant uppercase text-sm mt-4">
              Aucun badge débloqué pour le moment.
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

// Internal component for the dynamic badge behavior
const BadgeItem = ({ badge }) => {
  const [isHovered, setIsHovered] = React.useState(false);

  return (
    <motion.div 
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      whileHover={{ width: 'auto' }}
      initial={{ width: 64 }}
      className="h-16 bg-surface-variant border-2 border-on-surface hard-shadow flex items-center overflow-hidden cursor-help transition-colors hover:bg-primary"
    >
      <div className="min-w-[64px] h-full flex items-center justify-center shrink-0">
        <motion.span 
          key={isHovered ? 'active' : 'default'}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.2 }}
          className={`material-symbols-outlined text-3xl ${isHovered ? 'text-on-primary' : 'text-primary'}`}
        >
          {isHovered ? badge.icon : badge.icon}
        </motion.span>
      </div>
      <AnimatePresence>
        {isHovered && (
          <motion.span 
            initial={{ opacity: 0, x: -5 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -5 }}
            transition={{ duration: 0.2 }}
            className="pr-6 font-display-sm uppercase tracking-widest whitespace-nowrap text-on-primary"
          >
            {badge.name}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default UserProfile;
