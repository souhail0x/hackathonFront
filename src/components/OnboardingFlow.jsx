import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { authApi, domainApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

const OnboardingFlow = ({ isOpen, onComplete }) => {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [data, setData] = useState({
    topic: '',
    level: ''
  });

  const topics = [
    'Frontend Development',
    'Backend Development',
    'Full-Stack Development',
    'Mobile Development',
    'DevOps & Cloud',
    'AI & Data Science'
  ];

  const levels = [
    { id: 'beginner', label: 'Beginner', desc: 'New to coding or this field' },
    { id: 'intermediate', label: 'Intermediate', desc: 'Some experience, looking to grow' },
    { id: 'advanced', label: 'Advanced', desc: 'Looking for mastery' }
  ];

  const getNumericUserId = () => {
    try {
      const token = localStorage.getItem('auth_token');
      if (token) {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const realId = payload.userId || payload.id || (!isNaN(parseInt(payload.sub)) ? parseInt(payload.sub) : null);
        if (realId) return realId;
      }
    } catch (e) { }

    if (user) {
      const uniqueKey = user.uid || user.email;
      if (uniqueKey) {
        let hash = 0;
        for (let i = 0; i < uniqueKey.length; i++) {
          const char = uniqueKey.charCodeAt(i);
          hash = (hash << 5) - hash + char;
          hash = hash & hash;
        }
        return Math.abs(hash) || 1;
      }
    }
    return 1;
  };

  const matchDomain = (topicName, availableDomains) => {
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

  const handleComplete = async () => {
    // Sync domain with backend
    if (user && data.topic) {
      try {
        const etudiantId = getNumericUserId();
        
        // Fetch all available domains from backend
        const domainsRes = await domainApi.getAll();
        const availableDomains = domainsRes.data || [];
        
        // Match the topic to a backend domain
        const matched = matchDomain(data.topic, availableDomains);
        if (matched && matched.id) {
          await authApi.choisirDomaine(etudiantId, matched.id);
          console.log(`Successfully associated domain '${matched.nom}' (ID: ${matched.id}) to student ID: ${etudiantId}`);
        } else {
          console.warn(`No matching domain found for topic '${data.topic}'`);
        }
      } catch (err) {
        console.error('Failed to sync domain with backend:', err);
      }
    }
    onComplete(data);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="w-full max-w-2xl bg-surface border border-outline-variant rounded-3xl overflow-hidden shadow-2xl"
      >
        <div className="p-8 md:p-12">
          <AnimatePresence mode="wait">
            {step === 1 ? (
              <motion.div
                key="step1"
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -20, opacity: 0 }}
                className="space-y-6"
              >
                <div className="text-center">
                  <h2 className="font-display-md text-display-md mb-2 text-on-surface">What do you want to learn?</h2>
                  <p className="text-on-surface-variant font-body-lg">Choose your focus in Software Engineering.</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {topics.map((topic) => (
                    <button
                      key={topic}
                      onClick={() => {
                        setData({ ...data, topic });
                        setStep(2);
                      }}
                      className={`p-lg rounded-2xl border-2 text-left transition-all ${
                        data.topic === topic ? 'border-primary bg-primary/10' : 'border-outline-variant hover:border-primary/50'
                      }`}
                    >
                      <span className="font-label-lg text-on-surface">{topic}</span>
                    </button>
                  ))}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="step2"
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -20, opacity: 0 }}
                className="space-y-6"
              >
                <div className="text-center">
                  <button 
                    onClick={() => setStep(1)}
                    className="text-primary hover:underline font-label-sm flex items-center gap-1 mx-auto mb-4"
                  >
                    <span className="material-symbols-outlined text-sm">arrow_back</span> Back
                  </button>
                  <h2 className="font-display-md text-display-md mb-2 text-on-surface">What is your level?</h2>
                  <p className="text-on-surface-variant font-body-lg">Help us tailor your roadmap.</p>
                </div>
                <div className="space-y-4">
                  {levels.map((level) => (
                    <button
                      key={level.id}
                      onClick={() => {
                        setData({ ...data, level: level.id });
                      }}
                      className={`w-full p-lg rounded-2xl border-2 text-left flex justify-between items-center transition-all ${
                        data.level === level.id ? 'border-primary bg-primary/10' : 'border-outline-variant hover:border-primary/50'
                      }`}
                    >
                      <div>
                        <p className="font-label-lg text-on-surface">{level.label}</p>
                        <p className="font-body-sm text-on-surface-variant">{level.desc}</p>
                      </div>
                      {data.level === level.id && (
                        <span className="material-symbols-outlined text-primary">check_circle</span>
                      )}
                    </button>
                  ))}
                </div>
                <button
                  disabled={!data.level}
                  onClick={handleComplete}
                  className="w-full mt-8 bg-primary text-on-primary font-label-md py-4 rounded-xl hard-shadow disabled:opacity-50 transition-all"
                >
                  Generate My Roadmap
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="h-2 bg-gradient-to-r from-primary via-secondary to-tertiary"></div>
      </motion.div>
    </div>
  );
};

export default OnboardingFlow;
