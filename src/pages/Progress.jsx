import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { roadmapApi, authApi } from '../services/api';
import tutorIcon from '../assets/tutor_icon.png';

const Progress = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [roadmapData, setRoadmapData] = useState(null);
  const [xp, setXp] = useState(0);
  const [completedCourses, setCompletedCourses] = useState(0);
  const [totalCourses, setTotalCourses] = useState(0);
  const [completedPhases, setCompletedPhases] = useState(0);
  const [skills, setSkills] = useState([]);
  const [globalRank, setGlobalRank] = useState('#1');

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
    const fetchProgressData = async () => {
      setLoading(true);
      const startTime = Date.now();
      try {
        const etudiantId = getNumericUserId();
        const response = await roadmapApi.getFull(etudiantId);
        
        if (response.data && response.data.phases) {
          setRoadmapData(response.data);
          
          let calculatedXp = 0;
          let coursesDone = 0;
          let total = 0;
          let phasesDone = 0;
          const calculatedSkills = [];

          response.data.phases.forEach((p, pIdx) => {
            const courses = p.cours || [];
            total += courses.length;
            
            let allCoursesInPhasePassed = courses.length > 0;
            let phaseCompletedCourses = 0;

            courses.forEach(c => {
              const note = c.noteCours || 0;
              
              // 1. Correct questions XP: each correct question (out of 5) gives 10 XP
              if (note > 0) {
                const correctQuestions = Math.round((note / 100.0) * 5);
                calculatedXp += correctQuestions * 10;
              }

              // 2. Course succeeded XP: each course note >= 70% gives +25 XP
              if (note >= 70.0) {
                calculatedXp += 25;
                coursesDone += 1;
                phaseCompletedCourses += 1;
              } else {
                allCoursesInPhasePassed = false;
              }
            });

            // 3. Phase completed XP: each phase completed gives +100 XP
            if (allCoursesInPhasePassed) {
              calculatedXp += 100;
              phasesDone += 1;
            }

            // Calculate skill percentage for this phase
            const pct = courses.length > 0 ? Math.round((phaseCompletedCourses / courses.length) * 100) : 0;
            const colors = ['#0ea5e9', '#f59e0b', '#8b5cf6', '#38bdf8'];
            calculatedSkills.push({
              name: p.titre || `Phase ${pIdx + 1}`,
              level: pct,
              color: colors[pIdx % colors.length]
            });
          });

          // Fetch global rank and true XP dynamically from the leaderboard
          let calculatedRank = '#1';
          try {
            const lbResponse = await authApi.getLeaderboard();
            if (lbResponse.data) {
              const myIndex = lbResponse.data.findIndex(s => s.id === etudiantId);
              if (myIndex !== -1) {
                calculatedRank = `#${myIndex + 1}`;
                // Override manually calculated roadmap XP with the true Database XP (which includes Community XP)
                calculatedXp = lbResponse.data[myIndex].xp || calculatedXp;
              }
            }
          } catch (lbErr) {
            console.error("Failed to fetch global rank for progress page:", lbErr);
          }

          // Wait until at least 1.5 seconds have elapsed to let the user enjoy the mascot animation
          const elapsed = Date.now() - startTime;
          const remainingDelay = Math.max(0, 1500 - elapsed);
          
          setTimeout(() => {
            setXp(calculatedXp);
            setCompletedCourses(coursesDone);
            setTotalCourses(total);
            setCompletedPhases(phasesDone);
            setSkills(calculatedSkills);
            setGlobalRank(calculatedRank);
            setLoading(false);
          }, remainingDelay);
        } else {
          const elapsed = Date.now() - startTime;
          const remainingDelay = Math.max(0, 1500 - elapsed);
          setTimeout(() => {
            setLoading(false);
          }, remainingDelay);
        }
      } catch (err) {
        console.error("Failed to load progression data:", err);
        const elapsed = Date.now() - startTime;
        const remainingDelay = Math.max(0, 1500 - elapsed);
        setTimeout(() => {
          setLoading(false);
        }, remainingDelay);
      }
    };

    if (user) {
      fetchProgressData();
    }
  }, [user]);

  // Determine current rank based on XP
  const getRank = (xpVal) => {
    if (xpVal >= 1000) return 'Légende';
    if (xpVal >= 600) return 'Architecte Senior';
    if (xpVal >= 300) return 'Développeur Intermédiaire';
    if (xpVal >= 100) return 'Développeur Junior';
    return 'Novice';
  };

  // Determine milestone description based on rank
  const getMilestoneDescription = (xpVal) => {
    if (xpVal >= 1000) {
      return "Incroyable ! Vous avez maîtrisé l'ensemble du cursus avec brio. Vous êtes prêt pour les défis de production les plus extrêmes.";
    }
    if (xpVal >= 600) {
      return "Félicitations ! Vous concevez des systèmes de manière modulaire et optimisée. Prochain objectif : Maîtrise Légendaire !";
    }
    if (xpVal >= 300) {
      return "Superbe progression ! Vos bases de programmation sont solides et vos compétences s'élargissent de jour en jour.";
    }
    if (xpVal >= 100) {
      return "Excellent départ ! Vous commencez à maîtriser l'architecture fondamentale. Continuez à valider vos quiz pour grimper de niveau.";
    }
    return "Bienvenue dans l'aventure ! Complétez vos premiers cours et validez les quiz avec au moins 70% pour débloquer vos premiers points XP.";
  };

  const stats = [
    { label: 'Cours Validés', value: `${completedCourses}/${totalCourses}`, color: 'bg-primary' },
    { label: 'Points XP cumulés', value: xp.toLocaleString(), color: 'bg-secondary' },
    { label: 'Phases Complétées', value: `${completedPhases}/${skills.length}`, color: 'bg-tertiary' },
    { label: 'Rang Global', value: globalRank, color: 'bg-on-surface' },
  ];

  // Dynamic Weekly Activity Mock mapped to completed steps to look extremely elegant
  const activityData = [
    completedCourses > 0 ? 40 : 10,
    completedCourses > 1 ? 70 : 15,
    completedCourses > 2 ? 55 : 20,
    completedCourses > 3 ? 90 : 10,
    completedCourses > 4 ? 65 : 25,
    completedCourses > 5 ? 80 : 15,
    completedCourses > 6 ? 95 : 30
  ];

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
          <div className="w-28 h-28 filter drop-shadow-[0_0_20px_var(--primary)] relative">
            <img 
              src={tutorIcon} 
              alt="Mascotte" 
              className="w-full h-full object-contain mix-blend-multiply scale-110" 
            />
          </div>
        </motion.div>
        
        <p className="font-mono text-sm uppercase tracking-[0.2em] text-on-surface-variant animate-pulse font-black text-center pt-6">
          Chargement de votre profil de progression...
        </p>
      </div>
    );
  }

  if (!roadmapData) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center text-center space-y-xl max-w-lg mx-auto">
        <div className="w-24 h-24 bg-primary/10 border-4 border-dashed border-primary flex items-center justify-center">
          <span className="material-symbols-outlined text-5xl text-primary animate-pulse">school</span>
        </div>
        <div className="space-y-md">
          <h2 className="text-display-md uppercase italic font-bold">Aucune progression enregistrée</h2>
          <p className="text-on-surface-variant font-body-md">
            Vous n'avez pas encore de roadmap active dans notre système. Rendez-vous sur votre Dashboard et discutez avec le tuteur IA pour créer votre parcours personnalisé !
          </p>
        </div>
        <a 
          href="/dashboard" 
          className="px-8 py-4 bg-primary text-on-primary border-2 border-on-surface font-black uppercase tracking-widest hard-shadow hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all"
        >
          Créer ma Roadmap
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-xxl pb-20 select-text selection:bg-primary/30 text-on-surface">
      {/* Header */}
      <motion.header 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-md"
      >
        <div className="inline-block bg-primary text-on-primary px-4 py-1 border-2 border-on-surface hard-shadow text-xs uppercase font-bold tracking-widest">
          Tableau de Bord & Performance
        </div>
        <h1 className="text-display-lg uppercase italic leading-tight font-black">
          Votre <span className="text-primary">Progression</span>
        </h1>
      </motion.header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-xl">
        {stats.map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-surface-variant border-4 border-on-surface p-xl hard-shadow flex flex-col items-center text-center space-y-md"
          >
            <span className="font-label-sm uppercase tracking-widest text-[10px] text-on-surface-variant font-bold">{stat.label}</span>
            <span className="text-display-md font-black italic">{stat.value}</span>
            <div className={`w-full h-2.5 ${stat.color} border-2 border-on-surface`}></div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-xl">
        {/* Activity Graph */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-2 bg-surface-variant border-4 border-on-surface p-xl hard-shadow"
        >
          <h2 className="text-title-lg uppercase italic mb-xl flex items-center gap-4 font-black">
            <span className="w-8 h-1.5 bg-primary"></span>
            Activité de la semaine
          </h2>
          <div className="h-64 flex items-end justify-between gap-2 pt-8">
            {activityData.map((val, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-4 group">
                <div 
                  className="w-full bg-primary/20 border-x-4 border-t-4 border-on-surface relative transition-all group-hover:bg-primary" 
                  style={{ height: `${val}%` }}
                >
                  <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-on-surface text-surface text-[10px] px-2 py-1 font-mono font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                    {val}%
                  </div>
                </div>
                <span className="text-[10px] uppercase font-black text-on-surface-variant">Jour {i + 1}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Skills Breakdown */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-surface-variant border-4 border-on-surface p-xl hard-shadow flex flex-col"
        >
          <h2 className="text-title-lg uppercase italic mb-xl flex items-center gap-4 font-black">
            <span className="w-8 h-1.5 bg-secondary"></span>
            Matrice des Compétences
          </h2>
          <div className="space-y-xl flex-1 justify-center flex flex-col">
            {skills.length > 0 ? (
              skills.map((skill, i) => (
                <div key={i} className="space-y-sm">
                  <div className="flex justify-between font-label-sm uppercase tracking-tighter font-bold text-xs">
                    <span className="truncate max-w-[200px]">{skill.name}</span>
                    <span>{skill.level}%</span>
                  </div>
                  <div className="h-6 bg-surface border-2 border-on-surface p-px relative overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${skill.level}%` }}
                      transition={{ duration: 1, delay: 0.8 + i * 0.1 }}
                      className="h-full"
                      style={{ backgroundColor: skill.color }}
                    />
                    {/* Grid Lines for scale */}
                    <div className="absolute inset-0 flex justify-between pointer-events-none px-2 opacity-25">
                      <div className="w-px h-full bg-on-surface"></div>
                      <div className="w-px h-full bg-on-surface"></div>
                      <div className="w-px h-full bg-on-surface"></div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-on-surface-variant italic text-center">Aucune phase disponible.</p>
            )}
          </div>
        </motion.div>
      </div>

      {/* Achievement Spotlight */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.6 }}
        className="bg-on-surface text-surface p-xl sm:p-xxl border-4 border-primary hard-shadow flex flex-col md:flex-row items-center gap-xl"
      >
        <div className="w-24 h-24 bg-primary flex items-center justify-center rotate-3 border-4 border-on-surface hard-shadow shrink-0">
          <span className="material-symbols-outlined text-5xl text-on-primary">military_tech</span>
        </div>
        <div className="space-y-sm text-center md:text-left">
          <h3 className="text-title-xl uppercase italic text-primary font-black">
            Statut Actuel : {getRank(xp)}
          </h3>
          <p className="text-body-lg opacity-90 max-w-2xl font-semibold">
            {getMilestoneDescription(xp)}
          </p>
        </div>
        <div className="md:ml-auto shrink-0 flex flex-col items-center bg-surface border-2 border-primary p-4 hard-shadow">
          <span className="font-mono text-[9px] uppercase font-bold text-on-surface-variant">XP Total</span>
          <span className="font-display-md text-3xl font-black text-primary italic">{xp} XP</span>
        </div>
      </motion.div>
    </div>
  );
};

export default Progress;
