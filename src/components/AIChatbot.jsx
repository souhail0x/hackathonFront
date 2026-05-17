import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { aiApi } from '../services/api';
import tutorIcon from '../assets/tutor_icon.png';

const AIChatbot = ({ isOpen, onComplete }) => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentQuiz, setCurrentQuiz] = useState(null);
  const [roadmapData, setRoadmapData] = useState(null);
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      handleSendMessage("Hello"); // Start the conversation
    }
  }, [isOpen]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (text) => {
    const messageText = text || input;
    if (!messageText.trim()) return;

    if (!text) {
      setMessages(prev => [...prev, { role: 'user', content: messageText }]);
      setInput('');
    }

    setIsLoading(true);
    try {
      const response = await aiApi.chat(messageText);
      const data = response.data;

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.message,
        type: data.type,
        questions: data.questions,
        score: data.score,
        niveau: data.niveau,
        roadmap: data.roadmap
      }]);

      if (data.type === 'QUIZ') {
        setCurrentQuiz(data.questions);
      } else if (data.type === 'SCORE' || data.type === 'ROADMAP') {
        setRoadmapData(data);
      }
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "Désolé, j'ai rencontré une erreur technique. Peux-tu réessayer ?"
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuizAnswer = (answers) => {
    const answerString = answers.join(', ');
    handleSendMessage(answerString);
    setCurrentQuiz(null);
  };

  const handleFinish = () => {
    if (roadmapData) {
      onComplete({
        topic: messages.find(m => m.type === 'QUIZ' || m.content.toLowerCase().includes('quiz'))?.content || 'General',
        level: roadmapData.niveau?.toLowerCase() || 'beginner',
        roadmap: roadmapData.roadmap
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-on-surface/40 backdrop-blur-xl p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 40 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="w-full max-w-2xl bg-surface border-4 border-on-surface h-[80vh] flex flex-col shadow-[16px_16px_0px_0px_rgba(0,0,0,1)] relative overflow-hidden"
      >
        {/* Header */}
        <div className="p-lg border-b-4 border-on-surface bg-primary flex items-center gap-md">
          <div className="w-12 h-12 bg-surface border-2 border-on-surface p-1">
            <img src={tutorIcon} alt="AI Tutor" className="w-full h-full object-contain" />
          </div>
          <div>
            <h2 className="font-display-md text-headline-sm text-on-primary uppercase italic">AI Tutor Orchestrator</h2>
            <p className="text-[10px] text-on-primary/80 uppercase font-bold tracking-widest">Personalized Roadmap Generation</p>
          </div>
        </div>

        {/* Chat Body */}
        <div className="flex-1 overflow-y-auto p-lg space-y-xl bg-[radial-gradient(var(--outline-variant)_1px,transparent_1px)] [background-size:20px_20px]">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] p-lg border-4 border-on-surface relative ${msg.role === 'user'
                  ? 'bg-secondary text-on-secondary hard-shadow-sm'
                  : 'bg-surface text-on-surface hard-shadow'
                }`}>
                <p className="font-body-md whitespace-pre-wrap">{msg.content}</p>

                {/* Render Quiz UI */}
                {msg.type === 'QUIZ' && msg.questions && (
                  <div className="mt-lg space-y-lg border-t-2 border-on-surface pt-lg">
                    {msg.questions.map((q, qi) => (
                      <div key={qi} className="space-y-sm">
                        <p className="font-bold text-sm">{q.numero}. {q.question}</p>
                        <div className="grid grid-cols-1 gap-2">
                          {q.options.map((opt, oi) => (
                            <button
                              key={oi}
                              onClick={() => {
                                // Simple logic: collect answers and send when all done or one by one
                                // For simplicity, we'll ask user to type their answers like "A, B, C, D, A"
                              }}
                              className="text-left p-sm border-2 border-on-surface hover:bg-primary/20 transition-colors text-xs font-medium"
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                    <p className="text-[10px] uppercase font-black opacity-60">Réponds dans le chat par exemple : "A, B, C, D, A"</p>
                  </div>
                )}

                {/* Render Roadmap Preview */}
                {(msg.type === 'SCORE' || msg.type === 'ROADMAP') && msg.roadmap && (
                  <div className="mt-lg space-y-md border-t-2 border-on-surface pt-lg">
                    <div className="flex items-center gap-sm bg-primary/10 p-sm border-2 border-primary">
                      <span className="material-symbols-outlined text-primary">analytics</span>
                      <span className="font-black uppercase text-xs">Niveau Détecté : {msg.niveau}</span>
                    </div>
                    <div className="space-y-2">
                      {msg.roadmap.slice(0, 3).map((phase, pi) => (
                        <div key={pi} className="flex items-center gap-2 text-xs">
                          <span className="w-4 h-4 bg-on-surface text-surface flex items-center justify-center font-bold">{pi + 1}</span>
                          <span className="font-bold">{phase.titre}</span>
                        </div>
                      ))}
                      {msg.roadmap.length > 3 && <p className="text-[10px] italic">...et {msg.roadmap.length - 3} autres phases</p>}
                    </div>
                    <button
                      onClick={handleFinish}
                      className="w-full bg-on-surface text-surface font-black uppercase py-md hover:bg-primary hover:text-on-primary transition-colors mt-md"
                    >
                      Démarrer mon apprentissage
                    </button>
                  </div>
                )}

                {/* Speech Arrow */}
                <div className={`absolute bottom-[-14px] w-5 h-5 border-b-4 border-r-4 border-on-surface rotate-45 ${msg.role === 'user' ? 'bg-secondary right-4' : 'bg-surface left-4'
                  }`}></div>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-surface border-4 border-on-surface p-md hard-shadow flex gap-2">
                <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ repeat: Infinity, duration: 0.6 }} className="w-2 h-2 bg-primary" />
                <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-2 h-2 bg-primary" />
                <motion.div animate={{ scale: [1, 1.5, 1] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }} className="w-2 h-2 bg-primary" />
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input Area */}
        {!roadmapData && (
          <form
            onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
            className="p-lg border-t-4 border-on-surface bg-surface flex gap-md"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tape ton message ici..."
              className="flex-1 bg-surface-container-lowest border-4 border-on-surface px-lg py-md font-body-md focus:outline-none focus:ring-0"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="bg-primary text-on-primary p-lg border-4 border-on-surface hard-shadow-sm hover:translate-y-[-2px] transition-all disabled:opacity-50"
            >
              <span className="material-symbols-outlined">send</span>
            </button>
          </form>
        )}
      </motion.div>
    </div>
  );
};

export default AIChatbot;
