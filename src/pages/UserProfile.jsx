import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const UserProfile = ({ topic }) => {
  const { id } = useParams();
  const navigate = useNavigate();

  // Mock data - in a real app this would come from an API
  const users = [
    { id: 1, name: 'Alex Rivera', level: 14, xp: 12450, rank: 1, topic: topic, roadmap: '80%' },
    { id: 2, name: 'Sarah Chen', level: 12, xp: 10800, rank: 2, topic: topic, roadmap: '65%' },
    { id: 3, name: 'Marcus Bloom', level: 11, xp: 9500, rank: 3, topic: topic, roadmap: '50%' },
    { id: 4, name: 'Elena Vance', level: 9, xp: 7200, rank: 4, topic: topic, roadmap: '40%' },
    { id: 5, name: 'You', level: 8, xp: 6800, rank: 5, topic: topic, roadmap: '35%', isMe: true },
    { id: 6, name: 'David Kim', level: 7, xp: 5400, rank: 6, topic: topic, roadmap: '20%' },
  ];

  const user = users.find(u => u.id === parseInt(id)) || users[0];

  return (
    <div className="max-w-4xl mx-auto space-y-xxl pb-20">
      {/* Back Button */}
      <motion.button
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        onClick={() => navigate('/leaderboard')}
        className="flex items-center gap-2 text-primary hover:underline font-label-md uppercase tracking-widest"
      >
        <span className="material-symbols-outlined">arrow_back</span>
        Back to Leaderboard
      </motion.button>

      {/* Profile Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-surface border-4 border-on-surface p-xxl hard-shadow space-y-xxl"
      >
        <div className="flex flex-col md:flex-row items-center md:items-start gap-xl text-center md:text-left">
          <div className="w-40 h-40 bg-primary border-4 border-on-surface hard-shadow flex items-center justify-center text-6xl font-bold text-on-primary">
            {user.name.charAt(0)}
          </div>
          <div className="flex-1 space-y-md">
            <div className="space-y-xs">
              <h1 className="text-display-lg uppercase italic leading-none">{user.name}</h1>
              <p className="text-primary font-bold uppercase tracking-widest text-lg">{user.topic} Specialist</p>
            </div>
            
            <div className="flex flex-wrap justify-center md:justify-start gap-md pt-md">
              <div className="bg-surface-variant px-xl py-md border-2 border-on-surface hard-shadow">
                <span className="block text-xs uppercase opacity-50 font-bold mb-1">Global Rank</span>
                <span className="text-3xl font-black">#{user.rank}</span>
              </div>
              <div className="bg-surface-variant px-xl py-md border-2 border-on-surface hard-shadow">
                <span className="block text-xs uppercase opacity-50 font-bold mb-1">Current Level</span>
                <span className="text-3xl font-black">{user.level}</span>
              </div>
              <div className="bg-surface-variant px-xl py-md border-2 border-on-surface hard-shadow">
                <span className="block text-xs uppercase opacity-50 font-bold mb-1">Total XP</span>
                <span className="text-3xl font-black">{user.xp}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Roadmap Progress Section */}
        <div className="space-y-xl">
          <div className="flex items-center gap-4">
            <h2 className="text-title-xl uppercase italic whitespace-nowrap">Roadmap Progress</h2>
            <div className="h-1 bg-on-surface flex-1"></div>
          </div>
          
          <div className="space-y-md">
            <div className="flex justify-between font-black uppercase text-lg tracking-tighter">
              <span>{user.topic} Learning Path</span>
              <span className="text-primary">{user.roadmap}</span>
            </div>
            <div className="h-12 bg-surface-container border-4 border-on-surface p-1.5 relative overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: user.roadmap }}
                transition={{ duration: 1.5, ease: "easeOut" }}
                className="h-full bg-primary relative"
              >
                {/* Diagonal stripes on progress bar */}
                <div className="absolute inset-0 opacity-20 bg-[linear-gradient(45deg,rgba(255,255,255,0.2)_25%,transparent_25%,transparent_50%,rgba(255,255,255,0.2)_50%,rgba(255,255,255,0.2)_75%,transparent_75%,transparent)] bg-[length:20px_20px]"></div>
              </motion.div>
              <div className="absolute inset-0 flex justify-between px-6 items-center pointer-events-none text-xs font-black uppercase tracking-widest opacity-40">
                <span>Phase 1</span>
                <span>Phase 2</span>
                <span>Phase 3</span>
              </div>
            </div>
          </div>
        </div>

        {/* Achievements / Badges Section */}
        <div className="space-y-md">
          <h3 className="text-title-xl uppercase italic border-b-4 border-on-surface pb-2 flex items-center gap-3">
            <span className="material-symbols-outlined text-primary">workspace_premium</span>
            Achievements Unlocked
          </h3>
          <div className="flex flex-wrap gap-md pt-md">
            {[
              { id: 1, name: 'First Module Done', icon: 'school' },
              { id: 2, name: '7 Day Streak', icon: 'bolt' },
              { id: 3, name: 'Quiz Master', icon: 'quiz' },
              { id: 4, name: 'Bug Hunter', icon: 'bug_report' }
            ].map(badge => (
              <BadgeItem key={badge.id} badge={badge} />
            ))}
          </div>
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
          className={`material-symbols-outlined text-3xl ${isHovered ? 'text-on-primary' : 'text-on-surface-variant'}`}
        >
          {isHovered ? badge.icon : 'workspace_premium'}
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
