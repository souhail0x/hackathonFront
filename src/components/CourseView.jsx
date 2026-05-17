import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import tutorIcon from '../assets/tutor_icon.png';
import { coursApi } from '../services/api';

const CodeBlock = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-8 border-4 border-on-surface bg-neutral-900 text-neutral-100 rounded-none hard-shadow overflow-hidden font-mono text-sm">
      <div className="flex justify-between items-center bg-on-surface text-surface px-4 py-2 border-b-4 border-on-surface font-sans uppercase font-bold tracking-wider text-xs">
        <div className="flex gap-2">
          <span className="w-3.5 h-3.5 rounded-full bg-[#ff5f56] border-2 border-on-surface"></span>
          <span className="w-3.5 h-3.5 rounded-full bg-[#ffbd2e] border-2 border-on-surface"></span>
          <span className="w-3.5 h-3.5 rounded-full bg-[#27c93f] border-2 border-on-surface"></span>
        </div>
        <div className="flex items-center gap-4">
          <span className="bg-primary/20 text-primary px-2 py-0.5 border border-primary text-[10px] rounded-none font-bold uppercase">{language || 'code'}</span>
          <button
            onClick={handleCopy}
            className="text-surface-variant hover:text-primary transition-colors flex items-center gap-1 text-[11px] font-bold tracking-widest cursor-pointer"
          >
            {copied ? 'COPIED!' : 'COPY'}
          </button>
        </div>
      </div>
      <pre className="p-6 overflow-x-auto whitespace-pre-wrap select-all font-mono leading-relaxed bg-[#0d0d0d] text-[#e5c07b] text-left">
        <code>{code}</code>
      </pre>
    </div>
  );
};

