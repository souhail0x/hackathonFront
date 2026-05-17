import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { auth, googleProvider, RecaptchaVerifier, signInWithPhoneNumber, signInWithPopup } from '../firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { authApi } from '../services/api';

const Login = () => {
  const [authMethod, setAuthMethod] = useState('email'); // 'email' or 'phone'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [confirmationResult, setConfirmationResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
      size: 'invisible'
    });
  }, []);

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

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const appVerifier = window.recaptchaVerifier;
      const result = await signInWithPhoneNumber(auth, phone, appVerifier);
      setConfirmationResult(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await confirmationResult.confirm(otp);
      navigate('/');
    } catch (err) {
      setError('Invalid OTP code');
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
            <span className="inline-block bg-tertiary text-on-tertiary-fixed px-sm py-px-2 font-label-sm mb-md uppercase tracking-widest">Join the community</span>
            <h1 className="font-display-lg text-display-lg leading-tight mb-md">Master the skills of the <span className="text-secondary">future.</span></h1>
            <p className="font-body-lg text-on-surface-variant">Over 50 million people have started their coding journey with us. Log in to continue where you left off.</p>
          </motion.div>
        </div>
        <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-primary opacity-5 rounded-full blur-[100px]"></div>
      </div>

      {/* Right Side: Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-md sm:p-xl">
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="w-full max-w-md">
          <div className="mb-xl text-center lg:text-left">
            <h2 className="font-headline-md text-headline-md mb-xs">Welcome Back</h2>
            <p className="font-body-md text-on-surface-variant">Log in to your Codecademy account</p>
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
            
            <div className="flex gap-md">
              <button 
                onClick={() => { setAuthMethod('email'); setConfirmationResult(null); }}
                className={`flex-1 py-xs font-label-sm border-b-2 transition-all ${authMethod === 'email' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant'}`}
              >
                Email
              </button>
              <button 
                onClick={() => setAuthMethod('phone')}
                className={`flex-1 py-xs font-label-sm border-b-2 transition-all ${authMethod === 'phone' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant'}`}
              >
                Phone (OTP)
              </button>
            </div>
          </div>

          <div id="recaptcha-container"></div>

          <AnimatePresence mode="wait">
            {authMethod === 'email' ? (
              <motion.form 
                key="email-form"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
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
                    <label className="font-label-md text-on-surface" htmlFor="password">Password</label>
                    <a className="font-label-sm text-secondary hover:underline" href="#">Forgot?</a>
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
                  {loading ? 'Logging in...' : 'Log In'}
                </button>
              </motion.form>
            ) : (
              <motion.form 
                key="phone-form"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-lg" 
                onSubmit={confirmationResult ? handleVerifyOtp : handleSendOtp}
              >
                {!confirmationResult ? (
                  <div className="space-y-xs">
                    <label className="font-label-md text-on-surface" htmlFor="phone">Phone Number</label>
                    <input 
                      required
                      className="w-full bg-surface-container-lowest border border-outline-variant px-md py-sm text-on-surface focus:ring-1 focus:ring-primary outline-none transition-all" 
                      id="phone" 
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 234 567 8900" 
                      type="tel" 
                    />
                    <p className="font-label-sm text-on-surface-variant italic">Include country code (e.g., +33, +212)</p>
                  </div>
                ) : (
                  <div className="space-y-xs">
                    <label className="font-label-md text-on-surface" htmlFor="otp">Enter OTP</label>
                    <input 
                      required
                      className="w-full bg-surface-container-lowest border border-outline-variant px-md py-sm text-on-surface focus:ring-1 focus:ring-primary outline-none transition-all text-center tracking-[1em]" 
                      id="otp" 
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="000000" 
                      maxLength={6}
                      type="text" 
                    />
                  </div>
                )}
                <button 
                  disabled={loading}
                  className="w-full bg-primary text-on-primary font-label-md py-md uppercase tracking-wider hover:translate-y-[-2px] transition-transform hard-shadow mt-xl disabled:opacity-50"
                >
                  {loading ? 'Please wait...' : (confirmationResult ? 'Verify OTP' : 'Send OTP')}
                </button>
                {confirmationResult && (
                   <button 
                    type="button"
                    onClick={() => setConfirmationResult(null)}
                    className="w-full text-secondary font-label-sm hover:underline"
                  >
                    Change phone number
                  </button>
                )}
              </motion.form>
            )}
          </AnimatePresence>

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
