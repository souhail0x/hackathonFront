import React from 'react';
import { motion } from 'framer-motion';

const QuizCard = ({ title, topic, difficulty, questionCount, onStart }) => {
  const getDifficultyColor = (diff) => {
    switch (diff.toLowerCase()) {
      case 'easy': return 'text-primary';
      case 'medium': return 'text-secondary';
      case 'hard': return 'text-error';
      default: return 'text-on-surface-variant';
    }
  };

  return (
    <motion.div
      whileHover={{ y: -5 }}
      className="bg-surface-variant border border-outline-variant p-lg rounded-2xl hard-shadow group cursor-pointer"
      onClick={onStart}
    >
      <div className="flex justify-between items-start mb-md">
        <span className="px-sm py-1 bg-primary/10 text-primary font-label-sm rounded-lg uppercase tracking-wider">
          {topic}
        </span>
        <span className="material-symbols-outlined text-on-surface-variant group-hover:text-primary transition-colors">
          quiz
        </span>
      </div>
      
      <h3 className="font-headline-sm text-headline-sm mb-md group-hover:text-secondary transition-colors">
        {title}
      </h3>
      
      <div className="flex items-center gap-xl mb-xl">
        <div className="flex items-center gap-xs">
          <span className="material-symbols-outlined text-sm">schedule</span>
          <span className="font-label-sm text-on-surface-variant">5-10 min</span>
        </div>
        <div className="flex items-center gap-xs">
          <span className="material-symbols-outlined text-sm">format_list_bulleted</span>
          <span className="font-label-sm text-on-surface-variant">{questionCount} Qs</span>
        </div>
        <div className={`font-label-sm ${getDifficultyColor(difficulty)}`}>
          {difficulty}
        </div>
      </div>
      
      <button className="w-full py-md bg-surface-container-high border border-outline-variant font-label-md uppercase tracking-widest hover:bg-primary hover:text-on-primary transition-all rounded-xl">
        Take Quiz
      </button>
    </motion.div>
  );
};

export default QuizCard;
