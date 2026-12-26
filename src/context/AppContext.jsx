import React, { createContext, useContext, useState, useCallback } from 'react';
import { IS_DEMO_MODE, demoApiFetch, resetDemoData } from '../demo/demoApi';

const AppContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export function useAppContext() {
  return useContext(AppContext);
}

const API_BASE = '/api';

function getStoredToken() {
  const stored = localStorage.getItem('wds_token');
  if (IS_DEMO_MODE && stored && !stored.startsWith('demo.')) {
    localStorage.removeItem('wds_token');
    localStorage.removeItem('wds_user');
    return null;
  }
  return stored;
}

function getStoredUser() {
  try {
    const raw = localStorage.getItem('wds_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    localStorage.removeItem('wds_user');
    return null;
  }
}

export const AppProvider = ({ children }) => {
  const [token, setToken] = useState(getStoredToken);
  const [user, setUser] = useState(getStoredUser);
  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [projectMembers, setProjectMembers] = useState([]);
  const [tasks, setTasksState] = useState([]);
  const [timelineEvents, setTimelineEvents] = useState([]);
  const [devProfile, setDevProfile] = useState(null);

  // Wrapped setTasks to always deduplicate by ID
  const setTasks = useCallback((newTasks) => {
    setTasksState(prev => {
      const combined = typeof newTasks === 'function' ? newTasks(prev) : newTasks;
      // Deduplicate by ID, keeping the latest one
      const seen = new Set();
      return combined.filter(t => {
        if (seen.has(t.id)) return false;
        seen.add(t.id);
        return true;
      });
    });
  }, []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const activeRole = user?.role || null;

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setProjects([]);
    setActiveProject(null);
    setProjectMembers([]);
    setTasks([]);
    setTimelineEvents([]);
    setDevProfile(null);
    setError(null);
    localStorage.removeItem('wds_token');
    localStorage.removeItem('wds_user');
  }, [setTasks]);

  // Helper for authenticated requests
  const apiFetch = useCallback(async (endpoint, options = {}) => {
    if (IS_DEMO_MODE) {
      try {
        return await demoApiFetch(endpoint, options, token);
      } catch (err) {
        if ((err.status === 401 || err.status === 403) && token && endpoint !== '/auth/login' && endpoint !== '/auth/register' && /token/i.test(err.message || '')) {
          logout();
        }
        throw err;
      }
    }

    const headers = { 'Content-Type': 'application/json', ...options.headers };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
    const rawText = await res.text();
    let data = {};
    if (rawText) {
      try {
        data = JSON.parse(rawText);
      } catch {
        data = {};
      }
    }

    if (!res.ok) {
      if ((res.status === 401 || res.status === 403) && token && endpoint !== '/auth/login' && endpoint !== '/auth/register' && /token/i.test(data.error || '')) {
        logout();
      }
      const fallback = res.status === 502 || res.status === 504
        ? `API server unavailable (${res.status}). Run "npm run dev:all".`
        : `Request failed (${res.status})`;
      throw new Error(data.error || fallback);
    }
    return data;
  }, [token, logout]);

  // === Auth ===
  const login = async (email, password) => {
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem('wds_token', data.token);
      localStorage.setItem('wds_user', JSON.stringify(data.user));
      return data.user;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const register = async (name, email, password, role) => {
    setError(null);
    setLoading(true);
    try {
      const data = await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, role }),
      });
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem('wds_token', data.token);
      localStorage.setItem('wds_user', JSON.stringify(data.user));
      return data.user;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // === Projects ===
  const fetchProjects = useCallback(async () => {
    if (!user) return;
    try {
      const data = await apiFetch('/projects');
      setProjects(data.projects);
      setActiveProject(prev => {
        if (data.projects.length === 0) return null;
        if (prev && data.projects.some(p => p.id === prev.id)) return prev;
        return data.projects[0];
      });
    } catch (err) {
      console.error('Failed to fetch projects:', err);
    }
  }, [apiFetch, user]);

  const selectProject = (project) => {
    setActiveProject(project);
    setTasks([]);
    setTimelineEvents([]);
    setProjectMembers([]);
  };

  const createProject = async (name) => {
    try {
      const data = await apiFetch('/projects', { method: 'POST', body: JSON.stringify({ name }) });
      setProjects(prev => [data.project, ...prev]);
      setActiveProject(data.project);
      setTasks([]);
      setTimelineEvents([]);
      setProjectMembers([]);
      return data.project;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const fetchProjectMembers = useCallback(async () => {
    if (!activeProject) return;
    try {
      const data = await apiFetch(`/projects/${activeProject.id}/members`);
      setProjectMembers(data.members);
    } catch (err) {
      console.error('Failed to fetch members:', err);
    }
  }, [apiFetch, activeProject]);

  const addProjectMember = async (projectId, emails) => {
    try {
      // Support array of emails or single email
      const data = await apiFetch(`/projects/${projectId}/members`, { 
        method: 'POST', 
        body: JSON.stringify({ emails: Array.isArray(emails) ? emails : [emails] }) 
      });
      await fetchProjectMembers();
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const removeProjectMember = async (projectId, userId) => {
    try {
      await apiFetch(`/projects/${projectId}/members/${userId}`, { method: 'DELETE' });
      await fetchProjectMembers();
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // === Tasks ===
  const fetchTasks = useCallback(async () => {
    if (!activeProject) return;
    try {
      const data = await apiFetch(`/tasks?projectId=${activeProject.id}`);
      setTasks(data.tasks);
    } catch (err) {
      console.error('Failed to fetch tasks:', err);
    }
  }, [apiFetch, activeProject, setTasks]);

  const createTask = async (title, tags = []) => {
    if (!activeProject) return;
    setLoading(true);
    try {
      const data = await apiFetch('/tasks', {
        method: 'POST',
        body: JSON.stringify({ title, tags, projectId: activeProject.id }),
      });
      setTasks(prev => [data.task, ...prev]);
      return data.task;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const moveTask = async (taskId, newStatus) => {
    // Optimistic update
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
    setLoading(true);
    try {
      await apiFetch(`/tasks/${taskId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      // Trigger sync of timeline to show the newly translated event instantly
      await fetchTimeline();
    } catch (err) {
      // Revert on error
      await fetchTasks();
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const archiveTask = async (taskId) => {
    // Optimistic update: mark as archived
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'archived' } : t));
    setTimelineEvents(prev => prev.filter(e => e.task_id !== taskId));
    setLoading(true);
    try {
      await apiFetch(`/tasks/${taskId}`, { method: 'DELETE' });
    } catch (err) {
      await fetchTasks();
      await fetchTimeline();
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const permanentDeleteTask = async (taskId) => {
    // Optimistic update: remove completely
    setTasks(prev => prev.filter(t => t.id !== taskId));
    setLoading(true);
    try {
      await apiFetch(`/tasks/${taskId}/permanent`, { method: 'DELETE' });
    } catch (err) {
      await fetchTasks();
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // === Timeline ===
  const fetchTimeline = useCallback(async () => {
    if (!activeProject) return;
    try {
      const data = await apiFetch(`/timeline?projectId=${activeProject.id}`);
      setTimelineEvents(data.events);
    } catch (err) {
      console.error('Failed to fetch timeline:', err);
    }
  }, [apiFetch, activeProject]);

  const addClientFeedback = async (eventId, feedback) => {
    try {
      await apiFetch(`/timeline/${eventId}/feedback`, {
        method: 'PATCH',
        body: JSON.stringify({ feedback })
      });
      // Optionally just re-fetch timeline instead of manual state updates
      await fetchTimeline();
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  // === Developer Profile ===
  const fetchDevProfile = useCallback(async () => {
    if (!user || user.role !== 'dev') return;
    try {
      const data = await apiFetch('/profile/me');
      setDevProfile(data.profile);
    } catch (err) {
      console.error('Failed to fetch dev profile:', err);
    }
  }, [apiFetch, user]);

  const updateDevProfile = async (profileData) => {
    try {
      const data = await apiFetch('/profile/me', {
        method: 'PUT',
        body: JSON.stringify(profileData),
      });
      setDevProfile(data.profile);
      return data.profile;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  };

  const fetchPublicProfile = useCallback(async (userId) => {
    try {
      const data = await apiFetch(`/profile/${userId}`);
      return data.profile;
    } catch (err) {
      console.error('Failed to fetch public profile:', err);
      return null;
    }
  }, [apiFetch]);

  // React to changes
  React.useEffect(() => {
    if (user) {
      fetchProjects();
      if (user.role === 'dev') {
        fetchDevProfile();
      }
    }
  }, [user, fetchProjects, fetchDevProfile]);

  React.useEffect(() => {
    if (activeProject) {
      fetchTasks();
      fetchTimeline();
      fetchProjectMembers();
    }
  }, [activeProject, fetchTasks, fetchTimeline, fetchProjectMembers]);

  const switchDemoRole = useCallback(async () => {
    if (!IS_DEMO_MODE) return;
    const targetRole = user?.role === 'dev' ? 'client' : 'dev';
    const email = targetRole === 'dev' ? 'dev@whatdevsaid.io' : 'client@whatdevsaid.io';
    const password = targetRole === 'dev' ? 'dev123' : 'client123';
    setError(null);
    setLoading(true);
    try {
      const data = await demoApiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setActiveProject(null);
      setTasks([]);
      setTimelineEvents([]);
      setProjectMembers([]);
      setDevProfile(null);
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem('wds_token', data.token);
      localStorage.setItem('wds_user', JSON.stringify(data.user));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.role, setTasks]);

  const resetDemo = useCallback(async () => {
    if (!IS_DEMO_MODE) return;
    resetDemoData();
    const targetRole = user?.role === 'client' ? 'client' : 'dev';
    const email = targetRole === 'dev' ? 'dev@whatdevsaid.io' : 'client@whatdevsaid.io';
    const password = targetRole === 'dev' ? 'dev123' : 'client123';
    setError(null);
    setLoading(true);
    try {
      const data = await demoApiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setActiveProject(null);
      setTasks([]);
      setTimelineEvents([]);
      setProjectMembers([]);
      setDevProfile(null);
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem('wds_token', data.token);
      localStorage.setItem('wds_user', JSON.stringify(data.user));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.role, setTasks]);

  return (
    <AppContext.Provider value={{
      isDemoMode: IS_DEMO_MODE,
      switchDemoRole,
      resetDemo,
      // Auth
      user,
      token,
      activeRole,
      login,
      register,
      logout,
      loading,
      error,
      setError,
      // Projects
      projects,
      activeProject,
      projectMembers,
      selectProject,
      createProject,
      addProjectMember,
      removeProjectMember,
      fetchProjects,
      fetchProjectMembers,
      // Tasks
      tasks,
      fetchTasks,
      createTask,
      moveTask,
      archiveTask,
      permanentDeleteTask,
      // Timeline
      timelineEvents,
      fetchTimeline,
      addClientFeedback,
      // Profile
      devProfile,
      fetchDevProfile,
      updateDevProfile,
      fetchPublicProfile,
    }}>
      {children}
    </AppContext.Provider>
  );
};
