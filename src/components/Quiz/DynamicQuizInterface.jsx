import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import TransparentVideo from '../TransparentVideo';
import luffyMascot from '../../assets/video/luffy_mascot.mp4';

// Typewriter animation component
const TypingText = ({ text }) => {
  const [displayedText, setDisplayedText] = useState('');

  useEffect(() => {
    setDisplayedText('');
    let i = 0;
    const interval = setInterval(() => {
      if (i < text.length) {
        setDisplayedText((prev) => prev + text.charAt(i));
        i++;
      } else {
        clearInterval(interval);
      }
    }, 25); // Smooth natural typing speed
    return () => clearInterval(interval);
  }, [text]);

  return <p className="font-body-md text-on-surface leading-relaxed">{displayedText}</p>;
};

const DynamicQuizInterface = ({ questions, isOpen, onClose, onSubmit }) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});

  if (!isOpen || !questions || questions.length === 0) return null;

  const currentQuestion = questions[currentQuestionIndex];

  const handleAnswer = (optionIndex) => {
    setAnswers(prev => ({
      ...prev,
      [currentQuestionIndex]: currentQuestion.options[optionIndex]
    }));
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      // Finished
      const answersArray = questions.map((q, idx) => `${q.numero}. ${answers[idx] || 'Non répondu'}`);
      onSubmit(answersArray.join(' | '));

      // Reset state for next time
      setTimeout(() => {
        setCurrentQuestionIndex(0);
        setAnswers({});
      }, 500);
    }
  };

  // Determine speech text based on interaction state
  const getSpeechText = () => {
    if (currentQuestionIndex === 0 && !answers[0]) {
      return "Salut ! Je suis là pour évaluer tes compétences. Réponds à ces questions pour que je puisse générer ton parcours d'apprentissage 100% adapté !";
    }
    if (answers[currentQuestionIndex]) {
      if (currentQuestionIndex === questions.length - 1) {
        return "Parfait ! Tu as répondu à toutes les questions. Clique sur 'Terminer' pour voir ton niveau et générer ta roadmap !";
      }
      return "Excellent choix ! Ta réponse est enregistrée. Passe vite à la question suivante !";
    }
    if (currentQuestionIndex === questions.length - 1) {
      return "Dernière ligne droite ! Plus qu'une question pour valider ton évaluation.";
    }
    return `Tu t'en sors à merveille ! Question ${currentQuestionIndex + 1} sur ${questions.length}. Prends ton temps.`;
  };

  const speechText = getSpeechText();

  return (
    <div className="fixed inset-0 z-[200] bg-background/95 backdrop-blur-md flex items-center justify-center p-4 md:p-8 overflow-y-auto">
      <div className="w-full max-w-5xl flex flex-col-reverse lg:flex-row items-center gap-xl justify-center">
        
        {/* Left Column: Modern Sharp-Edged Quiz Card (0px Border Radius) */}
        <div className="w-full lg:w-3/5">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-surface-variant p-xl rounded-none border border-outline-variant hard-shadow space-y-xl"
          >
            {/* Header */}
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-md">
                <button 
                  onClick={onClose} 
                  className="material-symbols-outlined text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  close
                </button>
                <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">
                  Quiz d'Évaluation
                </h2>
              </div>
              <div className="text-right">
                <p className="font-label-sm text-on-surface-variant uppercase">Question</p>
                <p className="font-headline-sm text-on-surface">
                  {currentQuestionIndex + 1} <span className="text-on-surface-variant text-sm">/ {questions.length}</span>
                </p>
              </div>
            </div>

            {/* Sharp-Edged Progress Bar */}
            <div className="w-full h-2 bg-surface-container rounded-none overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
                className="h-full bg-primary rounded-none"
                transition={{ type: 'spring', stiffness: 80 }}
              />
            </div>

            {/* Question and Options Area */}
            <div className="space-y-xl">
              <h3 className="font-headline-md text-headline-md leading-tight text-on-surface">
                {currentQuestion.numero}. {currentQuestion.question}
              </h3>

              {/* Options List */}
              <div className="grid grid-cols-1 gap-md">
                {currentQuestion.options.map((option, index) => {
                  const isSelected = answers[currentQuestionIndex] === option;

                  let borderColor = isSelected ? 'border-primary' : 'border-outline-variant';
                  let bgColor = isSelected ? 'bg-primary/10' : 'bg-surface-container';

                  return (
                    <motion.button
                      key={index}
                      whileHover={{ scale: 1.01, x: 5 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => handleAnswer(index)}
                      className={`w-full p-lg rounded-none border-2 text-left flex justify-between items-center transition-all font-semibold ${borderColor} ${bgColor}`}
                    >
                      <span className="font-body-lg text-on-surface">{option}</span>
                      {isSelected ? (
                        <span className="material-symbols-outlined text-primary">check_circle</span>
                      ) : (
                        <div className="w-5 h-5 border-2 border-outline rounded-none" />
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end">
              <motion.button
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleNext}
                disabled={!answers[currentQuestionIndex]}
                className="px-xl py-md bg-secondary text-on-secondary font-label-md uppercase tracking-widest rounded-none hard-shadow disabled:opacity-50 disabled:pointer-events-none transition-all"
              >
                {currentQuestionIndex < questions.length - 1 ? 'Question Suivante' : 'Terminer'}
              </motion.button>
            </div>
          </motion.div>
        </div>

        {/* Right Column: Synchronized Mascot Floating Group (0px Border Radius & Theme-Adaptive) */}
        <motion.div 
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="w-full lg:w-2/5 flex flex-col items-center justify-center gap-10"
        >
          {/* Premium Sharp-Edged Speech Bubble */}
          <div className="relative bg-surface-variant border border-outline-variant p-6 rounded-none shadow-xl w-full max-w-sm">
            {/* Sharp triangle pointing down (inherited colors & outline border) */}
            <div className="absolute bottom-[-16px] left-1/2 -translate-x-1/2 w-0 h-0 border-t-[16px] border-t-surface-variant border-x-[16px] border-x-transparent" />
            <div className="absolute bottom-[-18px] left-1/2 -translate-x-1/2 w-0 h-0 border-t-[18px] border-t-outline-variant border-x-[18px] border-x-transparent -z-10" />
            
            {/* Typewriter feedback text */}
            <TypingText text={speechText} />
          </div>

          {/* Luffy Mascot with Background Glow */}
          <div className="w-64 h-64 relative flex items-center justify-center">
            <TransparentVideo
              src={luffyMascot}
              className="w-full h-full drop-shadow-[0_0_30px_rgba(var(--color-primary-rgb),0.35)]"
            />
            <div className="absolute inset-0 bg-primary/10 blur-[80px] -z-10 rounded-full" />
          </div>
        </motion.div>

      </div>
    </div>
  );
};

export default DynamicQuizInterface;
