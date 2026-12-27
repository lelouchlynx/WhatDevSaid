import React, { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowLeftRight, RotateCcw, LogOut, User, Sparkles, Menu, X } from 'lucide-react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAppContext } from './context/AppContext';
import DevDashboard from './components/DevDashboard';
import ClientDashboard from './components/ClientDashboard';
import DevProfileEditor from './components/DevProfileEditor';
import PricingModal from './components/PricingModal';
import { resolveAssetUrl } from './utils/assets';
import './Dashboard.css';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, activeRole, logout, projects, activeProject, projectMembers, selectProject, createProject, addProjectMember, removeProjectMember, isDemoMode, switchDemoRole, resetDemo } = useAppContext();
  const [showNewProject, setShowNewProject] = React.useState(false);
  const [newProjectName, setNewProjectName] = React.useState('');
  const [showManageTeam, setShowManageTeam] = React.useState(false);
  const [inviteEmails, setInviteEmails] = React.useState('');
  const [teamMessage, setTeamMessage] = React.useState(null);
  const [showProfileEditor, setShowProfileEditor] = React.useState(false);
  const [showPricing, setShowPricing] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const headerRef = useRef(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    const handleClickOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [mobileMenuOpen]);

  // If no user is authenticated, redirect to landing
  if (!user) {
    return <Navigate to="/" replace />;
  }

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logout();
    navigate('/');
  };

  const handleSwitchDemoRole = async () => {
    setMobileMenuOpen(false);
    setShowNewProject(false);
    setShowManageTeam(false);
    setShowProfileEditor(false);
    setShowPricing(false);
    await switchDemoRole();
  };

  const handleResetDemo = async () => {
    setMobileMenuOpen(false);
    if (!confirm('Reset demo data back to its initial state?')) return;
    setShowNewProject(false);
    setShowManageTeam(false);
    setShowProfileEditor(false);
    setShowPricing(false);
    await resetDemo();
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    try {
      await createProject(newProjectName);
      setNewProjectName('');
      setShowNewProject(false);
    } catch (err) {
      console.error(err);
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmails.trim() || !activeProject) return;
    setTeamMessage(null);

    // Parse comma-separated emails
    const emailsArray = inviteEmails.split(',').map(e => e.trim()).filter(e => e);

    try {
      const result = await addProjectMember(activeProject.id, emailsArray);
      setInviteEmails('');
      if (result?.notFound?.length) {
        setTeamMessage({ type: 'error', text: `No account found for: ${result.notFound.join(', ')}` });
      } else if (result?.added?.length) {
        setTeamMessage({ type: 'info', text: `Added ${result.added.length} member(s) to the project.` });
      }
      // We don't close the modal immediately so they can see the list update
    } catch (err) {
      setTeamMessage({ type: 'error', text: `Failed to invite: ${err.message}` });
    }
  };

  const handleKick = async (userId) => {
    if (!confirm('Are you sure you want to remove this member?')) return;
    setTeamMessage(null);
    try {
      await removeProjectMember(activeProject.id, userId);
      setTeamMessage({ type: 'info', text: 'Member removed.' });
    } catch (err) {
      setTeamMessage({ type: 'error', text: `Failed to remove: ${err.message}` });
    }
  };

  return (
    <div className={`dashboard-container role-${activeRole}`}>
      {/* Header */}
      <header className="dash-header" ref={headerRef}>
        <div className="header-left">
          <button className="back-btn" onClick={handleLogout} title="Back to Home">
            <ArrowLeft size={16} />
          </button>
          <div className="logo">
            <img src={resolveAssetUrl('/logofinal.png')} alt="WhatDevSaid Logo" className="logo-icon" style={{ height: '36px', width: 'auto' }} /> WhatDevSaid
          </div>
        </div>

        <button
          type="button"
          className="dash-menu-btn"
          onClick={() => setMobileMenuOpen(prev => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-controls="dashboard-header-menu"
          aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <div id="dashboard-header-menu" className={`dash-menu-panel ${mobileMenuOpen ? 'open' : ''}`}>
          {/* Project Selector */}
          <div className="header-project">
            <select
              value={activeProject?.id || ''}
              onChange={(e) => {
                const p = projects.find(proj => proj.id === parseInt(e.target.value));
                if (p) {
                  selectProject(p);
                  setMobileMenuOpen(false);
                }
              }}
              style={{
                padding: 'var(--space-sm) var(--space-md)',
                borderRadius: 'var(--radius-md)',
                background: activeRole === 'dev' ? 'var(--dev-surface-raised)' : 'var(--client-surface-raised)',
                color: activeRole === 'dev' ? 'var(--dev-text)' : 'var(--client-text)',
                border: `1px solid ${activeRole === 'dev' ? 'var(--dev-border)' : 'var(--client-border)'}`,
                outline: 'none',
                fontSize: 'var(--text-sm)',
                fontFamily: 'var(--font-body)'
              }}
            >
              {projects.length === 0 ? (
                <option value="">No Projects Found...</option>
              ) : (
                projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))
              )}
            </select>

            {/* Project Creation is Dev Only */}
            {activeRole === 'dev' && (
              <button
                className="btn-secondary btn-sm"
                onClick={() => setShowNewProject(!showNewProject)}
                style={{ width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, flexShrink: 0 }}
                title="Create New Project"
              >
                +
              </button>
            )}

            {showNewProject && activeRole === 'dev' && (
              <div className="new-project-popover">
                <form onSubmit={handleCreateProject} style={{ display: 'flex', gap: 'var(--space-sm)', flexDirection: 'column' }}>
                  <label style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--dev-text-secondary)' }}>Create New Project</label>
                  <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
                    <input type="text" value={newProjectName} onChange={e => setNewProjectName(e.target.value)} placeholder="Project Name" autoFocus style={{
                      flex: 1, padding: 'var(--space-sm)', borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--dev-border)', background: 'var(--dev-bg)',
                      color: 'var(--dev-text)', fontFamily: 'var(--font-body)', fontSize: 'var(--text-sm)'
                    }} />
                    <button type="submit" className="btn-primary btn-sm">Create</button>
                  </div>
                </form>
              </div>
            )}
          </div>

          <div className="header-right">
            {activeRole === 'dev' && activeProject && (
              <button className="btn-secondary btn-sm" onClick={() => { setMobileMenuOpen(false); setShowManageTeam(true); }}>
                Manage Team
              </button>
            )}

            {activeRole === 'dev' && (
              <button className="btn-secondary btn-sm profile-header-btn" onClick={() => { setMobileMenuOpen(false); setShowProfileEditor(true); }}>
                <User size={14} /> My Profile
              </button>
            )}

            {activeRole === 'dev' && (
              <button className="btn-primary btn-sm" onClick={() => { setMobileMenuOpen(false); setShowPricing(true); }} style={{ gap: 'var(--space-xs)' }}>
                <Sparkles size={13} /> Upgrade Plan
              </button>
            )}

            {isDemoMode && (
              <>
                <button
                  className="btn-secondary btn-sm"
                  onClick={handleSwitchDemoRole}
                  title={`Switch to ${activeRole === 'dev' ? 'Client' : 'Developer'} demo account`}
                >
                  <ArrowLeftRight size={13} /> {activeRole === 'dev' ? 'Client View' : 'Dev View'}
                </button>
                <button
                  className="back-btn dash-reset-btn"
                  onClick={handleResetDemo}
                  title="Reset demo data"
                  aria-label="Reset demo data"
                >
                  <RotateCcw size={14} />
                  <span className="mobile-only-label">Reset Demo</span>
                </button>
              </>
            )}

            <div className="header-user-meta">
              <span className="member-role" style={{
                background: activeRole === 'dev' ? 'oklch(60% 0.16 250 / 0.1)' : 'oklch(60% 0.12 240 / 0.1)',
                color: activeRole === 'dev' ? 'var(--color-brand)' : 'var(--color-info)',
                padding: '2px 8px', borderRadius: 'var(--radius-sm)',
                fontSize: 'var(--text-xs)', fontWeight: 600
              }}>
                {activeRole === 'dev' ? 'Developer' : 'Client'}
              </span>

              <span className="user-name" style={{ fontWeight: 500, fontSize: 'var(--text-sm)' }}>{user.name}</span>
            </div>

            <button className="back-btn dash-signout-btn" onClick={handleLogout}>
              <LogOut size={14} /> Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Render based on authenticated role */}
      <div className="active-view-container">
        {activeRole === 'dev' ? <DevDashboard /> : <ClientDashboard />}
      </div>

      {/* Manage Team Modal */}
      {showManageTeam && activeRole === 'dev' && (
        <div className="modal-overlay" onClick={() => { setShowManageTeam(false); setTeamMessage(null); }}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Team & Members</h3>
              <button className="close-btn" onClick={() => { setShowManageTeam(false); setTeamMessage(null); }}>×</button>
            </div>
            <div className="modal-body">
              {teamMessage && (
                <div style={{
                  padding: 'var(--space-sm) var(--space-md)',
                  marginBottom: 'var(--space-md)',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: 'var(--text-xs)',
                  color: teamMessage.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)',
                  border: `1px solid ${teamMessage.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)'}`,
                  background: teamMessage.type === 'error' ? 'oklch(58% 0.2 25 / 0.1)' : 'oklch(65% 0.18 145 / 0.1)',
                }}>
                  {teamMessage.text}
                </div>
              )}
              <div className="member-list">
                <h4>Current Members ({projectMembers?.length || 0})</h4>
                {projectMembers?.map?.(m => (
                  <div key={m.id} className="member-item">
                    <div className="member-info">
                      <span className="member-name">{m.name}</span>
                      <span className="member-email">{m.email}</span>
                      <span className={`member-role ${m.role === 'dev' ? 'role-dev' : 'role-client'}`}>
                        {m.role === 'dev' ? 'Dev/Owner' : 'Client'}
                      </span>
                    </div>
                    {/* Don't allow kicking the owner, assumed to be the current dev or the first dev */}
                    {activeProject.created_by !== m.id && (
                      <button className="btn-danger btn-sm" onClick={() => handleKick(m.id)}>
                        Remove
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="invite-section">
                <h4>Invite New Members</h4>
                <form onSubmit={handleInvite} className="invite-form">
                  <input
                    type="text"
                    value={inviteEmails}
                    onChange={e => setInviteEmails(e.target.value)}
                    placeholder="Enter emails separated by comma"
                    autoFocus
                  />
                  <button type="submit" className="btn-primary">Invite</button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dev Profile Editor Modal */}
      {showProfileEditor && activeRole === 'dev' && (
        <DevProfileEditor onClose={() => setShowProfileEditor(false)} />
      )}

      {/* Pricing Modal */}
      <PricingModal isOpen={showPricing} onClose={() => setShowPricing(false)} />
    </div>
  );
}
