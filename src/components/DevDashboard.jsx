import React, { useState, useEffect } from 'react';
import { GitCommit, Circle, Clock, CheckCircle2, ArrowRight, ArrowLeft, Plus, X, Trash2, RotateCcw, MoreVertical, GripHorizontal } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { DndContext, useDraggable, useDroppable, closestCorners, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';

const STATUS_FLOW = ['todo', 'in-progress', 'done'];

function Column({ id, title, icon, count, children, colorClass }) {
  const IconComponent = icon;
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div 
      className={`column ${isOver ? 'drag-over' : ''}`} 
      ref={setNodeRef}
      style={{
        outline: isOver ? '2px dashed var(--color-brand)' : 'none',
        outlineOffset: '-2px',
        transition: 'outline 0.2s ease',
      }}
    >
      <div className={`col-header ${colorClass}`}>
        <IconComponent size={12} /> {title} <span className="count">{count}</span>
      </div>
      {children}
    </div>
  );
}

function TaskCard({ task, isActive, onClick, timelineEvent, addClientFeedback, user, onArchive }) {
  const [replyText, setReplyText] = useState('');
  const [isReplying, setIsReplying] = useState(false);

  const feedbacks = timelineEvent?.client_feedback || [];

  // dnd-kit hook
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task.id,
    data: { status: task.status }
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.3 : undefined,
    zIndex: isDragging ? 999 : undefined,
    boxShadow: isDragging ? '0 10px 20px rgba(0,0,0,0.15)' : undefined,
    cursor: isDragging ? 'grabbing' : 'pointer'
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`task-card ${isActive ? 'selected' : ''}`}
      onClick={onClick}
    >
      <div className="task-header-row">
        <div className="task-id">
          <span {...attributes} {...listeners} style={{ cursor: 'grab', display: 'inline-flex', alignItems: 'center', touchAction: 'none' }}>
            <GripHorizontal size={14} style={{ color: 'var(--dev-text-muted)', marginRight: '4px' }} />
          </span>
          {task.task_key}
        </div>
        <div className="task-menu-wrapper" onClick={(e) => e.stopPropagation()}>
          <button 
            className="menu-trigger delete-btn"
            style={{ color: 'var(--color-danger)', marginRight: '4px' }}
            onClick={(e) => {
              e.stopPropagation();
              onArchive(task.id);
            }}
            title="Move to Recycle Bin"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <h3>{task.title}</h3>
      <div className="task-meta">
        {task.tags?.map(m => (
          <span key={m.type} className={`tag ${m.type}`}>{m.label}</span>
        ))}
      </div>

      {task.commit_log?.length > 0 && (
        <div className="commit-log mt-2">
          {task.commit_log.map((log, idx) => (
            <div key={idx} className="log-item">
              <GitCommit size={12} /> <code>{log.msg}</code>
            </div>
          ))}
        </div>
      )}

      {/* Feedback Thread */}
      {timelineEvent && (
        <div className="activity-thread" style={{ marginTop: 'var(--space-md)' }}>
          {feedbacks.map((fb, i) => {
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
          
          {isReplying ? (
            <div className="chat-input-wrapper mt-2">
              <input
                type="text"
                className="chat-input dev-reply-input"
                placeholder="Developer reply..."
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && replyText.trim()) {
                    addClientFeedback(timelineEvent.id, replyText);
                    setReplyText('');
                    setIsReplying(false);
                  }
                }}
                autoFocus
              />
              <div style={{ display: 'flex', gap: 'var(--space-sm)', marginTop: 'var(--space-sm)' }}>
                <button
                  className="btn-primary btn-sm"
                  onClick={() => {
                    if (replyText.trim()) {
                      addClientFeedback(timelineEvent.id, replyText);
                      setReplyText('');
                      setIsReplying(false);
                    }
                  }}
                  disabled={!replyText.trim()}
                >Send</button>
                <button className="btn-secondary btn-sm" onClick={() => setIsReplying(false)}>Cancel</button>
              </div>
            </div>
          ) : (
            <button className="btn-secondary btn-sm mt-2 w-full" onClick={() => setIsReplying(true)}>
              Reply to Client
            </button>
          )}
        </div>
      )}
    </div>
  );
}

