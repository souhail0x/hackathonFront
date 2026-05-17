import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { updateProfile } from 'firebase/auth';
import { useState } from 'react';

const avatars = [
  'https://api.dicebear.com/7.x/bottts/svg?seed=Felix',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Aneka',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Buddy',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Jasper',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Luna',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Max',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Oliver',
  'https://api.dicebear.com/7.x/bottts/svg?seed=Willow',
];

const AvatarSelection = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState(null);

  const handleSelect = async (avatarUrl) => {
    setSelectedAvatar(avatarUrl);
    setLoading(true);
    try {
      await updateProfile(user, { photoURL: avatarUrl });
      await user.reload();
      onClose();
    } catch (error) {
      console.error('Error updating avatar:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    localStorage.setItem(`avatar_skipped_${user.uid}`, 'true');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="w-full max-w-2xl bg-surface-container-lowest rounded-3xl overflow-hidden shadow-2xl border border-outline-variant"
          >
            <div className="p-8 md:p-12 text-center">
              <motion.div
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                <h2 className="font-display-md text-display-md mb-2 text-on-surface">Bienvenue dans la communauté !</h2>
                <p className="text-on-surface-variant font-body-lg mb-8">Choisis un avatar pour personnaliser ton profil, ou passe pour le moment.</p>
              </motion.div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mb-10">
                {avatars.map((avatar, index) => (
                  <motion.button
                    key={index}
                    whileHover={{ scale: 1.05, y: -5 }}
                    whileTap={{ scale: 0.95 }}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 * index + 0.3 }}
                    onClick={() => handleSelect(avatar)}
                    disabled={loading}
                    className={`relative aspect-square rounded-2xl overflow-hidden border-2 transition-all group ${
                      selectedAvatar === avatar ? 'border-primary ring-4 ring-primary/20' : 'border-outline-variant hover:border-primary/50'
                    }`}
                  >
                    <img src={avatar} alt={`Avatar option ${index + 1}`} className="w-full h-full object-cover" />
                    {loading && selectedAvatar === avatar && (
                      <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                        <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-primary/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                  </motion.button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <button
                  onClick={handleSkip}
                  className="px-8 py-3 text-on-surface-variant font-label-lg hover:text-on-surface transition-colors"
                >
                  Passer pour le moment
                </button>
              </div>
            </div>
            
            <div className="h-2 bg-gradient-to-r from-primary via-secondary to-tertiary"></div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AvatarSelection;
