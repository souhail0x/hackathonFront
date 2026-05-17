import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Progress from './pages/Progress';
import Leaderboard from './pages/Leaderboard';
import UserProfile from './pages/UserProfile';
import MyProfile from './pages/MyProfile';
import MyLearnings from './pages/MyLearnings';
import AIChatbot from './components/AIChatbot';
import Community from './pages/Community';

function AppContent() {
  const { user, loading } = useAuth();
  const [showOnboarding, setShowOnboarding] = useState(false);

  const roadmapTopic = user ? JSON.parse(localStorage.getItem(`user_path_${user.uid}`) || '{}').topic || 'Software Engineering' : 'Software Engineering';

  useEffect(() => {
    if (!loading && user) {
      const hasCompletedOnboarding = localStorage.getItem(`onboarding_completed_${user.uid}`);
      if (!hasCompletedOnboarding) {
        setShowOnboarding(true);
      }
    }
  }, [user, loading]);

  const handleOnboardingComplete = (data) => {
    localStorage.setItem(`onboarding_completed_${user.uid}`, 'true');
    localStorage.setItem(`user_path_${user.uid}`, JSON.stringify(data));
    setShowOnboarding(false);
    // Reload to refresh Dashboard with new AI-generated roadmap
    window.location.reload();
  };

  return (
    <>
      <Routes>
        {/* Auth routes without Layout */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected app routes with Layout */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout>
                <Dashboard />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/learning"
          element={
            <ProtectedRoute>
              <Layout>
                <MyLearnings />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/skills"
          element={
            <ProtectedRoute>
              <Layout>
                <Progress />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/leaderboard"
          element={
            <ProtectedRoute>
              <Layout>
                <Leaderboard topic={roadmapTopic} />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile/:id"
          element={
            <ProtectedRoute>
              <Layout>
                <UserProfile topic={roadmapTopic} />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-profile"
          element={
            <ProtectedRoute>
              <Layout>
                <MyProfile />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/community"
          element={
            <ProtectedRoute>
              <Layout>
                <Community />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/workspaces"
          element={
            <ProtectedRoute>
              <Layout>
                <div className="p-xl text-center">
                  <h1 className="font-headline-md">Workspaces</h1>
                  <p className="text-on-surface-variant">Access your interactive coding environments.</p>
                </div>
              </Layout>
            </ProtectedRoute>
          }
        />
      </Routes>
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
      </Router>
    </AuthProvider>
  );
}

export default App;
