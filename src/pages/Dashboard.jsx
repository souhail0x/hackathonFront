import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api, { aiApi, authApi, domainApi } from '../services/api';
import robotVideo from '../assets/video/robot_final.mp4';
import lightMascotVideo from '../assets/video/light_mascot.mp4';
import TransparentVideo from '../components/TransparentVideo';
import DynamicQuizInterface from '../components/Quiz/DynamicQuizInterface';
import EvaluationResultScreen from '../components/Quiz/EvaluationResultScreen';

import Roadmap from '../components/Roadmap';
import CourseView from '../components/CourseView';

const Dashboard = () => {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const [prompt, setPrompt] = useState('');
  const [isDynamicQuizOpen, setIsDynamicQuizOpen] = useState(false);
  const [dynamicQuizQuestions, setDynamicQuizQuestions] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [roadmapData, setRoadmapData] = useState(() => {
    const saved = localStorage.getItem(`user_path_${user?.uid}`);
    return saved ? JSON.parse(saved) : null;
  });
  const [currentStepIdx, setCurrentStepIdx] = useState(1); // Track learning progress
  const [prevStepIdx, setPrevStepIdx] = useState(null);
  const [isResultOpen, setIsResultOpen] = useState(false);
  const [resultData, setResultData] = useState({ level: '', score: '' });

  // Chat integration state
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef(null);
  const hasInitializedChat = useRef(false);

  const getNumericUserId = () => {
    // 1. Prioritize reading the real database userId from the JWT auth token first
    try {
      const token = localStorage.getItem('auth_token');
      if (token) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const realId = payload.userId || payload.id || (!isNaN(parseInt(payload.sub)) ? parseInt(payload.sub) : null);
        if (realId) return realId;
      }
    } catch (e) { }

    // 2. Fallback: deterministically hash the Firebase UID/email to preserve persistent history
    if (user) {
      const uniqueKey = user.uid || user.email;
      if (uniqueKey) {
        let hash = 0;
        for (let i = 0; i < uniqueKey.length; i++) {
          const char = uniqueKey.charCodeAt(i);
          hash = (hash << 5) - hash + char;
          hash = hash & hash; // Convert to 32bit integer
        }
        return Math.abs(hash) || 1;
      }
    }

    return 1; // Fallback for hackathon
  };

  const sendMessageToAI = async (userText, visible = true) => {
    if (visible) {
      setMessages(prev => [...prev, { role: 'user', content: userText }]);
    }
    setIsLoading(true);

    try {
      const numericUserId = getNumericUserId();
      const response = await aiApi.chat(numericUserId, userText);
      let data = response.data;

      if (typeof data === 'string' || (data && typeof data.message === 'string')) {
        let textToParse = typeof data === 'string' ? data : data.message;
        try {
          let clean = textToParse.trim();
          if (clean.includes("```json")) clean = clean.split("```json")[1].split("```")[0];
          else if (clean.includes("```")) clean = clean.split("```")[1].split("```")[0];

          const firstBrace = clean.indexOf('{');
          let lastBrace = clean.lastIndexOf('}');
          if (firstBrace !== -1) {
            if (lastBrace === -1 || lastBrace < firstBrace) {
              clean = clean.substring(firstBrace);
            } else {
              clean = clean.substring(firstBrace, lastBrace + 1);
            }

            let parsed = null;
            let attempts = [clean, clean + '}', clean + ']}', clean + ']}}', clean + '"]}', clean + '"]}}'];
            for (let attempt of attempts) {
              try {
                parsed = JSON.parse(attempt);
                break;
              } catch (e) { }
            }

            if (parsed) {
              data = typeof data === 'string' ? parsed : { ...data, ...parsed };
            }
          }
        } catch (e) {
          console.warn("Could not parse AI response JSON:", e);
        }
      }

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.message,
        type: data.type,
        questions: data.questions,
        score: data.score,
        niveau: data.niveau,
        roadmap: data.roadmap
      }]);

      if (data.type === 'QUIZ' && data.questions) {
        setTimeout(() => {
          setDynamicQuizQuestions(data.questions);
          setIsDynamicQuizOpen(true);
        }, 1000);
      }

      if (data.type === 'SCORE' || data.type === 'ROADMAP') {
        // Show transitional level-display loading screen
        setResultData({
          level: data.niveau || 'Débutant',
          score: data.score || ''
        });
        setIsResultOpen(true);

        // Find clean topic from original message (avoiding answers string)
        const originalUserMsg = messages.find(m => m.role === 'user' && !m.content.startsWith('Mes réponses au QCM'));
        const cleanTopic = originalUserMsg ? originalUserMsg.content : (userText.startsWith('Mes réponses') ? 'Software Engineering' : userText);

        // 1. Sync DOMAIN strictly (to avoid Jackson unrecognized field crashes)
        try {
          const etudiantId = getNumericUserId();
          const domainsRes = await domainApi.getAll();
          const availableDomains = domainsRes.data || [];

          const matchDomainHelper = (topicName, availableDomains) => {
            if (!availableDomains || availableDomains.length === 0) return null;
            
            const cleanTopic = topicName.toLowerCase();
            
            // Try exact or partial match
            let match = availableDomains.find(d => 
              cleanTopic.includes(d.nom.toLowerCase()) || 
              d.nom.toLowerCase().includes(cleanTopic)
            );
            
            if (match) return match;
            
            // Fallbacks based on common topics
            if (cleanTopic.includes('ai') || cleanTopic.includes('data') || cleanTopic.includes('intelligence') || cleanTopic.includes('artificielle')) {
              match = availableDomains.find(d => d.nom.toLowerCase().includes('intelligence') || d.nom.toLowerCase().includes('ia'));
            } else if (cleanTopic.includes('devops') || cleanTopic.includes('cloud')) {
              match = availableDomains.find(d => d.nom.toLowerCase().includes('devops'));
            } else if (cleanTopic.includes('deploy') || cleanTopic.includes('déploiement')) {
              match = availableDomains.find(d => d.nom.toLowerCase().includes('déploiement'));
            } else if (cleanTopic.includes('design') || cleanTopic.includes('architecture') || cleanTopic.includes('conception')) {
              match = availableDomains.find(d => d.nom.toLowerCase().includes('conception'));
            } else if (cleanTopic.includes('backend') || cleanTopic.includes('back')) {
              match = availableDomains.find(d => d.nom.toLowerCase().includes('java') || d.nom.toLowerCase().includes('python'));
            }
            
            return match || availableDomains[0];
          };

          const matched = matchDomainHelper(cleanTopic, availableDomains);
          if (matched && matched.id) {
            await authApi.choisirDomaine(etudiantId, matched.id);
            console.log(`Domain '${matched.nom}' (ID: ${matched.id}) successfully associated to student ID: ${etudiantId}`);
          } else {
            console.warn(`No matching domain found for topic '${cleanTopic}'`);
          }
        } catch (apiErr) {
          console.warn("chooseDomaine call failed:", apiErr);
        }



        setTimeout(() => {
          const newRoadmapData = {
            topic: cleanTopic,
            level: data.niveau?.toLowerCase() || 'beginner',
            roadmap: data.roadmap
          };
          localStorage.setItem(`onboarding_completed_${user?.uid}`, 'true');
          localStorage.setItem(`user_path_${user?.uid}`, JSON.stringify(newRoadmapData));
          setRoadmapData(newRoadmapData);
          setIsResultOpen(false);
        }, 6000);
      }
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: 'assistant', content: "Désolé, j'ai rencontré une erreur technique." }]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const numericUserId = getNumericUserId();
        const response = await aiApi.history(numericUserId);
        if (response.data && response.data.length > 0) {
          const parsedMessages = response.data.map(msg => {
            if (msg.role === 'assistant') {
              try {
                let clean = msg.content.trim();
                if (clean.includes("```json")) clean = clean.split("```json")[1].split("```")[0];
                else if (clean.includes("```")) clean = clean.split("```")[1].split("```")[0];
                const firstBrace = clean.indexOf('{');
                const lastBrace = clean.lastIndexOf('}');
                if (firstBrace !== -1 && lastBrace !== -1) {
                  clean = clean.substring(firstBrace, lastBrace + 1);
                }
                const data = JSON.parse(clean);
                return {
                  role: 'assistant',
                  content: data.message || msg.content,
                  type: data.type,
                  questions: data.questions,
                  score: data.score,
                  niveau: data.niveau,
                  roadmap: data.roadmap
                };
              } catch (e) {
                return { role: 'assistant', content: msg.content };
              }
            }
            return { role: 'user', content: msg.content };
          });
          setMessages(parsedMessages);
        } else {
          // No history: let the user type and send the first message themselves
          if (!hasInitializedChat.current && !roadmapData) {
            hasInitializedChat.current = true;
          }
        }
      } catch (err) {
        console.error("Failed to load history", err);
      }
    };

    if (user) {
      fetchHistory();
    }
  }, [user]);

  const handleCompleteCourse = () => {
    setSelectedCourse(null); // Go back to roadmap first

    // Small delay to let the roadmap mount, then trigger the mascot's "journey"
    setTimeout(() => {
      setPrevStepIdx(currentStepIdx);
      setCurrentStepIdx(prev => Math.min(prev + 1, 4));
    }, 500);
  };

  const handleAskQuestion = (text) => {
    setPrompt(`I have a question about this part of the course: "${text}"\n\nCan you explain it more simply?`);
  };

  const handleDynamicQuizSubmit = async (answersString) => {
    setIsDynamicQuizOpen(false);
    const userText = `Mes réponses au QCM :\n${answersString}`;
    await sendMessageToAI(userText, true);
  };



  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;

    const userText = prompt;
    setPrompt('');
    await sendMessageToAI(userText, true);
  };

  return (
    <div className={`h-[calc(100vh-160px)] flex transition-all duration-700 ${roadmapData ? 'flex-row items-start' : 'flex-col items-center'} p-md gap-xl`}>
      <DynamicQuizInterface
        questions={dynamicQuizQuestions}
        isOpen={isDynamicQuizOpen}
        onClose={() => setIsDynamicQuizOpen(false)}
        onSubmit={handleDynamicQuizSubmit}
      />

      <EvaluationResultScreen
        isOpen={isResultOpen}
        level={resultData.level}
        score={resultData.score}
      />

      {/* Main Content Area */}
      <div className={`flex-1 flex flex-col items-center w-full transition-all duration-700 h-full ${roadmapData ? 'max-w-4xl' : 'max-w-3xl'}`}>
        {selectedCourse ? (
          <CourseView
            course={selectedCourse}
            onBack={() => setSelectedCourse(null)}
            onAskQuestion={handleAskQuestion}
            onComplete={handleCompleteCourse}
          />
        ) : roadmapData ? (
          <Roadmap
            topic={roadmapData.topic}
            level={roadmapData.level}
            onSelectCourse={setSelectedCourse}
            currentStepIdx={currentStepIdx}
            prevStepIdx={prevStepIdx}
          />
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col h-full w-full"
          >
            {/* Mascot in Center (Initial State) */}
            <div className={`flex flex-col items-center gap-md transition-all duration-700 ${messages.length > 0 ? 'scale-75 origin-top mb-0 hidden' : 'mb-xl justify-center h-full'}`}>
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="w-64 h-64 relative flex items-center justify-center"
              >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={isDark ? 'dark' : 'light'}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.05 }}
                    transition={{ duration: 0.6, ease: "easeInOut" }}
                    className="w-full h-full"
                  >
                    <TransparentVideo
                      src={isDark ? robotVideo : lightMascotVideo}
                      className="w-full h-full drop-shadow-[0_0_20px_rgba(56,189,248,0.4)]"
                    />
                  </motion.div>
                </AnimatePresence>
                <div className="absolute inset-0 bg-primary/10 blur-[100px] -z-10 rounded-full"></div>
              </motion.div>
              <h1 className="font-display-lg text-display-lg">
                Hello, <span className="text-primary">{user?.displayName?.split(' ')[0] || 'Coder'}</span>
              </h1>
              <p className="font-body-lg text-on-surface-variant max-w-lg mx-auto">
                I'm your AI guide. Let's start your journey in Software Engineering.
              </p>
            </div>

            {/* Chat History */}
            {messages.length > 0 && (
              <div className="flex-1 w-full text-left space-y-md overflow-y-auto custom-scrollbar p-lg bg-surface border border-outline-variant rounded-2xl hard-shadow-sm mb-md mt-md">
                {messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] p-md rounded-2xl ${msg.role === 'user' ? 'bg-primary text-on-primary rounded-br-none' : 'bg-surface-variant text-on-surface rounded-bl-none'
                      }`}>
                      <p className="font-body-md whitespace-pre-wrap">{msg.content}</p>

                      {msg.type === 'QUIZ' && msg.questions && (
                        <div className="mt-md space-y-md border-t border-outline-variant pt-md">
                          <p className="font-bold text-sm">Le tuteur vous invite à passer un QCM pour évaluer vos connaissances.</p>
                          <p className="text-xs italic opacity-80">Cliquez sur le bouton "Passer" en bas pour commencer.</p>
                        </div>
                      )}

                      {(msg.type === 'SCORE' || msg.type === 'ROADMAP') && msg.roadmap && (
                        <div className="mt-md space-y-sm border-t border-outline-variant pt-md">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="material-symbols-outlined text-sm">analytics</span>
                            <span className="font-bold text-xs uppercase tracking-wider">Niveau Détecté : {msg.niveau}</span>
                          </div>
                          <p className="text-sm italic opacity-80">Génération de la roadmap en cours... Veuillez patienter quelques secondes.</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-surface-variant p-md rounded-2xl rounded-bl-none flex gap-1">
                      <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1 }} className="w-2 h-2 bg-on-surface rounded-full" />
                      <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-2 h-2 bg-on-surface rounded-full" />
                      <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-2 h-2 bg-on-surface rounded-full" />
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            )}

            {/* Prompt Input Box */}
            <form onSubmit={handleSubmit} className="relative group shrink-0 w-full mt-auto mb-4">
              <div className="absolute -inset-1 bg-gradient-to-r from-primary via-secondary to-tertiary rounded-2xl blur opacity-25 group-focus-within:opacity-50 transition duration-1000 group-hover:duration-200"></div>
              <div className="relative flex items-center bg-surface-container border border-outline-variant p-2 rounded-xl hard-shadow transition-all group-focus-within:translate-y-[-2px]">
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={messages.length === 0 ? "Bonjour ! Écrivez votre premier message pour lancer l'évaluation (ex: 'Évalue mon niveau en Java')..." : "Posez une question ou demandez des explications au tuteur..."}
                  className={`flex-1 bg-transparent border-none outline-none p-4 font-body-md text-on-surface resize-none custom-scrollbar transition-all ${messages.length > 0 ? 'min-h-[60px]' : 'min-h-[120px]'}`}
                />
                <div className="absolute right-4 bottom-4">
                  {messages.length > 0 && messages[messages.length - 1].type === 'QUIZ' ? (
                    <motion.button
                      type="button"
                      onClick={() => {
                        setDynamicQuizQuestions(messages[messages.length - 1].questions);
                        setIsDynamicQuizOpen(true);
                      }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="bg-secondary text-on-secondary px-6 h-10 flex items-center justify-center font-bold uppercase tracking-widest rounded-lg hard-shadow">
                      Passer
                    </motion.button>
                  ) : (
                    <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} type="submit" className="bg-primary text-on-primary w-12 h-12 flex items-center justify-center rounded-lg hard-shadow">
                      <span className="material-symbols-outlined">send</span>
                    </motion.button>
                  )}
                </div>
              </div>
            </form>
          </motion.div>
        )}

      </div>

      {/* AI Sidebar Mascot (Roadmap State) */}
      {roadmapData && (
        <motion.aside
          initial={{ x: 100, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="w-80 h-[calc(100vh-120px)] fixed right-8 top-24 z-40 bg-surface-container border border-outline-variant rounded-3xl p-lg flex flex-col hard-shadow"
        >
          <div className="relative h-48 mb-lg">
            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="w-full h-full relative flex items-center justify-center scale-110"
            >
              <TransparentVideo
                src={isDark ? robotVideo : lightMascotVideo}
                className="w-full h-full drop-shadow-[0_0_20px_rgba(56,189,248,0.4)]"
              />
            </motion.div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-md custom-scrollbar pr-2">
            <div className="bg-surface p-md rounded-2xl border border-outline-variant">
              <p className="font-body-sm text-on-surface">Great choice! I've generated your <strong>{roadmapData.topic}</strong> roadmap. We'll start with the Foundations.</p>
            </div>
            <div className="bg-primary/5 p-md rounded-2xl border border-primary/20">
              <p className="font-body-sm text-on-surface-variant italic">Tip: You can ask me to explain any step or give you exercises!</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-lg relative">
            <input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask your AI tutor..."
              className="w-full bg-surface border border-outline-variant rounded-xl px-md py-sm pr-12 text-label-md outline-none focus:border-primary transition-colors"
            />
            <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 text-primary">
              <span className="material-symbols-outlined">send</span>
            </button>
          </form>
        </motion.aside>
      )}

      {/* Decorative background glow */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary opacity-10 rounded-full blur-[120px] pointer-events-none -z-10"></div>
    </div>
  );
};

export default Dashboard;
