import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { roadmapApi, badgeApi, ameliorationApi } from '../services/api';
import tutorIcon from '../assets/tutor_icon.png';

/* ──────────────────────────────────────────
   Badge icon mapping (emoji + brutalist colors)
────────────────────────────────────────── */
const BADGE_META = {
  'BYTE PIONEER': {
    icon: '🚀',
    brutalistBg: 'bg-amber-400 text-on-surface',
    desc: 'Premier cours validé',
    rarity: 'RARE',
  },
  'PHASE SHIFTER': {
    icon: '⚡',
    brutalistBg: 'bg-purple-500 text-white',
    desc: 'Phase entière complétée',
    rarity: 'EPIC',
  },
  'QUANTUM CENTURY': {
    icon: '💎',
    brutalistBg: 'bg-cyan-400 text-on-surface',
    desc: '+100 XP débloqués',
    rarity: 'LEGENDARY',
  },
};

const LOCKED_BADGES = [
  { nom: 'BYTE PIONEER',    ...BADGE_META['BYTE PIONEER'] },
  { nom: 'PHASE SHIFTER',   ...BADGE_META['PHASE SHIFTER'] },
  { nom: 'QUANTUM CENTURY', ...BADGE_META['QUANTUM CENTURY'] },
];

/* ──────────────────────────────────────────
   Helpers
────────────────────────────────────────── */
const formatDate = (iso) => {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
};

const getNumericUserId = (user) => {
  try {
    const token = localStorage.getItem('auth_token');
    if (token) {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const id = payload.userId || payload.id || (!isNaN(parseInt(payload.sub)) ? parseInt(payload.sub) : null);
      if (id) return id;
    }
  } catch (_) {}
  if (user) {
    const key = user.uid || user.email;
    if (key) {
      let h = 0;
      for (let i = 0; i < key.length; i++) { h = (h << 5) - h + key.charCodeAt(i); h |= 0; }
      return Math.abs(h) || 1;
    }
  }
  return 1;
};

/* ──────────────────────────────────────────
   Sub-components
────────────────────────────────────────── */
function BadgeCard({ badge, unlocked, idx }) {
  const meta = BADGE_META[badge.nom] || { icon: '🏅', brutalistBg: 'bg-surface-variant', desc: 'Badge Inconnu', rarity: 'COMMUN' };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: idx * 0.1 }}
      className={`relative flex flex-col items-center gap-4 p-xl border-4 border-on-surface transition-all duration-300 ${
        unlocked
          ? 'bg-surface hard-shadow hover:translate-x-1 hover:translate-y-1 hover:shadow-none'
          : 'bg-surface-variant opacity-70 grayscale'
      }`}
    >
      {/* Badge icon */}
      <div className="relative">
        <div className={`w-24 h-24 border-4 border-on-surface flex items-center justify-center text-5xl hard-shadow ${unlocked ? meta.brutalistBg : 'bg-surface-variant'}`}>
          {meta.icon}
        </div>
        {!unlocked && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60">
            <span className="material-symbols-outlined text-3xl text-white">lock</span>
          </div>
        )}
      </div>

      {/* Badge name */}
      <div className="text-center space-y-1">
        <p className={`font-black uppercase tracking-widest text-sm ${unlocked ? 'text-on-surface' : 'text-on-surface-variant'}`}>
          {badge.nom}
        </p>
        <p className={`font-bold text-[10px] uppercase tracking-widest ${unlocked ? 'text-primary' : 'text-on-surface-variant'}`}>
          ✦ {meta.rarity}
        </p>
      </div>

      {/* Description */}
      <p className="font-body-sm text-center text-on-surface-variant italic border-t-2 border-on-surface pt-4 w-full">
        {badge.description || meta.desc}
      </p>

      {/* Unlocked badge */}
      {unlocked && (
        <div className="w-full bg-primary text-on-primary border-2 border-on-surface py-1 text-center font-bold text-xs uppercase tracking-widest hard-shadow">
          Débloqué
        </div>
      )}
    </motion.div>
  );
}

