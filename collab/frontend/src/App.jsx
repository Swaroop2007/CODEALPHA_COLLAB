import React, { useEffect, useState, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { NotifProvider } from './contexts/NotifContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import ProjectsPage from './pages/ProjectsPage';
import BoardPage from './pages/BoardPage';
import MembersPage from './pages/MembersPage';
import api from './services/api';
import './styles/global.css';

function AppRoutes() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);

  const fetchProjects = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.get('/projects');
      setProjects(res.data.projects);
    } catch {}
  }, [user]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const handleProjectCreated = (project) => {
    setProjects(prev => [project, ...prev]);
  };

  const handleProjectsChange = () => {
    fetchProjects();
  };

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <AuthPage />} />
      <Route path="/" element={
        <ProtectedRoute>
          <AppLayout projects={projects} onProjectCreated={handleProjectCreated} />
        </ProtectedRoute>
      }>
        <Route index element={<Dashboard projects={projects} />} />
        <Route path="projects" element={<ProjectsPage projects={projects} onProjectCreated={handleProjectCreated} />} />
        <Route path="projects/:projectId" element={<BoardPage projects={projects} onProjectsChange={handleProjectsChange} />} />
        <Route path="members" element={<MembersPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NotifProvider>
          <AppRoutes />
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: { borderRadius: 'var(--radius)', border: '1px solid var(--border)', fontSize: 13 },
              success: { iconTheme: { primary: '#3B6D11', secondary: '#fff' } },
              error: { iconTheme: { primary: '#A32D2D', secondary: '#fff' } },
            }}
          />
        </NotifProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
