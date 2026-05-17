import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const EvaluationResultScreen = ({ isOpen, level, score }) => {
  const [dots, setDots] = useState('');

  // Retro loading dots effect
  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? '' : prev + '.'));
    }, 500);
    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  // Curated premium level styling matching site's palette
  const getLevelStyle = (lvl = '') => {
    const l = lvl.toLowerCase()
      .replace(/[éèêë]/g, 'e')
      .replace(/[àâä]/g, 'a')
      .replace(/[îï]/g, 'i')
      .replace(/[ôö]/g, 'o')
      .replace(/[ûüù]/g, 'u');
      
    if (l.includes('debutant') || l.includes('begin')) {
      return {
        bg: 'bg-primary/10 border-2 border-primary',
        text: 'text-primary',
        label: 'DÉBUTANT'
      };
    }
    if (l.includes('intermed')) {
      return {
        bg: 'bg-secondary/10 border-2 border-secondary',
        text: 'text-secondary',
        label: 'INTERMÉDIAIRE'
      };
    }
    return {
      bg: 'bg-purple-500/10 border-2 border-purple-500',
      text: 'text-purple-500 dark:text-purple-400',
      label: 'AVANCÉ / EXPERT'
    };
  };

  const levelStyle = getLevelStyle(level);

  // Generate random shapes for the background floating particles
  const particles = Array.from({ length: 15 }).map((_, i) => {
    const size = Math.random() * 30 + 10;
    const left = Math.random() * 100;
    const delay = Math.random() * 5;
    const duration = Math.random() * 4 + 4;
    const shapes = ['rect', 'circle', 'triangle', 'diamond'];
    const shape = shapes[i % shapes.length];

    return {
      id: i,
      size,
      left: `${left}%`,
      delay,
      duration,
      shape,
      color: i % 3 === 0 ? 'var(--primary)' : i % 3 === 1 ? 'var(--secondary)' : 'var(--outline-variant)'
    };
  });

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[120] flex items-center justify-center bg-background/95 backdrop-blur-md overflow-hidden p-4">
        {/* Floating Theme-Adaptive Particles in Background */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {particles.map((p) => (
            <motion.div
              key={p.id}
              initial={{ y: '110vh', rotate: 0, opacity: 0.05 }}
              animate={{ 
                y: '-10vh', 
                rotate: 360,
                opacity: [0.05, 0.3, 0] 
              }}
              transition={{
                duration: p.duration,
                delay: p.delay,
                repeat: Infinity,
                ease: 'linear'
              }}
              className="absolute"
              style={{
                left: p.left,
                width: p.size,
                height: p.size,
                backgroundColor: p.shape !== 'triangle' ? p.color : 'transparent',
                border: p.shape === 'triangle' ? `solid transparent` : '2px solid var(--outline-variant)',
                borderWidth: p.shape === 'triangle' ? `0 ${p.size/2}px ${p.size}px ${p.size/2}px` : '2px',
                borderBottomColor: p.shape === 'triangle' ? p.color : undefined,
                borderRadius: p.shape === 'circle' ? '50%' : '0px',
                transform: p.shape === 'diamond' ? 'rotate(45deg)' : undefined,
              }}
            />
          ))}
        </div>

        {/* Main Sharp-Edged Modal Panel (0px Border Radius & Theme-Adaptive) */}
        <motion.div
          initial={{ scale: 0.9, y: 30, opacity: 0 }}
          animate={{ 
            scale: 1, 
            y: 0, 
            opacity: 1,
            transition: {
              type: 'spring',
              stiffness: 120,
              damping: 15
            }
          }}
          exit={{ scale: 0.9, y: -30, opacity: 0 }}
          className="relative max-w-lg w-full bg-surface-variant border border-outline-variant p-8 md:p-12 text-center rounded-none hard-shadow z-10"
        >
          {/* Top Decorative Banner */}
          <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-primary text-on-primary px-6 py-1.5 border border-primary/20 font-bold uppercase text-xs tracking-widest rounded-none shadow-md whitespace-nowrap">
            🎉 Évaluation Terminée 🎉
          </div>

          <div className="space-y-8 mt-4">
            <div className="space-y-2">
              <p className="font-mono text-sm uppercase tracking-[0.2em] text-on-surface-variant font-bold">
                Votre niveau estimé
              </p>
              
              {/* Giant level badge with theme styling and 0px radius */}
              <motion.div
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                className={`inline-block ${levelStyle.bg} ${levelStyle.text} px-8 py-4 text-3xl md:text-4xl font-black italic tracking-wider rounded-none select-none uppercase`}
              >
                {levelStyle.label}
              </motion.div>
            </div>

            {/* Score display inside clean modern box */}
            {score && (
              <div className="inline-flex items-center gap-3 bg-surface-container border border-outline-variant px-6 py-2 rounded-none font-mono font-bold tracking-widest text-sm text-on-surface">
                SCORE : <span className="text-primary text-lg font-black">{score}</span>
              </div>
            )}

            {/* AI Tutor Card Info */}
            <div className="bg-primary/5 border border-primary/10 p-6 rounded-none text-left relative overflow-hidden">
              <div className="absolute -right-4 -bottom-4 opacity-5 font-black text-6xl pointer-events-none select-none text-on-surface">
                AI
              </div>
              <h4 className="font-bold uppercase text-sm tracking-wider flex items-center gap-2 mb-2 text-on-surface">
                <span className="material-symbols-outlined text-lg text-primary">psychology</span>
                Tuteur IA en action
              </h4>
              <p className="text-sm font-semibold text-on-surface-variant leading-relaxed">
                Félicitations ! Notre tuteur IA est en train de concevoir votre <strong>roadmap d'apprentissage sur-mesure</strong> et de structurer vos cours selon votre niveau d'évaluation{dots}
              </p>
            </div>

            {/* Retro progress bar loader */}
            <div className="space-y-2">
              <div className="w-full bg-surface-container border border-outline-variant h-3 rounded-none overflow-hidden relative">
                <motion.div 
                  initial={{ left: '-100%' }}
                  animate={{ left: '100%' }}
                  transition={{
                    repeat: Infinity,
                    duration: 2.2,
                    ease: 'easeInOut'
                  }}
                  className="absolute top-0 bottom-0 w-2/3 bg-gradient-to-r from-primary to-secondary rounded-none"
                />
              </div>
              <p className="font-mono text-xs uppercase font-bold text-on-surface-variant tracking-wider">
                Génération du parcours de cours en cours
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default EvaluationResultScreen;
