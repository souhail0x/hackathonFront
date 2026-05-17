import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { auth, googleProvider, signInWithPopup } from '../firebase';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { authApi } from '../services/api';

const Register = () => {
  const [prenom, setPrenom] = useState('');
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleGoogleSignUp = async () => {
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const { user } = result;
      
      // Sync with backend
      try {
        const nameParts = user.displayName?.split(' ') || ['User'];
        const userPrenom = nameParts[0];
        const userNom = nameParts.length > 1 ? nameParts.slice(1).join(' ') : 'User';

        const response = await authApi.register({
          email: user.email,
          motDePasse: user.uid,
          nom: userNom,
          prenom: userPrenom
        });
        
        const etudiant = response.data;
        if (etudiant && etudiant.id) {
          const mockPayload = {
            userId: etudiant.id,
            id: etudiant.id,
            email: etudiant.email,
            nom: etudiant.nom,
            prenom: etudiant.prenom
          };
          const mockToken = `mock.${btoa(unescape(encodeURIComponent(JSON.stringify(mockPayload)))).replace(/=/g, '')}.signature`;
          localStorage.setItem('auth_token', mockToken);
        }
      } catch (apiErr) {
        // If register fails (user might exist), try to login
        try {
          const loginResponse = await authApi.login({
            email: user.email,
            motDePasse: user.uid
          });
          
          const etudiant = loginResponse.data;
          if (etudiant && etudiant.id) {
            const mockPayload = {
              userId: etudiant.id,
              id: etudiant.id,
              email: etudiant.email,
              nom: etudiant.nom,
              prenom: etudiant.prenom
            };
            const mockToken = `mock.${btoa(unescape(encodeURIComponent(JSON.stringify(mockPayload)))).replace(/=/g, '')}.signature`;
            localStorage.setItem('auth_token', mockToken);
          }
        } catch (loginErr) {
          console.error('Backend sync failed:', loginErr);
        }
      }
      window.location.href = '/';
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSignUp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      // Direct registration with backend, bypassing Firebase
      const response = await authApi.register({
        email,
        motDePasse: password,
        nom,
        prenom
      });
      
      const etudiant = response.data;
      if (etudiant && etudiant.id) {
        const mockPayload = {
          userId: etudiant.id,
          id: etudiant.id,
          email: etudiant.email,
          nom: etudiant.nom,
          prenom: etudiant.prenom
        };
        const mockToken = `mock.${btoa(unescape(encodeURIComponent(JSON.stringify(mockPayload)))).replace(/=/g, '')}.signature`;
        localStorage.setItem('auth_token', mockToken);
        // Force reload to let AuthContext pick up the new backend token
        window.location.href = '/';
      } else {
        navigate('/login');
      }
    } catch (apiErr) {
      console.error('Backend register failed:', apiErr);
      setError(apiErr.response?.data?.message || 'Erreur lors de l\'inscription');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Side: Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-surface-container-highest border-r border-outline-variant relative overflow-hidden items-center justify-center p-xxl">
        <div className="relative z-10 space-y-lg max-w-lg">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <span className="inline-block bg-secondary text-on-secondary px-sm py-px-2 font-label-sm mb-md uppercase tracking-widest">Start for free</span>
            <h1 className="font-display-lg text-display-lg leading-tight mb-md">Your coding <span className="text-tertiary">career</span> starts here.</h1>
            <p className="font-body-lg text-on-surface-variant">Create an account to track your progress, build projects, and connect with a global community of developers.</p>
          </motion.div>
          <div className="space-y-md pt-xl">
            {['Access to 100+ free courses', 'Save your progress', 'Interactive coding environments'].map((item, i) => (
              <div key={i} className="flex items-center gap-md">
                <span className="material-symbols-outlined text-primary">check_circle</span>
                <p className="font-label-md text-on-surface">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Side: Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-md sm:p-xl">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="w-full max-w-md">
          <div className="mb-xl text-center lg:text-left">
            <h2 className="font-headline-md text-headline-md mb-xs">Join Codecademy</h2>
            <p className="font-body-md text-on-surface-variant">Sign up to start your journey</p>
          </div>

          {error && (
            <div className="bg-error-container text-on-error-container p-md mb-lg font-label-sm border border-error/20">
              {error}
            </div>
          )}

          <div className="space-y-md mb-xl">
            <button 
              onClick={handleGoogleSignUp}
              disabled={loading}
              className="w-full flex items-center justify-center gap-md border border-outline-variant py-sm font-label-md hover:bg-surface-variant transition-colors disabled:opacity-50"
            >
              <img src="https://www.gstatic.com/images/branding/product/1x/gsa_512dp.png" className="w-5 h-5" alt="Google" />
              Sign up with Google
            </button>
          </div>

          <div className="relative flex items-center gap-md mb-xl">
            <div className="flex-1 h-px bg-outline-variant"></div>
            <span className="font-label-sm text-outline">OR</span>
            <div className="flex-1 h-px bg-outline-variant"></div>
          </div>

          <form className="space-y-md" onSubmit={handleEmailSignUp}>
            <div className="grid grid-cols-2 gap-md">
              <div className="space-y-xs">
                <label className="font-label-md text-on-surface" htmlFor="prenom">Prénom</label>
                <input 
                  required
                  className="w-full bg-surface-container-lowest border border-outline-variant px-md py-sm text-on-surface focus:ring-1 focus:ring-primary outline-none transition-all" 
                  id="prenom" 
                  value={prenom}
                  onChange={(e) => setPrenom(e.target.value)}
                  placeholder="John" 
                  type="text" 
                />
              </div>
              <div className="space-y-xs">
                <label className="font-label-md text-on-surface" htmlFor="nom">Nom</label>
                <input 
                  required
                  className="w-full bg-surface-container-lowest border border-outline-variant px-md py-sm text-on-surface focus:ring-1 focus:ring-primary outline-none transition-all" 
                  id="nom" 
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  placeholder="Doe" 
                  type="text" 
                />
              </div>
            </div>
            <div className="space-y-xs">
              <label className="font-label-md text-on-surface" htmlFor="email">Email</label>
              <input 
                required
                className="w-full bg-surface-container-lowest border border-outline-variant px-md py-sm text-on-surface focus:ring-1 focus:ring-primary outline-none transition-all" 
                id="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@example.com" 
                type="email" 
              />
            </div>
            <div className="space-y-xs">
              <label className="font-label-md text-on-surface" htmlFor="password">Password</label>
              <input 
                required
                className="w-full bg-surface-container-lowest border border-outline-variant px-md py-sm text-on-surface focus:ring-1 focus:ring-primary outline-none transition-all" 
                id="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters" 
                type="password" 
              />
            </div>
            <button 
              disabled={loading}
              className="w-full bg-primary text-on-primary font-label-md py-md uppercase tracking-wider hover:translate-y-[-2px] transition-transform hard-shadow mt-xl disabled:opacity-50"
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <div className="mt-xl pt-lg border-t border-outline-variant text-center">
            <p className="font-body-md text-on-surface-variant">
              Already have an account? {' '}
              <Link className="text-secondary font-bold hover:underline" to="/login">Log In</Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Register;
