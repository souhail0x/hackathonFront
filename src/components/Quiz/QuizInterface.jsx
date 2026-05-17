import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const QuizInterface = ({ quiz, isOpen, onClose }) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);

  const currentQuestion = quiz.questions[currentQuestionIndex];

  useEffect(() => {
    if (isOpen && !showResult && timeLeft > 0) {
      const timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
      return () => clearInterval(timer);
    } else if (timeLeft === 0) {
      handleNext();
    }
  }, [isOpen, showResult, timeLeft]);

  const handleAnswer = (optionIndex) => {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(optionIndex);
    if (optionIndex === currentQuestion.correctAnswer) {
      setScore(score + 1);
    }
  };

  const handleNext = () => {
    if (currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setSelectedAnswer(null);
      setTimeLeft(30);
    } else {
      setShowResult(true);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] bg-background/95 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-3xl">
        <AnimatePresence mode="wait">
          {!showResult ? (
            <motion.div
              key="question"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-xl"
            >
              {/* Header */}
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-md">
                  <button onClick={onClose} className="material-symbols-outlined text-on-surface-variant hover:text-on-surface">
                    close
                  </button>
                  <h2 className="font-headline-sm text-headline-sm">{quiz.title}</h2>
                </div>
                <div className="flex items-center gap-xl">
                  <div className="text-right">
                    <p className="font-label-sm text-on-surface-variant uppercase">Time Left</p>
                    <p className={`font-headline-sm ${timeLeft < 10 ? 'text-error animate-pulse' : 'text-primary'}`}>
                      {timeLeft}s
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-label-sm text-on-surface-variant uppercase">Question</p>
                    <p className="font-headline-sm">
                      {currentQuestionIndex + 1} <span className="text-on-surface-variant text-sm">/ {quiz.questions.length}</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-2 bg-surface-variant rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${((currentQuestionIndex + 1) / quiz.questions.length) * 100}%` }}
                  className="h-full bg-primary"
                />
              </div>

              {/* Question */}
              <div className="bg-surface-variant p-xl rounded-3xl border border-outline-variant hard-shadow">
                <h3 className="font-headline-md text-headline-md mb-xl leading-tight">
                  {currentQuestion.text}
                </h3>

                <div className="grid grid-cols-1 gap-md">
                  {currentQuestion.options.map((option, index) => {
                    const isSelected = selectedAnswer === index;
                    const isCorrect = index === currentQuestion.correctAnswer;
                    const isWrong = isSelected && !isCorrect;

                    let borderColor = 'border-outline-variant';
                    let bgColor = 'bg-surface-container';
                    if (selectedAnswer !== null) {
                      if (isCorrect) {
                        borderColor = 'border-primary';
                        bgColor = 'bg-primary/10';
                      } else if (isWrong) {
                        borderColor = 'border-error';
                        bgColor = 'bg-error/10';
                      }
                    } else if (isSelected) {
                      borderColor = 'border-secondary';
                    }

                    return (
                      <motion.button
                        key={index}
                        whileHover={selectedAnswer === null ? { scale: 1.01, x: 5 } : {}}
                        whileTap={selectedAnswer === null ? { scale: 0.99 } : {}}
                        onClick={() => handleAnswer(index)}
                        disabled={selectedAnswer !== null}
                        className={`w-full p-lg rounded-2xl border-2 text-left flex justify-between items-center transition-all ${borderColor} ${bgColor}`}
                      >
                        <span className="font-body-lg">{option}</span>
                        {selectedAnswer !== null && isCorrect && (
                          <span className="material-symbols-outlined text-primary">check_circle</span>
                        )}
                        {selectedAnswer !== null && isWrong && (
                          <span className="material-symbols-outlined text-error">cancel</span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Footer */}
              <div className="flex justify-end">
                <button
                  onClick={handleNext}
                  disabled={selectedAnswer === null}
                  className="px-xl py-md bg-secondary text-on-secondary font-label-md uppercase tracking-widest rounded-xl hard-shadow disabled:opacity-50 hover:translate-y-[-2px] transition-all"
                >
                  {currentQuestionIndex < quiz.questions.length - 1 ? 'Next Question' : 'View Results'}
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center bg-surface-variant p-xxl rounded-3xl border border-outline-variant hard-shadow space-y-xl"
            >
              <div className="w-32 h-32 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-lg">
                <span className="material-symbols-outlined text-[64px] text-primary">
                  {score / quiz.questions.length > 0.7 ? 'workspace_premium' : 'emoji_events'}
                </span>
              </div>
              
              <div>
                <h2 className="font-display-md text-display-md mb-md">Quiz Completed!</h2>
                <p className="font-body-lg text-on-surface-variant">Great job! Here's how you performed:</p>
              </div>

              <div className="flex justify-center gap-xxl py-xl border-y border-outline-variant">
                <div className="text-center">
                  <p className="font-label-sm text-on-surface-variant uppercase">Score</p>
                  <p className="font-display-lg text-primary">{Math.round((score / quiz.questions.length) * 100)}%</p>
                </div>
                <div className="text-center">
                  <p className="font-label-sm text-on-surface-variant uppercase">Correct</p>
                  <p className="font-display-lg">{score} <span className="text-on-surface-variant text-xl">/ {quiz.questions.length}</span></p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row justify-center gap-md pt-lg">
                <button
                  onClick={onClose}
                  className="px-xl py-md bg-primary text-on-primary font-label-md uppercase tracking-widest rounded-xl hard-shadow"
                >
                  Return to Dashboard
                </button>
                <button
                  onClick={() => {
                    setCurrentQuestionIndex(0);
                    setSelectedAnswer(null);
                    setScore(0);
                    setShowResult(false);
                    setTimeLeft(30);
                  }}
                  className="px-xl py-md bg-surface-container-high border border-outline-variant text-on-surface font-label-md uppercase tracking-widest rounded-xl"
                >
                  Retry Quiz
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default QuizInterface;
