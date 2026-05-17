import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth } from '../firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        // Enforce parsing backend token even if Firebase user is present
        // to display exact first name & last name synchronized from database session
        const token = localStorage.getItem('auth_token');
        if (token) {
          try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            currentUser.dbId = payload.userId || payload.id;
            // Only overwrite if Firebase didn't provide a displayName
            if (!currentUser.displayName && payload.prenom && payload.nom) {
              currentUser.displayName = `${payload.prenom} ${payload.nom}`;
            }
          } catch (e) {}
        }
        setUser(currentUser);
      } else {
        // Check for backend token if Firebase user is absent
        const token = localStorage.getItem('auth_token');
        if (token) {
          try {
            const payload = JSON.parse(atob(token.split('.')[1]));
            setUser({
              uid: payload.userId || payload.id || payload.sub,
              email: payload.email || payload.sub,
              displayName: payload.nom ? `${payload.prenom} ${payload.nom}` : (payload.sub || 'User'),
              isBackendOnly: true
            });
          } catch (e) {
            setUser(null);
          }
        } else {
          setUser(null);
        }
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const logout = () => {
    localStorage.removeItem('auth_token');
    signOut(auth).then(() => setUser(null)).catch(() => setUser(null));
  };

  return (
    <AuthContext.Provider value={{ user, loading, logout }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
