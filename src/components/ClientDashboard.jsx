import React, { useEffect, useState } from 'react';
import { CheckCircle2, MessageSquare, Loader2, Clock, Activity, CheckSquare, Circle, Users } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import DecryptionText from './DecryptionText';
import DevProfileCard from './DevProfileCard';

export default function ClientDashboard() {
  const { timelineEvents, fetchTimeline, fetchTasks, addClientFeedback, user, activeProject, tasks, projectMembers, fetchProjectMembers } = useAppContext();
  const [feedbackInputs, setFeedbackInputs] = useState({});
  const [activeFeedbackEvent, setActiveFeedbackEvent] = useState(null);
  const [viewingProfileUserId, setViewingProfileUserId] = useState(null);

  useEffect(() => {
    fetchTimeline();
    fetchTasks();
    fetchProjectMembers();
    // Poll for updates every 5 seconds
    const interval = setInterval(() => {
      fetchTimeline();
      fetchTasks();
    }, 5000);
    return () => clearInterval(interval);
  }, [fetchTimeline, fetchTasks, fetchProjectMembers]);

  // Filter to only show dev members in the team strip
  const devMembers = (projectMembers || []).filter(m => m.role === 'dev');

  // Calculate Project Health Metrics (exclude archived tasks)
  const activeTasks = (tasks || []).filter(t => t.status !== 'archived');
  const totalTasks = activeTasks.length;
  const doneTasks = activeTasks.filter(t => t.status === 'done').length;
  const inProgressTasks = activeTasks.filter(t => t.status === 'in-progress').length;
  const progressPercent = totalTasks === 0 ? 0 : Math.round((doneTasks / totalTasks) * 100);
  
  // Tasks moved to done in recent timeline events roughly equals "velocity"
  const recentEvents = timelineEvents?.slice(0, 5) || [];
  const velocity = recentEvents.filter(e => e.status === 'done').length;

  return (
    <div className="client-pane full-width">
      <div className="pane-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2>{activeProject?.name || 'Project'} Pipeline</h2>
          <p>A non-technical view of your project's progress.</p>
        </div>
        
        {/* Developer Profiles moved to header */}
        {devMembers.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 'var(--space-sm)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-sm)', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--client-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em', fontFamily: 'var(--font-mono)' }}>
              <Users size={14} />
              <span>{devMembers.length === 1 ? 'Your Developer' : 'Your Developers'}</span>
            </div>
            <div className="team-strip-members" style={{ justifyContent: 'flex-end' }}>
              {devMembers.map(member => (
                <button
                  key={member.id}
                  className="team-member-chip"
                  style={{ background: 'var(--client-surface)' }}
                  onClick={() => setViewingProfileUserId(member.id)}
                  title={`View ${member.name}'s profile`}
                >
                  <div className="team-member-avatar">
                    {member.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="team-member-name">{member.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="project-health-header">
        <div className="health-card progress-card">
          <div className="health-label">Total Completion</div>
          <div className="health-val-row">
            <div className="health-val">{progressPercent}%</div>
            <div className="health-stat">{doneTasks} of {totalTasks} tasks</div>
          </div>
          <div className="health-bar-bg">
            <div className="health-bar-fill" style={{ width: `${progressPercent}%` }}></div>
          </div>
        </div>

        <div className="health-card">
          <div className="health-icon text-brand"><Activity size={24} /></div>
          <div>
            <div className="health-val">{velocity}</div>
            <div className="health-label">Recent Completions</div>
          </div>
        </div>

        <div className="health-card">
          <div className="health-icon text-amber"><CheckSquare size={24} /></div>
          <div>
            <div className="health-val">{inProgressTasks}</div>
            <div className="health-label">Tasks In Progress</div>
          </div>
        </div>
      </div>



      {/* Empty state that teaches, not just "nothing here" */}
      {timelineEvents.length === 0 && (
        <div style={{
          textAlign: 'center', padding: 'var(--space-5xl) var(--space-xl)',
          maxWidth: '42ch', margin: '0 auto'
        }}>
          <Clock size={32} style={{ color: 'var(--client-text-muted)', marginBottom: 'var(--space-lg)' }} />
          <h3 style={{ marginBottom: 'var(--space-md)', color: 'var(--client-text)' }}>No updates yet</h3>
          <p style={{ color: 'var(--client-text-secondary)', lineHeight: '1.6', fontSize: 'var(--text-sm)' }}>
            When your development team completes tasks, their progress will appear here as a timeline — translated from technical language into updates you can actually understand.
          </p>
        </div>
      )}

      <div className="timeline">
        {timelineEvents.map((event, idx) => (
          <div key={event.id} className={`timeline-item ${idx === 0 ? 'active' : ''}`}>
            <div className={`timeline-icon ${event.status === 'done' ? 'bg-success' : event.status === 'todo' ? 'bg-client' : 'bg-amber'}`}>
              {event.status === 'done' ? <CheckCircle2 size={16} /> : event.status === 'todo' ? <Circle size={16} /> : <Loader2 size={16} className="spin-icon" />}
            </div>
            <div className="timeline-content">
              <div className="tl-time">{event.time}</div>
              <div className="tl-box">
                <div className="tl-header">
                  <h4>{event.title}</h4>
                  <span className={`status-badge ${event.status}`}>
                    {event.status === 'done' ? 'Complete' : event.status === 'todo' ? 'Upcoming' : 'In Progress'}
                  </span>
                </div>
                {event.status === 'done' ? (
                  <DecryptionText rawText={event.raw_content} translatedText={event.content} />
                ) : (
                  <p>{event.content}</p>
                )}

                {/* Contextual Activity Thread */}
                {Array.isArray(event.client_feedback) && event.client_feedback.length > 0 && (
                  <div className="activity-thread">
                    {event.client_feedback.map((fb, i) => {
                      const isMe = fb.userId === user?.id;
                      return (
                        <div key={i} className={`thread-message ${isMe ? 'msg-out' : 'msg-in'}`}>
                          {!isMe && <div className="msg-avatar">{(fb.userName || 'C').charAt(0)}</div>}
                          <div className="msg-bubble">
                            {!isMe && <div className="msg-author">{fb.userName}</div>}
                            <div className="msg-text">{fb.text}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="tl-actions">
                  {activeFeedbackEvent === event.id ? (
                    <div className="chat-input-wrapper">
                      <input
                        type="text"
                        className="chat-input"
                        placeholder="Type a message..."
                        value={feedbackInputs[event.id] || ''}
                        onChange={(e) => setFeedbackInputs(prev => ({ ...prev, [event.id]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && feedbackInputs[event.id]) {
                            addClientFeedback(event.id, feedbackInputs[event.id]);
                            setActiveFeedbackEvent(null);
                            setFeedbackInputs(prev => ({ ...prev, [event.id]: '' }));
                          }
                        }}
                        autoFocus
                      />
                      <button
                        className="btn-primary btn-sm send-btn"
                        disabled={!feedbackInputs[event.id]?.trim()}
                        onClick={() => {
                          if (feedbackInputs[event.id]) {
                            addClientFeedback(event.id, feedbackInputs[event.id]);
                            setActiveFeedbackEvent(null);
                            setFeedbackInputs(prev => ({ ...prev, [event.id]: '' }));
                          }
                        }}
                      >Send</button>
                      <button className="btn-secondary btn-sm" onClick={() => setActiveFeedbackEvent(null)}>Cancel</button>
                    </div>
                  ) : (
                    <button className="btn-secondary btn-sm" onClick={() => setActiveFeedbackEvent(event.id)}>
                      <MessageSquare size={14} /> Reply
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Developer Profile Card Modal */}
      {viewingProfileUserId && (
        <DevProfileCard
          userId={viewingProfileUserId}
          onClose={() => setViewingProfileUserId(null)}
        />
      )}
    </div>
  );
}