function RemarkCard({ remark, idx }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: idx * 0.1 }}
      className="bg-surface-variant border-4 border-on-surface hard-shadow overflow-hidden transition-all duration-300"
    >
      {/* Header */}
      <div
        className="flex items-start gap-4 p-5 cursor-pointer hover:bg-on-surface/5"
        onClick={() => setExpanded(e => !e)}
      >
        {/* AI Avatar */}
        <div className="w-12 h-12 flex-shrink-0 border-2 border-on-surface bg-primary/20 flex items-center justify-center hard-shadow">
          <img src={tutorIcon} alt="AI" className="w-10 h-10 object-cover" style={{ imageRendering: 'crisp-edges' }} />
        </div>

        {/* Content preview */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-1">
            <span className="text-[10px] font-black bg-on-surface text-surface px-2 py-0.5 uppercase tracking-widest">
              Alerte IA
            </span>
            {remark.dateCreation && (
              <span className="text-xs font-mono text-on-surface-variant">{formatDate(remark.dateCreation)}</span>
            )}
          </div>
          <p className="text-md font-bold uppercase italic truncate">
            {remark.pointFaible || 'Point à améliorer'}
          </p>
        </div>

        {/* Toggle */}
        <motion.span
          animate={{ rotate: expanded ? 180 : 0 }}
          className="material-symbols-outlined text-on-surface text-3xl"
        >
          expand_more
        </motion.span>
      </div>

      {/* Expanded content */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden border-t-4 border-on-surface"
          >
            <div className="p-xl bg-surface">
              <div className="flex items-center gap-3 mb-4">
                <span className="material-symbols-outlined text-secondary text-2xl">tips_and_updates</span>
                <span className="text-sm font-black text-secondary uppercase tracking-widest">Le Conseil du Tuteur</span>
              </div>
              <p className="font-body-md leading-relaxed whitespace-pre-wrap">
                {remark.conseilIA || 'Continue tes efforts, tu progresses bien !'}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/* ──────────────────────────────────────────
   Main Page
────────────────────────────────────────── */
const MyLearnings = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [badges, setBadges] = useState([]);
  const [unlockedBadgeNames, setUnlockedBadgeNames] = useState(new Set());
  const [remarks, setRemarks] = useState([]);
  const [xp, setXp] = useState(0);
  const [completedCourses, setCompletedCourses] = useState(0);
  const [completedPhases, setCompletedPhases] = useState(0);
  const [activeTab, setActiveTab] = useState('badges');

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      const etudiantId = getNumericUserId(user);

      await Promise.allSettled([
        // Roadmap for XP / stats
        roadmapApi.getFull(etudiantId).then(res => {
          if (!res.data?.phases) return;
          const phases = res.data.phases;
          let calcXp = 0, coursesDone = 0, phasesDone = 0;
          phases.forEach(p => {
            const cours = p.cours || [];
            let allPassed = cours.length > 0;
            cours.forEach(c => {
              const note = c.noteCours || 0;
              if (note > 0) {
                const correct = Math.round((note / 100) * 5);
                calcXp += correct * 10;
              }
              if (note >= 70) { calcXp += 25; coursesDone++; }
              else allPassed = false;
            });
            if (allPassed) { calcXp += 100; phasesDone++; }
          });
          setXp(Math.round(calcXp));
          setCompletedCourses(coursesDone);
          setCompletedPhases(phasesDone);
        }).catch(() => {}),

        // Badges
        badgeApi.getBadges(etudiantId).then(res => {
          const unlocked = new Set((res.data || []).map(b => b.nom));
          setUnlockedBadgeNames(unlocked);
          setBadges(LOCKED_BADGES.map(b => ({ ...b, unlocked: unlocked.has(b.nom) })));
        }).catch(() => {
          setBadges(LOCKED_BADGES.map(b => ({ ...b, unlocked: false })));
        }),

        // Remarks
        ameliorationApi.getAmeliorations(etudiantId).then(res => {
          setRemarks(res.data || []);
        }).catch(() => {
          setRemarks([]);
        }),
      ]);

      setLoading(false);
    };

    if (user) fetchAll();
  }, [user]);

  const unlockedCount = badges.filter(b => b.unlocked).length;

  // Loading state matching Progress.jsx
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
        <p className="font-mono text-sm uppercase tracking-[0.2em] text-on-surface-variant animate-pulse font-black text-center pt-6">
          Chargement de tes apprentissages...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-xxl pb-20 select-text selection:bg-primary/30 text-on-surface max-w-6xl mx-auto">

      {/* ── Header ── */}
      <motion.header 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-md"
      >
        <div className="inline-block bg-primary text-on-primary px-4 py-1 border-2 border-on-surface hard-shadow text-xs uppercase font-bold tracking-widest">
          Récompenses & Retours
        </div>
        <h1 className="text-display-lg uppercase italic leading-tight font-black">
          My <span className="text-primary">Learnings</span>
        </h1>
        <p className="font-body-lg text-on-surface-variant max-w-2xl">
          Consulte tes badges d'accomplissement et passe en revue les conseils tactiques générés par ton Tuteur IA.
        </p>
      </motion.header>

      {/* ── Stats Grid ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-xl">
        {[
          { label: 'XP Cumulés', value: xp, color: 'bg-primary' },
          { label: 'Cours Validés', value: completedCourses, color: 'bg-secondary' },
          { label: 'Phases Terminées', value: completedPhases, color: 'bg-tertiary' },
          { label: 'Badges Débloqués', value: `${unlockedCount}/3`, color: 'bg-on-surface' },
        ].map((stat, i) => (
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

      {/* ── Tab switcher ── */}
      <div className="flex gap-4">
        {[
          { id: 'badges', icon: 'military_tech', label: 'Badges' },
          { id: 'remarks', icon: 'tips_and_updates', label: `Remarques IA (${remarks.length})` },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-3 px-8 py-4 border-4 border-on-surface font-black uppercase tracking-widest transition-all ${
              activeTab === tab.id
                ? 'bg-primary text-on-primary hard-shadow -translate-y-1 -translate-x-1'
                : 'bg-surface text-on-surface hover:bg-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-2xl">{tab.icon}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Content Area ── */}
      <AnimatePresence mode="wait">
        {activeTab === 'badges' && (
          <motion.div
            key="badges"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.2 }}
            className="bg-surface-variant border-4 border-on-surface p-xl hard-shadow space-y-xl"
          >
            <h2 className="text-title-lg uppercase italic flex items-center gap-4 font-black">
              <span className="w-8 h-1.5 bg-primary"></span>
              Collection de Badges
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-xl">
              {badges.map((badge, idx) => (
                <BadgeCard key={badge.nom} badge={badge} unlocked={badge.unlocked} idx={idx} />
              ))}
            </div>

            {/* Hint if none unlocked */}
            {unlockedCount === 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="flex items-center gap-6 p-6 bg-surface border-4 border-on-surface hard-shadow"
              >
                <div className="w-16 h-16 bg-amber-400 border-4 border-on-surface flex items-center justify-center hard-shadow">
                  <span className="material-symbols-outlined text-on-surface text-3xl">emoji_events</span>
                </div>
                <div>
                  <p className="font-black uppercase text-lg">Aucun badge encore !</p>
                  <p className="font-body-md text-on-surface-variant italic">
                    Valide ton premier cours avec ≥ 70% pour débloquer BYTE PIONEER 🚀
                  </p>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}

        {activeTab === 'remarks' && (
          <motion.div
            key="remarks"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
            className="bg-surface-variant border-4 border-on-surface p-xl hard-shadow space-y-xl"
          >
            <h2 className="text-title-lg uppercase italic flex items-center gap-4 font-black">
              <span className="w-8 h-1.5 bg-secondary"></span>
              Rapports du Tuteur IA
            </h2>

            {remarks.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center py-20 space-y-6 bg-surface border-4 border-dashed border-on-surface"
              >
                <div className="w-24 h-24 bg-primary/20 flex items-center justify-center border-4 border-on-surface rotate-12">
                  <img src={tutorIcon} alt="Mastoc" className="w-16 h-16 object-contain" />
                </div>
                <div className="text-center">
                  <p className="text-xl font-black uppercase">Aucune remarque pour l'instant !</p>
                  <p className="text-on-surface-variant italic">
                    Les conseils personnalisés apparaîtront ici après chaque quiz échoué.
                  </p>
                </div>
              </motion.div>
            ) : (
              <div className="space-y-6">
                {remarks.map((r, idx) => (
                  <RemarkCard key={r.id || idx} remark={r} idx={idx} />
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default MyLearnings;
