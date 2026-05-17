import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const MyProfile = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  
  // Local state for profile info
  const [profileData, setProfileData] = useState({
    name: user?.displayName || 'Adventurer',
    topic: 'Software Engineering',
    bio: 'Dedicated learner exploring the cutting edge of technology.',
    email: user?.email || '',
    xp: 6800,
    level: 8
  });

  useEffect(() => {
    // Load specialization from localStorage if exists
    if (user) {
      const stored = localStorage.getItem(`user_path_${user.uid}`);
      if (stored) {
        const data = JSON.parse(stored);
        setProfileData(prev => ({ ...prev, topic: data.topic }));
      }
    }
  }, [user]);

  const handleSave = () => {
    // In a real app, update Firebase/Database here
    setIsEditing(false);
    // Simulate save success
    if (user) {
      const current = JSON.parse(localStorage.getItem(`user_path_${user.uid}`) || '{}');
      localStorage.setItem(`user_path_${user.uid}`, JSON.stringify({ ...current, topic: profileData.topic }));
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-xxl pb-20">
      {/* Header Section */}
      <motion.header 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-between items-end border-b-4 border-on-surface pb-xl"
      >
        <div className="space-y-md">
          <div className="inline-block bg-primary text-on-primary px-4 py-1 hard-shadow text-xs uppercase font-bold tracking-widest">
            Personal Space
          </div>
          <h1 className="text-display-lg uppercase italic leading-tight">
            My <span className="text-primary">Profile</span>
          </h1>
        </div>
        <button 
          onClick={() => isEditing ? handleSave() : setIsEditing(true)}
          className={`px-8 py-3 font-bold uppercase tracking-widest hard-shadow transition-all hover:translate-y-[-2px] ${
            isEditing ? 'bg-secondary text-on-primary' : 'bg-on-surface text-surface'
          }`}
        >
          {isEditing ? 'Save Changes' : 'Edit Profile'}
        </button>
      </motion.header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-xl">
        {/* Left Column: Avatar & Quick Stats */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-xl"
        >
          <div className="bg-surface border-4 border-on-surface p-xl hard-shadow text-center flex flex-col items-center">
            <div className="w-32 h-32 bg-primary border-4 border-on-surface hard-shadow flex items-center justify-center text-5xl font-bold text-on-primary mb-lg">
              {profileData.name.charAt(0)}
            </div>
            <h2 className="text-headline-md font-bold uppercase">{profileData.name}</h2>
            <p className="text-on-surface-variant font-label-md uppercase tracking-tighter mb-xl">{profileData.topic}</p>
            
            <div className="w-full space-y-md border-t-2 border-outline-variant pt-xl">
              <div className="flex justify-between font-bold">
                <span className="opacity-60 text-xs uppercase">Level</span>
                <span>{profileData.level}</span>
              </div>
              <div className="flex justify-between font-bold">
                <span className="opacity-60 text-xs uppercase">XP</span>
                <span>{profileData.xp}</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right Column: Information Form / Display */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="md:col-span-2 space-y-xl"
        >
          <div className="bg-surface border-4 border-on-surface p-xl hard-shadow space-y-xxl">
            <div className="grid grid-cols-1 gap-xl">
              <div className="space-y-sm">
                <label className="text-xs uppercase font-black tracking-widest text-primary">Full Name</label>
                {isEditing ? (
                  <input 
                    type="text" 
                    value={profileData.name}
                    onChange={(e) => setProfileData({...profileData, name: e.target.value})}
                    className="w-full bg-surface-variant border-2 border-on-surface p-md font-bold focus:outline-none focus:border-primary"
                  />
                ) : (
                  <p className="text-xl font-bold">{profileData.name}</p>
                )}
              </div>

              <div className="space-y-sm">
                <label className="text-xs uppercase font-black tracking-widest text-primary">Email Address</label>
                <p className="text-xl font-bold opacity-50 cursor-not-allowed">{profileData.email}</p>
              </div>

              <div className="space-y-sm">
                <label className="text-xs uppercase font-black tracking-widest text-primary">Current Specialization</label>
                {isEditing ? (
                  <select 
                    value={profileData.topic}
                    onChange={(e) => setProfileData({...profileData, topic: e.target.value})}
                    className="w-full bg-surface-variant border-2 border-on-surface p-md font-bold focus:outline-none focus:border-primary"
                  >
                    <option>Frontend Development</option>
                    <option>Backend Development</option>
                    <option>AI & Data Science</option>
                    <option>Software Engineering</option>
                  </select>
                ) : (
                  <p className="text-xl font-bold">{profileData.topic}</p>
                )}
              </div>

              <div className="space-y-sm">
                <label className="text-xs uppercase font-black tracking-widest text-primary">Personal Bio</label>
                {isEditing ? (
                  <textarea 
                    value={profileData.bio}
                    onChange={(e) => setProfileData({...profileData, bio: e.target.value})}
                    className="w-full bg-surface-variant border-2 border-on-surface p-md font-bold min-h-[120px] focus:outline-none focus:border-primary"
                  />
                ) : (
                  <p className="text-on-surface-variant italic leading-relaxed">{profileData.bio}</p>
                )}
              </div>
            </div>
          </div>
          
          {/* Danger Zone */}
          <div className="bg-red-500/10 border-4 border-red-500 p-xl hard-shadow space-y-md">
            <h3 className="text-red-500 font-bold uppercase tracking-widest">Danger Zone</h3>
            <p className="text-sm">Deleting your account will remove all progress, XP, and certificates permanently.</p>
            <button className="bg-red-500 text-white px-6 py-2 font-bold uppercase text-xs hard-shadow hover:bg-red-600 transition-colors">
              Delete Account
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default MyProfile;
