import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import tutorIcon from '../assets/tutor_icon.png';

const CourseView = ({ course, onBack, onAskQuestion, onComplete }) => {
  const [selectionRange, setSelectionRange] = useState(null);
  const [selectionPos, setSelectionPos] = useState({ x: 0, y: 0 });
  const contentRef = useRef(null);

  const handleMouseUp = () => {
    const selection = window.getSelection();
    const text = selection.toString().trim();

    if (text && contentRef.current?.contains(selection.anchorNode)) {
      const range = selection.getRangeAt(0);
      const rect = range.getBoundingClientRect();

      setSelectionRange(text);
      setSelectionPos({
        x: rect.left + rect.width / 2,
        y: rect.top + window.scrollY - 10
      });
    } else {
      setSelectionRange(null);
    }
  };

  useEffect(() => {
    document.addEventListener('mouseup', handleMouseUp);
    return () => document.removeEventListener('mouseup', handleMouseUp);
  }, []);

  // Mock content for demonstration
  const content = {
    title: course.title,
    sections: [
      {
        title: "Introduction",
        text: "Software engineering is a systematic engineering approach to software development. It involves the application of engineering principles to the design, development, maintenance, testing, and evaluation of software."
      },
      {
        title: "Key Concepts",
        text: "The main goal is to create software that is reliable, efficient, and maintainable. This includes understanding the software development life cycle (SDLC), which consists of planning, analysis, design, implementation, and maintenance."
      },
      {
        title: "Modern Practices",
        text: "Today, agile methodologies, continuous integration, and cloud-native development are at the forefront of the industry. Mastering these tools is essential for any modern software engineer."
      }
    ]
  };

  return (
    <div className="w-full max-w-4xl mx-auto py-xl px-md min-h-screen">
      {/* Selection Popup */}
      <AnimatePresence>
        {selectionRange && (
          <motion.button
            initial={{ opacity: 0, y: 10, scale: 0.8 }}
            animate={{ opacity: 1, y: -40, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.8 }}
            style={{
              position: 'absolute',
              left: selectionPos.x,
              top: selectionPos.y,
              transform: 'translateX(-50%)'
            }}
            onClick={() => onAskQuestion(selectionRange)}
            className="z-[200] bg-primary text-on-primary pl-2 pr-5 py-1.5 rounded-full hard-shadow flex items-center gap-2 hover:scale-105 transition-transform border-2 border-on-surface"
          >
            <div className="w-10 h-10 flex items-center justify-center">
              <img
                src={tutorIcon}
                alt="Tutor"
                className="w-full h-full object-contain mix-blend-multiply scale-110"
              />
            </div>
            <span className="font-label-md uppercase tracking-wider">Ask Tutor</span>
          </motion.button>
        )}
      </AnimatePresence>

      <motion.button
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        onClick={onBack}
        className="flex items-center gap-2 text-primary hover:underline mb-xl font-label-md"
      >
        <span className="material-symbols-outlined">arrow_back</span>
        Back to Roadmap
      </motion.button>

      <motion.article
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        ref={contentRef}
        className="bg-surface border-4 border-on-surface p-12 hard-shadow space-y-12"
      >
        <header className="border-b-4 border-on-surface pb-8">
          <div className="bg-primary text-on-primary inline-block px-4 py-1 mb-4 hard-shadow text-xs uppercase font-bold tracking-widest">
            Module {course.index + 1}
          </div>
          <h1 className="font-display-lg text-display-lg uppercase italic leading-tight">
            {content.title}
          </h1>
        </header>

        <div className="space-y-12 font-body-lg text-on-surface leading-relaxed">
          {content.sections.map((section, idx) => (
            <section key={idx} className="space-y-4">
              <h2 className="font-display-sm text-primary uppercase flex items-center gap-4">
                <span className="w-8 h-1 bg-primary"></span>
                {section.title}
              </h2>
              <p className="select-text selection:bg-primary/30 selection:text-primary">
                {section.text}
              </p>
            </section>
          ))}
        </div>

        <footer className="pt-12 border-t-2 border-outline-variant flex justify-between items-center">
          <div className="text-on-surface-variant font-label-sm">Estimated reading: 5 mins</div>
          <button
            onClick={onComplete}
            className="bg-on-surface text-surface px-8 py-3 hard-shadow font-label-md hover:bg-primary hover:text-on-primary transition-colors uppercase tracking-widest border-2 border-on-surface"
          >
            Terminer le cours
          </button>
        </footer>
      </motion.article>
    </div>
  );
};

export default CourseView;
