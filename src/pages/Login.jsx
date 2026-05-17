import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { auth, googleProvider, signInWithPopup } from '../firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { authApi } from '../services/api';
import logoImg from '../assets/logo.png';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const { user } = result;
      
      // Sync with backend
      try {
        const nameParts = user.displayName?.split(' ') || ['User'];
        const prenom = nameParts[0];
        const nom = nameParts.length > 1 ? nameParts.slice(1).join(' ') : 'User';

        const response = await authApi.login({ 
          email: user.email, 
          motDePasse: user.uid 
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
        // If login fails, try to register with new DTO fields
        try {
          const nameParts = user.displayName?.split(' ') || ['User'];
          const prenom = nameParts[0];
          const nom = nameParts.length > 1 ? nameParts.slice(1).join(' ') : 'User';

          const regResponse = await authApi.register({
            email: user.email,
            motDePasse: user.uid,
            nom: nom,
            prenom: prenom
          });
          
          const etudiant = regResponse.data;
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
        } catch (regErr) {
          console.error('Backend sync failed:', regErr);
        }
      }
      window.location.href = '/';
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      // Direct login via backend, bypassing Firebase
      const response = await authApi.login({ email, motDePasse: password });
      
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
        // Force reload to let AuthContext decode the backend token
        window.location.href = '/';
      } else {
        setError('Token manquant après la connexion.');
      }
    } catch (apiErr) {
      console.error('Backend login failed:', apiErr);
      setError('Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Side: Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-surface-container-high border-r border-outline-variant relative overflow-hidden items-center justify-center p-xxl">
        <div className="relative z-10 space-y-lg max-w-lg">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            {/* LOGO DE GAUCHE */}
            <div className="flex items-center gap-3 mb-xl">
              <img src={logoImg} alt="Degintor Logo" className="h-16 w-auto object-contain transform hover:scale-105 transition-transform" />
              <span className="font-display-md text-3xl font-black uppercase italic tracking-tighter text-[#38bdf8]">
                Degintor
              </span>
            </div>
            <span className="inline-block bg-tertiary text-on-tertiary-fixed px-sm py-px-2 font-label-sm mb-md uppercase tracking-widest">Rejoins la communauté</span>
            <h1 className="font-display-lg text-display-lg leading-tight mb-md">Maîtrise les compétences du <span className="text-secondary">futur.</span></h1>
            <p className="font-body-lg text-on-surface-variant">Propulse ton apprentissage grâce à notre tuteur IA sur-mesure. Génère instantanément tes roadmaps personnalisées, relève les défis de nos quiz interactifs, suis tes progrès en temps réel et débloque des badges exclusifs pour valider ton expertise.</p>
          </motion.div>
        </div>
        <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-primary opacity-5 rounded-full blur-[100px]"></div>
      </div>

      {/* Right Side: Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-md sm:p-xl">
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="w-full max-w-md">
          {/* LOGO DE DROITE (Mobile + Titre) */}
          <div className="flex items-center justify-center lg:justify-start gap-3 mb-lg">
            <img src={logoImg} alt="Degintor Logo" className="h-10 w-auto object-contain" />
            <span className="font-display-md text-2xl font-black uppercase italic tracking-tighter text-[#38bdf8]">
              Degintor
            </span>
          </div>
          <div className="mb-xl text-center lg:text-left">
            <h2 className="font-headline-md text-headline-md mb-xs">Bon retour parmi nous</h2>
            <p className="font-body-md text-on-surface-variant">Connecte-toi à ton compte Degintor</p>
          </div>

          {error && (
            <div className="bg-error-container text-on-error-container p-md mb-lg font-label-sm border border-error/20">
              {error}
            </div>
          )}

          <div className="space-y-md mb-xl">
            <button 
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full flex items-center justify-center gap-md border border-outline-variant py-sm font-label-md hover:bg-surface-variant transition-colors disabled:opacity-50"
            >
              <img src="https://www.gstatic.com/images/branding/product/1x/gsa_512dp.png" className="w-5 h-5" alt="Google" />
              Continue with Google
            </button>
          </div>

          <form 
            className="space-y-lg" 
            onSubmit={handleEmailLogin}
          >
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
              <div className="flex justify-between items-center">
                <label className="font-label-md text-on-surface" htmlFor="password">Mot de passe</label>
                <a className="font-label-sm text-secondary hover:underline" href="#">Mot de passe oublié ?</a>
              </div>
              <input 
                required
                className="w-full bg-surface-container-lowest border border-outline-variant px-md py-sm text-on-surface focus:ring-1 focus:ring-primary outline-none transition-all" 
                id="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••" 
                type="password" 
              />
            </div>
            <button 
              disabled={loading}
              className="w-full bg-primary text-on-primary font-label-md py-md uppercase tracking-wider hover:translate-y-[-2px] transition-transform hard-shadow mt-xl disabled:opacity-50"
            >
              {loading ? 'Connexion en cours...' : 'Se connecter'}
            </button>
          </form>

          <div className="mt-xl pt-lg border-t border-outline-variant text-center">
            <p className="font-body-md text-on-surface-variant">
              Don't have an account? {' '}
              <Link className="text-secondary font-bold hover:underline" to="/register">Sign Up Free</Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
