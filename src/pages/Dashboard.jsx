import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api, { aiApi, authApi, domainApi, roadmapApi, coursApi, quizApi } from '../services/api';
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
  const [currentStepIdx, setCurrentStepIdx] = useState(0); // Track learning progress
  const [prevStepIdx, setPrevStepIdx] = useState(null);
  const [resultData, setResultData] = useState({ level: '', score: '' });
  const [isResultOpen, setIsResultOpen] = useState(false);
  // Course Quiz validation states
  const [courseQuizId, setCourseQuizId] = useState(null);
  const [courseQuizQuestions, setCourseQuizQuestions] = useState([]);
  const [isCourseQuizOpen, setIsCourseQuizOpen] = useState(false);
  const [isCourseQuizResultOpen, setIsCourseQuizResultOpen] = useState(false);
  const [courseQuizResult, setCourseQuizResult] = useState(null);
  const [isCourseQuizLoading, setIsCourseQuizLoading] = useState(false);

  // Chat integration state
  const [messages, setMessages] = useState([]);
  const [courseMessages, setCourseMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const chatEndRef = useRef(null);
  const sidebarChatEndRef = useRef(null);
  const hasInitializedChat = useRef(false);

  useEffect(() => {
    setCourseMessages([]);
  }, [selectedCourse]);

  const renderSidebarMessage = (text) => {
    if (!text) return '';
    const regex = /(\*\*.*?\*\*|\*.*?\*|`.*?`)/g;
    const parts = text.split(regex);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} className="font-bold text-primary italic">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('*') && part.endsWith('*')) {
        return <em key={i} className="italic">{part.slice(1, -1)}</em>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return <code key={i} className="font-mono bg-primary/10 text-primary px-1 border border-primary/20 text-xs rounded">{part.slice(1, -1)}</code>;
      }
      return part;
    });
  };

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

  const getStartingStepIndex = (levelStr, phasesList) => {
    if (!levelStr) return 0;
    const level = levelStr.toUpperCase();
    
    if (level === 'DEBUTANT' || level === 'BEGINNER') {
      return 0;
    }
    
    if (level === 'INTERMEDIAIRE' || level === 'INTERMEDIATE') {
      if (phasesList && phasesList.length > 0) {
        return (phasesList[0].cours || []).length;
      }
      return 4;
    }
    
    if (level === 'AVANCE' || level === 'ADVANCED' || level === 'EXPERT') {
      if (phasesList && phasesList.length > 1) {
        return (phasesList[0].cours || []).length + (phasesList[1].cours || []).length;
      }
      return 8;
    }
    
    return 0;
  };

  const calculateCurrentStepIdx = (levelStr, phasesList) => {
    if (!phasesList || phasesList.length === 0) return 0;
    
    const startingIdx = getStartingStepIndex(levelStr, phasesList);
    const allBackendCourses = phasesList.flatMap(p => p.cours || []);
    
    // Trouver le premier cours non réussi (note < 70%) à partir de l'index de départ
    for (let i = startingIdx; i < allBackendCourses.length; i++) {
      const c = allBackendCourses[i];
      if (c.noteCours === undefined || c.noteCours === null || c.noteCours < 70.0) {
        return i;
      }
    }
    
    return allBackendCourses.length;
  };

  const sendMessageToAI = async (userText, visible = true) => {
    if (visible) {
      const newUserMsg = { role: 'user', content: userText };
      setMessages(prev => [...prev, newUserMsg]);
      if (selectedCourse) {
        setCourseMessages(prev => [...prev, newUserMsg]);
      }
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

      const newAssistantMsg = {
        role: 'assistant',
        content: data.message,
        type: data.type,
        questions: data.questions,
        score: data.score,
        niveau: data.niveau,
        roadmap: data.roadmap
      };
      setMessages(prev => [...prev, newAssistantMsg]);
      if (selectedCourse) {
        setCourseMessages(prev => [...prev, newAssistantMsg]);
      }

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



        setTimeout(async () => {
          try {
            const etudiantId = getNumericUserId();
            const response = await roadmapApi.getFull(etudiantId);
            if (response.data) {
              setRoadmapData(response.data);
              localStorage.setItem(`user_path_${user?.uid}`, JSON.stringify(response.data));
              
              // Calculate starting step index based on AI level
              const level = response.data.etudiant?.niveau || response.data.level || 'DEBUTANT';
              const activeStep = calculateCurrentStepIdx(level, response.data.phases);
              setCurrentStepIdx(activeStep);
            } else {
              const newRoadmapData = {
                topic: cleanTopic,
                level: data.niveau?.toLowerCase() || 'beginner',
                roadmap: data.roadmap
              };
              setRoadmapData(newRoadmapData);
              localStorage.setItem(`user_path_${user?.uid}`, JSON.stringify(newRoadmapData));
              
              const level = data.niveau || 'DEBUTANT';
              const startingIdx = getStartingStepIndex(level, data.roadmap ? data.roadmap.map(p => ({ cours: p.cours })) : []);
              setCurrentStepIdx(startingIdx);
            }
          } catch (fetchErr) {
            console.warn("Could not fetch full roadmap after QCM, falling back to raw data:", fetchErr);
            const newRoadmapData = {
              topic: cleanTopic,
              level: data.niveau?.toLowerCase() || 'beginner',
              roadmap: data.roadmap
            };
            setRoadmapData(newRoadmapData);
            localStorage.setItem(`user_path_${user?.uid}`, JSON.stringify(newRoadmapData));
            
            const level = data.niveau || 'DEBUTANT';
            const startingIdx = getStartingStepIndex(level, data.roadmap ? data.roadmap.map(p => ({ cours: p.cours })) : []);
            setCurrentStepIdx(startingIdx);
          }
          localStorage.setItem(`onboarding_completed_${user?.uid}`, 'true');
          setIsResultOpen(false);
        }, 6000);
      }
    } catch (err) {
      console.error(err);
      const errMsg = { role: 'assistant', content: "Désolé, j'ai rencontré une erreur technique." };
      setMessages(prev => [...prev, errMsg]);
      if (selectedCourse) {
        setCourseMessages(prev => [...prev, errMsg]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    sidebarChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, courseMessages, isLoading]);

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

  // Load real roadmap from backend on startup or when user connects
  useEffect(() => {
    const loadBackendRoadmap = async () => {
      if (!user) return;
      try {
        const etudiantId = getNumericUserId();
        const response = await roadmapApi.getFull(etudiantId);
        if (response.data) {
          console.log("Roadmap loaded from backend:", response.data);
          setRoadmapData(response.data);
          
          // Determine completed steps based on validated courses/phases (score must be >= 70% as requested)
          const level = response.data.etudiant?.niveau || response.data.level || 'DEBUTANT';
          const activeStep = calculateCurrentStepIdx(level, response.data.phases);
          setCurrentStepIdx(activeStep);
        }
      } catch (err) {
        console.warn("No active roadmap in database yet, chatbot will generate it.");
      }
    };

    loadBackendRoadmap();
  }, [user]);

  const handleCompleteCourse = async () => {
    if (!selectedCourse) return;
    setIsCourseQuizLoading(true);
    try {
      const etudiantId = getNumericUserId();
      const coursId = selectedCourse.dbCourse?.id || selectedCourse.id || selectedCourse.coursId;
      
      // Protection si l'ID est invalide ou undefined (cours démo / mock roadmap)
      if (!coursId || coursId === 'undefined') {
        console.log("Mock or undefined course selected. Providing demo sandbox QCM.");
        const mockQuestions = [
          {
            numero: 1,
            question: `Quelle est la règle d'or lors de la conception d'un module pour "${selectedCourse.title || 'ce cours'}" ?`,
            options: [
              "A) Favoriser la modularité et le couplage faible.",
              "B) Fusionner tout le code source dans un seul fichier.",
              "C) Supprimer tous les commentaires et la documentation.",
              "D) Utiliser uniquement des variables globales."
            ]
          },
          {
            numero: 2,
            question: "Quel paradigme de programmation est le plus couramment utilisé pour structurer les applications modernes ?",
            options: [
              "A) La programmation orientée objet et fonctionnelle.",
              "B) La programmation impérative non structurée.",
              "C) L'usage intensif de goto.",
              "D) Le codage en assembleur brut."
            ]
          },
          {
            numero: 3,
            question: "Qu'est-ce qu'une API RESTful ?",
            options: [
              "A) Une architecture réseau basée sur les protocoles et méthodes HTTP standards.",
              "B) Un outil de cryptage de disque dur de secours.",
              "C) Un langage de programmation orienté robotique.",
              "D) Une base de données non relationnelle."
            ]
          },
          {
            numero: 4,
            question: "Pourquoi est-il crucial de tester son code ?",
            options: [
              "A) Pour garantir la robustesse, éviter les régressions et s'assurer de sa qualité.",
              "B) Les tests sont une perte de temps facultative.",
              "C) Pour ralentir le processus de déploiement.",
              "D) Les tests sont uniquement faits pour impressionner les clients."
            ]
          },
          {
            numero: 5,
            question: "Quel outil est standard pour la gestion de version de code aujourd'hui ?",
            options: [
              "A) Git",
              "B) FTP brut",
              "C) Disquette amovible",
              "D) Google Drive partagé"
            ]
          }
        ];

        setCourseQuizId('mock-quiz');
        setCourseQuizQuestions(mockQuestions);
        setIsCourseQuizOpen(true);
        return;
      }

      console.log(`Generating quiz for course ${coursId} and student ${etudiantId}`);
      const response = await quizApi.terminerCours(coursId, etudiantId);
      
      if (response.data) {
        setCourseQuizId(response.data.id || response.data.quizId);
        setCourseQuizQuestions(response.data.questions);
        setIsCourseQuizOpen(true);
      }
    } catch (err) {
      console.error("Failed to generate course quiz", err);
      alert("Erreur lors de la génération du quiz par l'IA. Veuillez réessayer.");
    } finally {
      setIsCourseQuizLoading(false);
    }
  };

  const handleCourseQuizSubmit = async (answersString) => {
    setIsCourseQuizOpen(false);
    setIsCourseQuizLoading(true);
    try {
      const etudiantId = getNumericUserId();
      // Parse answers string like "1. A) Option | 2. B) Option"
      const reponses = answersString.split(' | ').map(item => {
        const dotIdx = item.indexOf('.');
        const num = parseInt(item.substring(0, dotIdx).trim());
        const afterDot = item.substring(dotIdx + 1).trim();
        const optionLetter = afterDot.substring(0, 1).toUpperCase();
        return {
          numeroQuestion: num,
          reponseChoisie: optionLetter
        };
      });

      if (courseQuizId === 'mock-quiz') {
        // Offline mock validation sandbox
        const score = reponses.filter(r => r.reponseChoisie === 'A').length;
        const total = reponses.length;
        const pct = (score / total) * 100.0;
        const mockResult = {
          quizReussi: pct >= 70.0,
          coursTitre: selectedCourse.title || "Cours Démo",
          scoreObtenu: score,
          scoreMax: total,
          pourcentage: pct,
          feedbackGlobal: "Excellent travail ! Vous avez validé ce cours démo avec succès. Dans la version complète avec votre roadmap personnalisée, l'IA générera des questions uniques et évaluera précisément vos réponses.",
          corrections: reponses.map((rep, idx) => ({
            numeroQuestion: rep.numeroQuestion,
            question: `Question ${rep.numeroQuestion} de démonstration`,
            reponseEtudiant: rep.reponseChoisie,
            bonneReponse: "A",
            estCorrecte: rep.reponseChoisie === 'A',
            explication: "Ceci est un cours démo. Dans la version complète de votre roadmap, l'IA analysera vos réponses avec précision."
          }))
        };
        
        setCourseQuizResult(mockResult);
        setIsCourseQuizResultOpen(true);
        setSelectedCourse(null);
        return;
      }

      console.log(`Submitting quiz ${courseQuizId} for student ${etudiantId}`, reponses);
      const response = await quizApi.soumettreQuiz(courseQuizId, {
        etudiantId,
        reponses
      });

      if (response.data) {
        setCourseQuizResult(response.data);
        setIsCourseQuizResultOpen(true);
        setSelectedCourse(null); // Go back to roadmap since course is evaluated
        
        // Reload roadmap to sync unlocked courses and note updates
        const roadmapRes = await roadmapApi.getFull(etudiantId);
        if (roadmapRes.data) {
          setRoadmapData(roadmapRes.data);
          const level = roadmapRes.data.etudiant?.niveau || roadmapRes.data.level || 'DEBUTANT';
          const activeStep = calculateCurrentStepIdx(level, roadmapRes.data.phases);
          setPrevStepIdx(currentStepIdx);
          setCurrentStepIdx(activeStep);
        }
      }
    } catch (err) {
      console.error("Failed to submit course quiz", err);
      alert("Erreur lors de la soumission du quiz. Veuillez réessayer.");
    } finally {
      setIsCourseQuizLoading(false);
    }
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

      <DynamicQuizInterface
        questions={courseQuizQuestions}
        isOpen={isCourseQuizOpen}
        onClose={() => setIsCourseQuizOpen(false)}
        onSubmit={handleCourseQuizSubmit}
      />

      {/* Course Quiz Result Screen */}
      <AnimatePresence>
        {isCourseQuizResultOpen && courseQuizResult && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[220] bg-background/95 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto text-on-surface"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-surface-variant border-4 border-on-surface p-8 md:p-12 max-w-2xl w-full hard-shadow text-center flex flex-col space-y-6 select-text selection:bg-primary/30"
            >
              <div className={`inline-block mx-auto px-6 py-2 border-2 border-on-surface text-xs font-bold uppercase tracking-widest hard-shadow ${
                courseQuizResult.quizReussi ? 'bg-green-500 text-white' : 'bg-red-500 text-white'
              }`}>
                {courseQuizResult.quizReussi ? '🎉 Cours Validé 🎉' : '⚠️ Niveau Insuffisant ⚠️'}
              </div>

              <h2 className="font-display-md text-display-md uppercase italic leading-none">
                {courseQuizResult.coursTitre}
              </h2>

              <div className="flex flex-col items-center justify-center gap-2">
                <p className="font-mono text-xs uppercase tracking-wider text-on-surface-variant">Votre Score</p>
                <div className="font-display-lg text-display-lg font-black italic">
                  {courseQuizResult.scoreObtenu} <span className="text-on-surface-variant text-4xl">/ {courseQuizResult.scoreMax}</span>
                </div>
                <div className="font-mono text-sm font-bold text-primary">
                  ({Math.round(courseQuizResult.pourcentage)}%)
                </div>
              </div>

              {/* Feedback Box */}
              <div className="bg-primary/5 border border-primary/10 p-6 text-left relative overflow-hidden">
                <h4 className="font-bold uppercase text-xs tracking-wider flex items-center gap-2 mb-2 text-on-surface">
                  <span className="material-symbols-outlined text-sm text-primary">psychology</span>
                  Analyse du Tuteur IA
                </h4>
                <p className="text-sm font-semibold text-on-surface-variant leading-relaxed">
                  {courseQuizResult.feedbackGlobal}
                </p>
              </div>

              {/* Corrections Detail Box */}
              <div className="text-left space-y-4 max-h-60 overflow-y-auto custom-scrollbar pr-2 border-t-2 border-outline-variant pt-4">
                <h4 className="font-bold uppercase text-xs tracking-wider mb-2">Détails des questions :</h4>
                {courseQuizResult.corrections?.map((corr, idx) => (
                  <div key={idx} className="p-3 bg-surface border border-outline-variant space-y-1.5">
                    <p className="text-sm font-bold">{corr.numeroQuestion}. {corr.question}</p>
                    <div className="flex gap-4 text-xs font-semibold">
                      <p>Votre réponse : <span className={corr.estCorrecte ? 'text-green-500' : 'text-red-500'}>{corr.reponseEtudiant}</span></p>
                      <p>Bonne réponse : <span className="text-green-500">{corr.bonneReponse}</span></p>
                    </div>
                    {corr.explication && (
                      <p className="text-xs text-on-surface-variant italic bg-primary/5 p-2 border-l-4 border-primary">
                        {corr.explication}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <button
                onClick={() => setIsCourseQuizResultOpen(false)}
                className="bg-on-surface text-surface px-8 py-4 hard-shadow font-label-md hover:bg-primary hover:text-on-primary transition-all uppercase tracking-widest border-2 border-on-surface font-black"
              >
                {courseQuizResult.quizReussi ? 'Continuer la formation' : 'Réessayer le cours'}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className={`flex-1 flex flex-col items-center w-full transition-all duration-700 h-full ${roadmapData ? 'max-w-4xl' : 'max-w-3xl'}`}>
        {selectedCourse ? (
          <CourseView
            course={selectedCourse}
            onBack={() => setSelectedCourse(null)}
            onAskQuestion={handleAskQuestion}
            onComplete={handleCompleteCourse}
            isQuizLoading={isCourseQuizLoading}
          />
        ) : roadmapData ? (
          <Roadmap
            topic={roadmapData.domaine?.nom || roadmapData.topic}
            level={roadmapData.etudiant?.niveau || roadmapData.level}
            backendPhases={roadmapData.phases || roadmapData.roadmap}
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

          <div className="flex-1 overflow-y-auto space-y-sm custom-scrollbar pr-1 py-1" style={{ maxHeight: 'calc(100vh - 380px)' }}>
            {messages.length === 0 ? (
              <>
                <div className="bg-surface p-md rounded-2xl border border-outline-variant text-left mb-2">
                  <p className="font-body-sm text-on-surface">Great choice! I've generated your <strong>{roadmapData.topic}</strong> roadmap. We'll start with the Foundations.</p>
                </div>
                <div className="bg-primary/5 p-md rounded-2xl border border-primary/20 text-left">
                  <p className="font-body-sm text-on-surface-variant italic">Tip: You can ask me to explain any step, give you exercises, or select text in a course and ask me questions!</p>
                </div>
              </>
            ) : (
              messages.map((msg, i) => (
                <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} mb-3`}>
                  <span className="text-[9px] opacity-65 mb-0.5 px-1 uppercase tracking-wider font-bold">
                    {msg.role === 'user' ? 'Vous' : 'Tuteur IA'}
                  </span>
                  <div className={`p-sm rounded-xl text-left font-body-sm max-w-[90%] leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-primary text-on-primary rounded-tr-none border border-on-surface hard-shadow-xs'
                      : 'bg-surface border border-outline-variant text-on-surface rounded-tl-none'
                  }`}>
                    <p className="whitespace-pre-wrap">{renderSidebarMessage(msg.content)}</p>
                  </div>
                </div>
              ))
            )}
            {isLoading && (
              <div className="flex justify-start mb-3">
                <div className="bg-surface border border-outline-variant p-sm rounded-xl rounded-bl-none flex gap-1">
                  <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1 }} className="w-1.5 h-1.5 bg-on-surface rounded-full" />
                  <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1.5 h-1.5 bg-on-surface rounded-full" />
                  <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1.5 h-1.5 bg-on-surface rounded-full" />
                </div>
              </div>
            )}
            <div ref={sidebarChatEndRef} />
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
