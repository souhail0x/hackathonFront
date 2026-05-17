import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import tutorIcon from '../assets/tutor_icon.png';

const Roadmap = ({ topic, level, onSelectCourse, currentStepIdx, prevStepIdx, backendPhases }) => {
  // Use backend phases if provided, otherwise fallback to mock phases
  const phases = backendPhases && backendPhases.length > 0
    ? backendPhases.map((p, pIdx) => ({
        title: p.titre || `Phase ${p.ordrePhase || (pIdx + 1)}`,
        steps: (p.cours || []).map((c, cIdx) => ({
          title: c.titre,
          desc: c.contenuGenere 
            ? "Cours généré avec succès ! Cliquez pour le lire." 
            : "Contenu non généré. Cliquez pour lancer la génération de ce cours par l'IA !",
          dbCourse: c
        }))
      }))
    : [
        {
          title: 'Phase 1: Foundations',
          steps: [
            { title: 'Syntax Basics', desc: 'Variables, loops, and basic logic.' },
            { title: 'Data Types', desc: 'Deep dive into strings, numbers and booleans.' },
            { title: 'Functions', desc: 'Declarations, expressions and scope.' },
            { title: 'Environment', desc: 'Setup your dev tools and IDE.' }
          ]
        },
        {
          title: 'Phase 2: Core Mastery',
          steps: [
            { title: 'Arrays & Objects', desc: 'Mastering data manipulation.' },
            { title: 'The DOM', desc: 'Interacting with web page elements.' },
            { title: 'Events', desc: 'Handling user interactions.' },
            { title: 'Asynchronous JS', desc: 'Promises, Async/Await, and APIs.' }
          ]
        },
        {
          title: 'Phase 3: Advanced Systems',
          steps: [
            { title: 'State Management', desc: 'Handling complex app data.' },
            { title: 'Testing', desc: 'Unit testing and debugging patterns.' },
            { title: 'Architecture', desc: 'Design patterns and clean code.' },
            { title: 'Capstone Project', desc: 'Build and deploy a real-world app.' }
          ]
        }
      ];

  // Calculate cumulative steps to handle dynamic locking
  const phaseStepCounts = phases.map(p => p.steps.length);
  const getPhaseStartIndex = (pIdx) => phaseStepCounts.slice(0, pIdx).reduce((a, b) => a + b, 0);

  // Flatten steps for the current rendering logic but keep phase info
  const allSteps = phases.flatMap((p, pIdx) => {
    const startIndex = getPhaseStartIndex(pIdx);
    return p.steps.map((s, sIdx) => {
      const overallIndex = startIndex + sIdx;
      return {
        ...s,
        phaseId: pIdx,
        phaseTitle: p.title,
        overallIndex: overallIndex,
        status: overallIndex < currentStepIdx ? 'completed' :
          overallIndex === currentStepIdx ? 'current' : 'upcoming',
        isLocked: overallIndex > currentStepIdx
      };
    });
  });

  // Vertical spacing for nodes
  const vSpace = 300;
  const verticalPath = `M 300 0 L 300 ${(allSteps.length - 1) * vSpace}`;

  // Domain-specific tool icons for the background
  const domainIcons = {
    'Frontend Development': ['react', 'vue', 'tailwind', 'sass', 'typescript', 'nextjs', 'vite'],
    'Backend Development': ['nodejs', 'python', 'docker', 'postgresql', 'redis', 'graphql', 'aws'],
    'AI & Data Science': ['python', 'tensorflow', 'pytorch', 'pandas', 'openai', 'nvidia', 'numpy'],
    'Software Engineering': ['git', 'jira', 'jenkins', 'linux', 'kubernetes', 'vscode', 'figma']
  };

  const icons = domainIcons[topic] || domainIcons['Software Engineering'];

  // Generate random positions for logos
  const logoPositions = React.useMemo(() => {
    return Array.from({ length: 15 }).map((_, i) => ({
      icon: icons[i % icons.length],
      top: `${Math.random() * 100}%`,
      left: `${Math.random() * 100}%`,
      scale: 0.5 + Math.random() * 1.5,
      rotate: Math.random() * 360,
      duration: 15 + Math.random() * 20,
    }));
  }, [topic]);

  // Mascot messages
  const mascotMessages = [
    "La Phase 1 est la base ! Solidifions ces fondations.",
    "Excellent travail ! Tu as débloqué la phase de Maîtrise.",
    "Tu es un architecte maintenant ! Bienvenue dans la Phase 3.",
    "Presque à la ligne d'arrivée ! Construisons ce projet final.",
    "L'apprentissage est un voyage, et tu es en train de le gagner !"
  ];

  return (
    <div className="relative w-full max-w-4xl mx-auto py-xxl overflow-visible" style={{ minHeight: allSteps.length * vSpace + 600 }}>
      {/* Dynamic Background Logos */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden -z-20 opacity-[0.07] select-none">
        {logoPositions.map((logo, i) => (
          <motion.div
            key={i}
            initial={{ top: logo.top, left: logo.left, rotate: logo.rotate, scale: logo.scale }}
            animate={{
              y: [0, -40, 0],
              x: [0, 20, 0],
              rotate: logo.rotate + 360
            }}
            transition={{
              duration: logo.duration,
              repeat: Infinity,
              ease: "linear"
            }}
            className="absolute font-display-lg text-6xl uppercase italic font-black text-on-surface-variant whitespace-nowrap"
          >
            {logo.icon}
          </motion.div>
        ))}
      </div>

      {/* Sharp Vertical Connection Line */}
      <svg
        className="absolute top-[320px] left-1/2 -translate-x-1/2 w-[600px] h-full -z-10 overflow-visible"
        viewBox={`0 0 600 ${allSteps.length * vSpace}`}
      >
        <line
          x1="300" y1="0" x2="300" y2={(allSteps.length - 1) * vSpace}
          stroke="var(--outline-variant)"
          strokeWidth="2"
          strokeDasharray="4 6"
          className="opacity-30"
        />
        <motion.path
          d={verticalPath}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="8"
          strokeDasharray="0.1 12"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: false, amount: 0.1 }}
          transition={{ duration: 1.5, ease: "easeInOut" }}
          className="drop-shadow-[0_0_12px_var(--primary)]"
        />
      </svg>

      <div className="flex flex-col items-center">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-32"
        >
          <div className="inline-block bg-primary text-on-primary px-md py-px-2 mb-md hard-shadow">
            <span className="font-label-sm uppercase tracking-widest">{level} PATHWAY</span>
          </div>
          <h2 className="font-display-lg text-display-md text-on-surface uppercase italic">
            {topic} <span className="text-primary">3-Phase Journey</span>
          </h2>
        </motion.div>

        <div className="relative w-full" style={{ height: (allSteps.length - 1) * vSpace }}>
          {/* Floating Animated Mascot with Speech Bubble */}
          <motion.div
            initial={{
              y: (prevStepIdx !== null ? prevStepIdx : currentStepIdx) * vSpace,
              x: (prevStepIdx !== null ? prevStepIdx : currentStepIdx) % 2 === 0 ? -120 : 80
            }}
            animate={{
              y: [currentStepIdx * vSpace - 5, currentStepIdx * vSpace + 5, currentStepIdx * vSpace - 5],
              x: currentStepIdx % 2 === 0 ? -120 : 80
            }}
            transition={{
              y: { repeat: Infinity, duration: 3, ease: "easeInOut" },
              x: { type: "spring", stiffness: 30, damping: 20, duration: 2.5 },
              default: { duration: 2.5, ease: "easeInOut" }
            }}
            className="absolute left-1/2 -translate-x-1/2 z-30 flex flex-col items-center pointer-events-none"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStepIdx}
                initial={{ opacity: 0, scale: 0.8, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.8, y: 10 }}
                transition={{ delay: 2.5, duration: 0.5 }}
                className={`absolute mb-22 w-44 bg-surface border-4 border-primary p-md bottom-[100%] ${currentStepIdx % 2 === 0 ? '-translate-x-full -ml-32' : 'ml-36'
                  }`}
              >
                <p className="font-label-sm text-on-surface italic leading-tight text-center font-bold">
                  {mascotMessages[Math.floor(currentStepIdx / 2) % mascotMessages.length]}
                </p>
                <div className={`absolute bottom-[-14px] w-5 h-5 bg-surface border-b-4 border-r-4 border-primary rotate-45 ${currentStepIdx % 2 === 0 ? 'right-4' : 'left-4'
                  }`}></div>
              </motion.div>
            </AnimatePresence>

            <div className="relative flex items-center justify-center">
              <div className="absolute w-20 h-10 bg-on-surface/20 blur-xl rounded-[100%] top-12"></div>
              <div className="w-20 h-20 filter drop-shadow-[0_0_15px_var(--primary)]">
                <img src={tutorIcon} alt="Guide" className="w-full h-full object-contain mix-blend-multiply scale-110" />
              </div>
            </div>
          </motion.div>

          {allSteps.map((step, index) => {
            const isRight = index % 2 === 0;
            const yPos = index * vSpace;
            const xOffset = isRight ? 220 : -220;

            // Check if this is the first step of its phase
            const phaseStartIndices = phases.map((_, i) => getPhaseStartIndex(i));
            const showPhaseHeader = phaseStartIndices.includes(index);

            return (
              <div key={index} className="absolute left-1/2 -translate-x-1/2 flex justify-center items-center" style={{ top: yPos }}>
                {/* Phase Header Label */}
                {showPhaseHeader && (
                  <div className="absolute -top-24 left-1/2 -translate-x-1/2 whitespace-nowrap">
                    <div className={`px-4 py-1 border-2 border-on-surface font-black uppercase text-[10px] tracking-[0.2em] ${step.isLocked ? 'bg-surface-container text-on-surface-variant opacity-50' : 'bg-on-surface text-surface'
                      }`}>
                      {step.phaseTitle} {step.isLocked && '• LOCKED'}
                    </div>
                  </div>
                )}

                {/* Step Node */}
                <motion.div
                  initial={{ scale: 0, rotate: 45 }}
                  whileInView={{ scale: 1, rotate: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.2 }}
                  className={`w-14 h-14 border-4 flex items-center justify-center z-20 transition-all duration-500 hard-shadow ${step.status === 'completed' ? 'bg-primary border-primary text-on-primary' :
                      step.status === 'current' ? 'bg-surface border-primary text-primary' :
                        'bg-surface border-outline text-on-surface-variant'
                    } ${step.isLocked ? 'grayscale opacity-30' : ''}`}
                >
                  <span className="font-bold text-xl">{index + 1}</span>
                </motion.div>

                {/* Course Card */}
                <motion.div
                  initial={{ opacity: 0, x: isRight ? 50 : -50 }}
                  whileInView={{ opacity: 1, x: xOffset }}
                  viewport={{ once: true, margin: "-100px" }}
                  onClick={() => !step.isLocked && onSelectCourse({ ...step, index })}
                  className={`absolute w-80 bg-surface border-4 border-on-surface p-lg hard-shadow group transition-all ${step.isLocked
                      ? 'grayscale opacity-40 cursor-not-allowed'
                      : 'hover:translate-y-[-4px] hover:shadow-[12px_12px_0px_0px_var(--primary)] cursor-pointer'
                    }`}
                >
                  <div className="space-y-sm">
                    <div className="flex justify-between items-start">
                      <h3 className="font-headline-sm text-on-surface uppercase group-hover:text-primary transition-colors leading-tight">
                        {step.title}
                      </h3>
                      {step.isLocked ? (
                        <span className="material-symbols-outlined text-on-surface-variant opacity-50">lock</span>
                      ) : step.status === 'completed' && (
                        <span className="material-symbols-outlined text-primary">verified</span>
                      )}
                    </div>
                    <p className="font-body-sm text-on-surface-variant line-clamp-3">
                      {step.desc}
                    </p>
                  </div>

                  {/* Brutalist Connector */}
                  <div className={`absolute top-1/2 -translate-y-1/2 h-1 bg-on-surface ${isRight ? '-left-14 w-14' : '-right-14 w-14'}`}>
                    <div className={`absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-primary rotate-45 ${isRight ? 'left-0' : 'right-0'}`}></div>
                  </div>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Roadmap;
