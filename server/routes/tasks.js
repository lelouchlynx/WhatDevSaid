import { Router } from 'express';
import db from '../db.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';
import { translateForClient, generateClientTitle } from '../services/translator.js';

const router = Router();

function safeParseArray(value) {
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

router.get('/', authenticateToken, (req, res) => {
  const projectId = req.query.projectId;
  if (!projectId) return res.status(400).json({ error: 'projectId query parameter is required' });

  // Verify access
  const membership = db.prepare('SELECT project_id FROM project_members WHERE user_id = ? AND project_id = ?').get(req.user.id, projectId);
  if (!membership) {
    return res.status(403).json({ error: 'You do not have access to this project' });
  }

  const tasks = db.prepare('SELECT * FROM tasks WHERE project_id = ? ORDER BY created_at DESC').all(projectId);
  
  // Parse JSON fields
  const parsed = tasks.map(t => ({
    ...t,
    tags: safeParseArray(t.tags),
    commit_log: safeParseArray(t.commit_log),
  }));

  res.json({ tasks: parsed });
});

// POST /api/tasks — Create a new task (dev only)
router.post('/', authenticateToken, requireRole('dev'), async (req, res) => {
  const { title, tags, projectId } = req.body;

  const trimmedTitle = typeof title === 'string' ? title.trim() : '';
  if (!trimmedTitle) {
    return res.status(400).json({ error: 'Task title is required' });
  }
  if (!projectId) {
    return res.status(400).json({ error: 'projectId is required' });
  }

  const membership = db.prepare('SELECT project_id FROM project_members WHERE user_id = ? AND project_id = ?').get(req.user.id, projectId);
  if (!membership) {
    return res.status(403).json({ error: 'You do not have access to this project' });
  }

  // Generate a globally unique task key
  const max = db.prepare('SELECT MAX(id) as m FROM tasks').get();
  const taskKey = `WDS-${String((max.m || 0) + 1).padStart(3, '0')}`;

  try {
    const result = db.prepare(
      'INSERT INTO tasks (project_id, task_key, title, status, tags) VALUES (?, ?, ?, ?, ?)'
    ).run(projectId, taskKey, trimmedTitle, 'todo', JSON.stringify(Array.isArray(tags) ? tags : []));

    const taskId = result.lastInsertRowid;
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);

    // AI Translation before returning
    try {
      console.log(`🌉 Translating new task "${trimmedTitle}"`);
      const [clientTitle, clientContent] = await Promise.all([
        generateClientTitle(trimmedTitle),
        translateForClient(trimmedTitle, 'todo')
      ]);
      db.prepare(
        'INSERT INTO timeline_events (task_id, project_id, title, content, status, raw_content) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(taskId, projectId, clientTitle, clientContent, 'todo', trimmedTitle);
    } catch (err) {
      console.error('Initial translation error:', err.message);
    }

    res.status(201).json({
      task: {
        ...task,
        tags: safeParseArray(task.tags),
        commit_log: safeParseArray(task.commit_log),
      }
    });

  } catch (err) {
    console.error('Error creating task:', err);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// PATCH /api/tasks/:id/status — Move task status + trigger AI translation
router.patch('/:id/status', authenticateToken, requireRole('dev'), async (req, res) => {
  const { status } = req.body;
  const taskId = parseInt(req.params.id, 10);

  if (!Number.isInteger(taskId) || taskId <= 0) {
    return res.status(400).json({ error: 'Invalid task ID' });
  }

  if (!['todo', 'in-progress', 'done', 'archived'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status. Must be: todo, in-progress, done, archived' });
  }

  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  const membership = db.prepare('SELECT project_id FROM project_members WHERE user_id = ? AND project_id = ?').get(req.user.id, task.project_id);
  if (!membership) {
    return res.status(403).json({ error: 'You do not have access to this project' });
  }

  // Update task status
  db.prepare('UPDATE tasks SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(status, taskId);

  // === AI Translation ===
  // Only translate for active statuses, skip for 'archived'
  if (status === 'archived') {
    db.prepare('UPDATE timeline_events SET status = ? WHERE task_id = ?').run('archived', taskId);
  } else {
    try {
      console.log(`🌉 Translating task "${task.title}" → status: ${status}`);
      
      const [clientTitle, clientContent] = await Promise.all([
        generateClientTitle(task.title),
        translateForClient(task.title, status),
      ]);

      const existingEvent = db.prepare('SELECT id FROM timeline_events WHERE task_id = ?').get(taskId);

      if (existingEvent) {
        db.prepare(
          'UPDATE timeline_events SET title = ?, content = ?, status = ?, raw_content = ?, created_at = CURRENT_TIMESTAMP WHERE id = ?'
        ).run(clientTitle, clientContent, status, task.title, existingEvent.id);
      } else {
        db.prepare(
          'INSERT INTO timeline_events (task_id, project_id, title, content, status, raw_content) VALUES (?, ?, ?, ?, ?, ?)'
        ).run(taskId, task.project_id, clientTitle, clientContent, status, task.title);
      }

      console.log(`✅ Translation complete: "${clientTitle}"`);
    } catch (err) {
      console.error('Translation error (non-blocking):', err.message);
    }
  }

  const updatedTask = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
  res.json({
    task: {
      ...updatedTask,
      tags: safeParseArray(updatedTask.tags),
      commit_log: safeParseArray(updatedTask.commit_log),
    }
  });
});

// DELETE /api/tasks/:id/permanent — Permanently delete task
router.delete('/:id/permanent', authenticateToken, requireRole('dev'), (req, res) => {
  const taskId = parseInt(req.params.id, 10);
  if (!Number.isInteger(taskId) || taskId <= 0) {
    return res.status(400).json({ error: 'Invalid task ID' });
  }
  const task = db.prepare('SELECT project_id FROM tasks WHERE id = ?').get(taskId);
  
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  const membership = db.prepare('SELECT project_id FROM project_members WHERE user_id = ? AND project_id = ?').get(req.user.id, task.project_id);
  if (!membership) {
    return res.status(403).json({ error: 'You do not have access to this project' });
  }

  db.transaction(() => {
    db.prepare('DELETE FROM timeline_events WHERE task_id = ?').run(taskId);
    db.prepare('DELETE FROM tasks WHERE id = ?').run(taskId);
  })();

  res.json({ success: true });
});

// DELETE /api/tasks/:id — Archive task (move to bin)
router.delete('/:id', authenticateToken, requireRole('dev'), (req, res) => {
  const taskId = parseInt(req.params.id, 10);
  if (!Number.isInteger(taskId) || taskId <= 0) {
    return res.status(400).json({ error: 'Invalid task ID' });
  }
  const task = db.prepare('SELECT project_id FROM tasks WHERE id = ?').get(taskId);
  
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }

  const membership = db.prepare('SELECT project_id FROM project_members WHERE user_id = ? AND project_id = ?').get(req.user.id, task.project_id);
  if (!membership) {
    return res.status(403).json({ error: 'You do not have access to this project' });
  }

  try {
    // Move to archived instead of deleting from DB and cascade to timeline
    db.transaction(() => {
      db.prepare('UPDATE tasks SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run('archived', taskId);
      db.prepare('UPDATE timeline_events SET status = ? WHERE task_id = ?').run('archived', taskId);
    })();
    res.json({ success: true, status: 'archived' });
  } catch (err) {
    console.error("Archive DB Error:", err);
    res.status(500).json({ error: err.message });
  }
});

export default router;