const getTimelineEventForTask = (taskId, timelineEvents) => {
  return timelineEvents.find(e => e.task_id === taskId);
};

export default function DevDashboard() {
  const { tasks, fetchTasks, moveTask, createTask, archiveTask, permanentDeleteTask, loading, timelineEvents, fetchTimeline, addClientFeedback, user } = useAppContext();
  const [activeTask, setActiveTask] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTag, setNewTag] = useState('');
  const [showBin, setShowBin] = useState(false);

  // Poll for live updates from client
  useEffect(() => {
    if (!user) return;
    const interval = setInterval(() => {
      fetchTasks();
      fetchTimeline();
    }, 5000);
    return () => clearInterval(interval);
  }, [user, fetchTasks, fetchTimeline]);

  // dnd-kit setup
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // Require 8px movement before drag starts, allows button clicks
      },
    })
  );

  const handleDragEnd = (event) => {
    const { active, over } = event;
    
    if (!over) return;
    
    const taskId = active.id;
    const newStatus = over.id;
    const currentStatus = active.data.current?.status;
    
    // Only move if status actually changed
    if (newStatus !== currentStatus && STATUS_FLOW.includes(newStatus)) {
      moveTask(taskId, newStatus);
    }
  };

  // Derived states
  const bin = tasks.filter(t => t.status === 'archived');
  const todos = tasks.filter(t => t.status === 'todo');
  const inProgress = tasks.filter(t => t.status === 'in-progress');
  const done = tasks.filter(t => t.status === 'done');

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const tags = newTag.trim()
      ? [{ type: newTag.toLowerCase(), label: newTag }]
      : [];

    try {
      await createTask(newTitle, tags);
      setNewTitle('');
      setNewTag('');
      setShowCreate(false);
    } catch (err) {
      console.error(err);
    }
  };

  const handleArchive = async (taskId) => {
    await archiveTask(taskId);
  };

  const handleRestore = async (taskId) => {
    await moveTask(taskId, 'todo');
  };

  const handlePermanentDelete = (taskId) => {
    permanentDeleteTask(taskId);
  };

  const emptyBin = async () => {
    if (!confirm('Are you sure you want to permanently delete all archived tasks?')) return;
    for (const task of bin) {
      await permanentDeleteTask(task.id);
    }
  };

  return (
    <div className="dev-pane full-width">
      <div className="pane-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2>Developer Kanban</h2>
          <p>Manage your tasks</p>
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
          <button
            className={`btn-secondary btn-sm ${showBin ? 'active-bin-btn' : ''}`}
            onClick={() => setShowBin(!showBin)}
            style={{ flexShrink: 0, color: 'var(--dev-text-secondary)', borderColor: 'var(--dev-border)', position: 'relative' }}
          >
            <Trash2 size={14} />
            Bin{bin.length > 0 && ` (${bin.length})`}
          </button>
          <button
            className="btn-secondary btn-sm"
            onClick={() => alert("Mock: Slack integration configured! Updates will sync automatically.")}
            style={{ flexShrink: 0, color: 'var(--dev-text-secondary)', borderColor: 'var(--dev-border)' }}
          >
            Connect Slack
          </button>
          <button
            className="btn-primary btn-sm"
            onClick={() => setShowCreate(!showCreate)}
            style={{ flexShrink: 0 }}
          >
            {showCreate ? <X size={14} /> : <Plus size={14} />}
            {showCreate ? 'Cancel' : 'New Task'}
          </button>
        </div>
      </div>

      {/* Create Task Form */}
      {showCreate && (
        <div style={{
          background: 'var(--dev-surface)', padding: 'var(--space-lg)',
          border: '1px solid var(--dev-border)', borderRadius: 'var(--radius-md)',
          marginBottom: 'var(--space-2xl)'
        }}>
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
            <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
              <input
                type="text"
                placeholder="e.g. Implement Stripe webhook handler for payment events"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                autoFocus
                style={{
                  flex: 2, padding: 'var(--space-md)', borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--dev-border)', background: 'var(--dev-bg)',
                  color: 'var(--dev-text)', fontFamily: 'var(--font-body)', fontSize: 'var(--text-sm)'
                }}
              />
              <input
                type="text"
                placeholder="Tag (e.g. Backend)"
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                style={{
                  flex: 1, padding: 'var(--space-md)', borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--dev-border)', background: 'var(--dev-bg)',
                  color: 'var(--dev-text)', fontFamily: 'var(--font-body)', fontSize: 'var(--text-sm)'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: 'var(--space-sm)', flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--dev-text-muted)', fontFamily: 'var(--font-mono)' }}>Quick Add:</span>
              {[
                { label: 'Fix Auth Loop', title: 'Fix infinite rendering loop in Dashboard on auth expiry', tag: 'Frontend' },
                { label: 'Redis Migration', title: 'Migrate user sessions to Redis cache for speed', tag: 'Backend' },
                { label: 'Rate Limits', title: 'Setup rate limiting for the external public API', tag: 'Security' },
              ].map(item => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => { setNewTitle(item.title); setNewTag(item.tag); }}
                  style={{
                    fontSize: 'var(--text-xs)', padding: '2px var(--space-sm)',
                    borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                    background: 'oklch(99% 0 0 / 0.05)', color: 'var(--dev-text-secondary)',
                    border: '1px solid var(--dev-border)',
                    fontFamily: 'var(--font-mono)'
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn-primary btn-sm" disabled={loading || !newTitle.trim()}>
                {loading ? 'Creating...' : 'Create Task'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Recycle Bin Panel */}
      {showBin && (
        <div className="recycle-bin-panel">
          <div className="bin-header">
            <Trash2 size={14} />
            <span>Recycle Bin</span>
            {bin.length > 0 && (
              <button
                className="btn-secondary btn-sm"
                style={{ marginLeft: 'auto', fontSize: 'var(--text-xs)' }}
                onClick={emptyBin}
              >
                Empty Bin
              </button>
            )}
          </div>
          {bin.length === 0 ? (
            <p className="bin-empty">No archived tasks</p>
          ) : (
            <div className="bin-items">
              {bin.map(task => (
                <div key={task.id} className="bin-item">
                  <div style={{ flex: 1 }}>
                    <span className="bin-item-key">{task.task_key}</span>
                    <span className="bin-item-title">{task.title}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
                    <button
                      className="btn-action"
                      onClick={() => handleRestore(task.id)}
                      title="Restore task"
                    >
                      <RotateCcw size={12} /> Restore
                    </button>
                    <button
                      className="btn-action btn-action-danger"
                      onClick={() => handlePermanentDelete(task.id)}
                      title="Delete permanently"
                    >
                      <X size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Kanban Board */}
      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragEnd={handleDragEnd}>
        <div className="board">
          <Column id="todo" title="To Do" icon={Circle} count={todos.length} colorClass="text-brand">
            {todos.map(task => (
              <TaskCard
                key={task.id}
                task={task}
                isActive={activeTask === task.id}
                onClick={() => setActiveTask(task.id)}
                timelineEvent={getTimelineEventForTask(task.id, timelineEvents)}
                addClientFeedback={addClientFeedback}
                user={user}
                onArchive={handleArchive}
              />
            ))}
          </Column>

          <Column id="in-progress" title="In Progress" icon={Clock} count={inProgress.length} colorClass="text-amber">
            {inProgress.map(task => (
              <TaskCard
                key={task.id}
                task={task}
                isActive={activeTask === task.id}
                onClick={() => setActiveTask(task.id)}
                timelineEvent={getTimelineEventForTask(task.id, timelineEvents)}
                addClientFeedback={addClientFeedback}
                user={user}
                onArchive={handleArchive}
              />
            ))}
          </Column>

          <Column id="done" title="Done" icon={CheckCircle2} count={done.length} colorClass="text-success">
            {done.map(task => (
              <TaskCard
                key={task.id}
                task={task}
                isActive={activeTask === task.id}
                onClick={() => setActiveTask(task.id)}
                timelineEvent={getTimelineEventForTask(task.id, timelineEvents)}
                addClientFeedback={addClientFeedback}
                user={user}
                onArchive={handleArchive}
              />
            ))}
          </Column>
        </div>
      </DndContext>
    </div>
  );
}
