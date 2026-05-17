import React from 'react';
import { motion } from 'framer-motion';

const Progress = () => {
  const stats = [
    { label: 'Courses Completed', value: '12/30', color: 'bg-primary' },
    { label: 'Current XP', value: '2,450', color: 'bg-secondary' },
    { label: 'Learning Streak', value: '7 Days', color: 'bg-tertiary' },
    { label: 'Global Rank', value: '#42', color: 'bg-on-surface' },
  ];

  const skills = [
    { name: 'React', level: 85, color: '#0ea5e9' },
    { name: 'JavaScript', level: 92, color: '#f59e0b' },
    { name: 'CSS/Tailwind', level: 78, color: '#38bdf8' },
    { name: 'AI Foundations', level: 45, color: '#8b5cf6' },
  ];

  const activityData = [40, 70, 45, 90, 65, 80, 50]; // Mock activity data for the week

  return (
    <div className="space-y-xxl pb-20">
      {/* Header */}
      <motion.header 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-md"
      >
        <div className="inline-block bg-primary text-on-primary px-4 py-1 hard-shadow text-xs uppercase font-bold tracking-widest">
          Stats & Performance
        </div>
        <h1 className="text-display-lg uppercase italic leading-tight">
          Your <span className="text-primary">Progression</span>
        </h1>
      </motion.header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-xl">
        {stats.map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-surface border-4 border-on-surface p-xl hard-shadow flex flex-col items-center text-center space-y-md"
          >
            <span className="font-label-sm uppercase tracking-widest text-on-surface-variant">{stat.label}</span>
            <span className="text-display-md font-bold">{stat.value}</span>
            <div className={`w-full h-2 ${stat.color} border-2 border-on-surface`}></div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-xl">
        {/* Activity Graph */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-2 bg-surface border-4 border-on-surface p-xl hard-shadow"
        >
          <h2 className="text-title-lg uppercase italic mb-xl flex items-center gap-4">
            <span className="w-8 h-1 bg-primary"></span>
            Weekly Activity
          </h2>
          <div className="h-64 flex items-end justify-between gap-2 pt-8">
            {activityData.map((val, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-4 group">
                <div 
                  className="w-full bg-primary/20 border-x-4 border-t-4 border-on-surface relative transition-all group-hover:bg-primary" 
                  style={{ height: `${val}%` }}
                >
                  <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-on-surface text-surface text-[10px] px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {val}%
                  </div>
                </div>
                <span className="text-[10px] uppercase font-bold text-on-surface-variant">Day {i + 1}</span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Skills Breakdown */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-surface border-4 border-on-surface p-xl hard-shadow flex flex-col"
        >
          <h2 className="text-title-lg uppercase italic mb-xl flex items-center gap-4">
            <span className="w-8 h-1 bg-secondary"></span>
            Skills Matrix
          </h2>
          <div className="space-y-xl flex-1 justify-center flex flex-col">
            {skills.map((skill, i) => (
              <div key={i} className="space-y-sm">
                <div className="flex justify-between font-label-sm uppercase tracking-tighter">
                  <span>{skill.name}</span>
                  <span>{skill.level}%</span>
                </div>
                <div className="h-6 bg-surface-container border-2 border-on-surface p-px relative">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${skill.level}%` }}
                    transition={{ duration: 1, delay: 0.8 + i * 0.1 }}
                    className="h-full"
                    style={{ backgroundColor: skill.color }}
                  />
                  {/* Grid Lines for scale */}
                  <div className="absolute inset-0 flex justify-between pointer-events-none px-2 opacity-20">
                    <div className="w-px h-full bg-on-surface"></div>
                    <div className="w-px h-full bg-on-surface"></div>
                    <div className="w-px h-full bg-on-surface"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Achievement Spotlight */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.6 }}
        className="bg-on-surface text-surface p-xxl border-4 border-primary hard-shadow flex flex-col md:flex-row items-center gap-xl"
      >
        <div className="w-24 h-24 bg-primary flex items-center justify-center rotate-3 hard-shadow shrink-0">
          <span className="material-symbols-outlined text-5xl text-on-primary">military_tech</span>
        </div>
        <div className="space-y-sm">
          <h3 className="text-title-xl uppercase italic text-primary">Master Architect Unlocked</h3>
          <p className="text-body-lg opacity-80 max-w-2xl">
            Congratulations! You've completed the Framework Mastery module and demonstrated exceptional architectural thinking. Your path to Senior Engineering is 60% complete.
          </p>
        </div>
        <button className="md:ml-auto px-8 py-3 bg-surface text-on-surface font-bold uppercase tracking-widest hard-shadow hover:translate-x-1 hover:translate-y-1 hover:shadow-none transition-all">
          Claim NFT Badge
        </button>
      </motion.div>
    </div>
  );
};

export default Progress;