const CourseView = ({ course, onBack, onAskQuestion, onComplete, isQuizLoading }) => {
  const [selectionRange, setSelectionRange] = useState(null);
  const [selectionPos, setSelectionPos] = useState({ x: 0, y: 0 });
  const [courseData, setCourseData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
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

  useEffect(() => {
    const fetchCourseDetail = async () => {
      if (!course.dbCourse || !course.dbCourse.id || course.dbCourse.id === 'undefined') {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      try {
        const response = await coursApi.getDetail(course.dbCourse.id);
        setCourseData(response.data);
      } catch (err) {
        console.error("Failed to load course details:", err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchCourseDetail();
  }, [course]);

  // Fallback mock content
  const fallbackContent = {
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

  const parseInlineMarkdown = (text) => {
    if (!text) return '';
    
    // Split by markdown markers: **, *, `
    const regex = /(\*\*.*?\*\*|\*.*?\*|`.*?`)/g;
    const parts = text.split(regex);
    
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={i} className="font-bold text-primary italic px-0.5">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('*') && part.endsWith('*')) {
        return (
          <em key={i} className="italic text-on-surface font-semibold">
            {part.slice(1, -1)}
          </em>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code key={i} className="font-mono bg-primary/10 text-primary px-1.5 py-0.5 border border-primary/20 text-sm mx-1 font-semibold">
            {part.slice(1, -1)}
          </code>
        );
      }
      return part;
    });
  };

  const parseMarkdownToBlocks = (text) => {
    if (!text) return [];
    
    // 1. Pre-process and normalize standard markdown backticks combined with AI custom code block markers
    let processed = text;
    
    // Collapse duplicate code block headers that are placed next to each other
    processed = processed.replace(/```[A-Za-z0-9]*\s*\[CODE\s*-\s*([A-Za-z0-9#+.-]+)\]/gi, '```$1');
    processed = processed.replace(/\[CODE\s*-\s*([A-Za-z0-9#+.-]+)\]\s*```[A-Za-z0-9]*/gi, '```$1');
    processed = processed.replace(/```[A-Za-z0-9]*\s*\[CODE\]/gi, '```code');
    processed = processed.replace(/\[CODE\]\s*```[A-Za-z0-9]*/gi, '```code');
    
    // Collapse duplicate closing tags that are placed next to each other
    processed = processed.replace(/\[FIN\s*CODE\]\s*```[A-Za-z0-9]*/gi, '```');
    processed = processed.replace(/```[A-Za-z0-9]*\s*\[FIN\s*CODE\]/gi, '```');
    
    // Convert standard tags
    processed = processed
      .replace(/\[CODE\s*-\s*([A-Za-z0-9#+.-]+)\]/gi, '```$1')
      .replace(/\[CODE\]/gi, '```code')
      .replace(/\[FIN\s*CODE\]/gi, '```');
      
    // Force standard code block backticks to be on separate lines if they are inline
    processed = processed
      .replace(/([^\n])(```[A-Za-z0-9#+.-]*)/g, '$1\n$2')
      .replace(/(```[A-Za-z0-9#+.-]*)([^\n]+)/g, '$1\n$2');
      
    const lines = processed.split('\n');
    const blocks = [];
    let currentCodeBlock = null;
    let currentListBlock = null;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();
      
      // Code Block detection
      if (trimmed.startsWith('```')) {
        if (currentCodeBlock) {
          blocks.push(currentCodeBlock);
          currentCodeBlock = null;
        } else {
          const lang = trimmed.substring(3).trim() || 'code';
          currentCodeBlock = {
            type: 'code',
            language: lang,
            lines: []
          };
          if (currentListBlock) {
            blocks.push(currentListBlock);
            currentListBlock = null;
          }
        }
        continue;
      }
      
      if (currentCodeBlock) {
        currentCodeBlock.lines.push(line);
        continue;
      }
      
      // Heading detection
      const isCustomHeading = trimmed.includes('===');
      const standardHeadingMatch = trimmed.match(/^(#{1,6})\s+(.*)$/);
      if (isCustomHeading || standardHeadingMatch) {
        if (currentListBlock) {
          blocks.push(currentListBlock);
          currentListBlock = null;
        }
        
        let level = 2;
        let headingText = '';
        if (standardHeadingMatch) {
          level = standardHeadingMatch[1].length;
          headingText = standardHeadingMatch[2];
        } else {
          level = 2; // Custom header like === Introduction ===
          headingText = trimmed.replace(/[=*]/g, '').trim();
        }
        
        blocks.push({
          type: 'heading',
          level,
          text: headingText
        });
        continue;
      }
      
      // List item detection
      const isListItem = trimmed.startsWith('-') || trimmed.startsWith('*') || trimmed.match(/^\d+\.\s+/);
      if (isListItem) {
        const itemText = trimmed.replace(/^([-*]|\d+\.)\s*/, '').trim();
        if (!currentListBlock) {
          currentListBlock = {
            type: 'list',
            items: []
          };
        }
        currentListBlock.items.push(itemText);
        continue;
      } else {
        if (currentListBlock) {
          blocks.push(currentListBlock);
          currentListBlock = null;
        }
      }
      
      // Skip empty lines
      if (trimmed === '') {
        continue;
      }
      
      blocks.push({
        type: 'paragraph',
        text: trimmed
      });
    }
    
    // Close open blocks
    if (currentCodeBlock) blocks.push(currentCodeBlock);
    if (currentListBlock) blocks.push(currentListBlock);
    
    return blocks;
  };

  const renderContenu = (text) => {
    if (!text) return <p className="text-on-surface-variant italic">Aucun contenu disponible pour ce cours.</p>;
    
    const blocks = parseMarkdownToBlocks(text);
    
    return blocks.map((block, index) => {
      switch (block.type) {
        case 'heading':
          if (block.level === 1) {
            return (
              <h2 key={index} className="font-display-lg text-display-md text-primary uppercase italic mt-16 mb-8 tracking-wider border-b-4 border-on-surface pb-3 text-left relative drop-shadow-[2px_2px_0_var(--color-on-surface)]">
                {parseInlineMarkdown(block.text)}
                <span className="absolute -bottom-1 right-0 w-24 h-1 bg-primary"></span>
              </h2>
            );
          }
          if (block.level === 2) {
            return (
              <h3 key={index} className="font-display-sm text-display-sm text-primary uppercase mt-12 mb-6 border-l-8 border-primary pl-4 py-2 text-left tracking-wide font-black bg-primary/5 rounded-none pr-4">
                {parseInlineMarkdown(block.text)}
              </h3>
            );
          }
          return (
            <h4 key={index} className="font-headline-sm text-on-surface uppercase mt-10 mb-4 text-left border-b-2 border-on-surface pb-1.5 font-bold tracking-wide flex items-center gap-3">
              <span className="w-2.5 h-2.5 bg-primary border border-on-surface flex-shrink-0"></span>
              {parseInlineMarkdown(block.text)}
            </h4>
          );
          
        case 'code':
          return (
            <CodeBlock 
              key={index} 
              language={block.language} 
              code={block.lines.join('\n')} 
            />
          );
          
        case 'list':
          return (
            <ul key={index} className="list-none space-y-4 my-8 pl-4 text-left">
              {block.items.map((item, i) => (
                <li key={i} className="flex items-start gap-4 select-text selection:bg-primary/30 selection:text-primary">
                  <span className="mt-2.5 w-3 h-3 bg-primary border-2 border-on-surface hard-shadow flex-shrink-0"></span>
                  <span className="font-body-lg leading-relaxed">{parseInlineMarkdown(item)}</span>
                </li>
              ))}
            </ul>
          );
          
        case 'paragraph':
        default:
          return (
            <p key={index} className="select-text selection:bg-primary/30 selection:text-primary mb-6 font-body-lg text-on-surface leading-relaxed text-justify">
              {parseInlineMarkdown(block.text)}
            </p>
          );
      }
    });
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

      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-xxl bg-surface border-4 border-on-surface p-12 hard-shadow space-y-6">
          <motion.div
            animate={{ scale: [1, 1.1, 1], rotate: [0, 10, -10, 0] }}
            transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
            className="w-32 h-32 relative flex items-center justify-center"
          >
            <img src={tutorIcon} alt="Guide" className="w-full h-full object-contain filter drop-shadow-[0_0_15px_var(--primary)]" />
          </motion.div>
          <h2 className="font-display-sm text-display-sm text-primary uppercase italic text-center animate-pulse">
            Génération IA en cours
          </h2>
          <p className="font-body-md text-on-surface-variant max-w-md text-center">
            Notre tuteur IA est en train de rédiger un cours sur-mesure et personnalisé basé sur vos compétences détectées...
          </p>
        </div>
      ) : (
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
              {courseData ? courseData.titre : fallbackContent.title}
            </h1>
          </header>

          <div className="space-y-12 font-body-lg text-on-surface leading-relaxed">
            {courseData ? (
              <div>{renderContenu(courseData.contenu)}</div>
            ) : (
              fallbackContent.sections.map((section, idx) => (
                <section key={idx} className="space-y-4">
                  <h2 className="font-display-sm text-primary uppercase flex items-center gap-4">
                    <span className="w-8 h-1 bg-primary"></span>
                    {section.title}
                  </h2>
                  <p className="select-text selection:bg-primary/30 selection:text-primary">
                    {section.text}
                  </p>
                </section>
              ))
            )}
          </div>

          <footer className="pt-12 border-t-2 border-outline-variant flex justify-between items-center">
            <div className="text-on-surface-variant font-label-sm">Estimated reading: 5 mins</div>
            <button
              onClick={onComplete}
              disabled={isQuizLoading}
              className="bg-on-surface text-surface px-8 py-3 hard-shadow font-label-md hover:bg-primary hover:text-on-primary transition-colors uppercase tracking-widest border-2 border-on-surface disabled:opacity-50 disabled:pointer-events-none"
            >
              {isQuizLoading ? 'Génération du quiz...' : 'Terminer le cours'}
            </button>
          </footer>
        </motion.article>
      )}
    </div>
  );
};

export default CourseView;
