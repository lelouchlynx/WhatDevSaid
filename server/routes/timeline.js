import { Router } from 'express';
import db from '../db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

// GET /api/timeline — Get timeline events for user's project
router.get('/', authenticateToken, (req, res) => {
  const projectId = req.query.projectId;
  if (!projectId) return res.status(400).json({ error: 'projectId is required' });

  const membership = db.prepare('SELECT project_id FROM project_members WHERE user_id = ? AND project_id = ?').get(req.user.id, projectId);
  if (!membership) {
    return res.status(403).json({ error: 'You do not have access to this project' });
  }

  const events = db.prepare(
    "SELECT * FROM timeline_events WHERE project_id = ? AND status != 'archived' ORDER BY created_at DESC"
  ).all(projectId);

  // Add relative time labels
  const now = Date.now();
  const enriched = events.map(e => {
    const created = new Date(e.created_at + 'Z').getTime();
    const diffMs = now - created;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHr = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHr / 24);

    let time;
    if (diffMin < 1) time = 'Just Now';
    else if (diffMin < 60) time = `${diffMin}m ago`;
    else if (diffHr < 24) time = `${diffHr}h ago`;
    else if (diffDay === 1) time = 'Yesterday';
    else time = `${diffDay} days ago`;

    let parsedFeedback = [];
    try {
      if (e.client_feedback) {
        parsedFeedback = e.client_feedback.startsWith('[') ? JSON.parse(e.client_feedback) : [{ userName: 'Client', text: e.client_feedback }];
      }
    } catch {
      parsedFeedback = [{ userName: 'Client', text: e.client_feedback }];
    }

    return { ...e, time, client_feedback: parsedFeedback };
  });

  res.json({ events: enriched });
});

// PATCH /api/timeline/:id/feedback — Add client feedback to a timeline event
router.patch('/:id/feedback', authenticateToken, (req, res) => {
  const eventId = parseInt(req.params.id, 10);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return res.status(400).json({ error: 'Invalid event ID' });
  }
  const { feedback } = req.body;
  const trimmedFeedback = typeof feedback === 'string' ? feedback.trim() : '';

  if (!trimmedFeedback) return res.status(400).json({ error: 'feedback is required' });

  // verify the event exists and user has access to its project
  const event = db.prepare('SELECT * FROM timeline_events WHERE id = ?').get(eventId);
  if (!event) return res.status(404).json({ error: 'Event not found' });

  const membership = db.prepare('SELECT project_id FROM project_members WHERE user_id = ? AND project_id = ?').get(req.user.id, event.project_id);
  if (!membership) {
    return res.status(403).json({ error: 'You do not have access to this project' });
  }

  // Support appending to a JSON array for feedback
  let parsedFeedback = [];
  try {
    if (event.client_feedback) {
      parsedFeedback = event.client_feedback.startsWith('[') ? JSON.parse(event.client_feedback) : [{ userName: 'Client', text: event.client_feedback }];
    }
  } catch {
    parsedFeedback = [{ userName: 'Client', text: event.client_feedback }];
  }

  parsedFeedback.push({
    userId: req.user.id,
    userName: req.user.name,
    text: trimmedFeedback,
    createdAt: new Date().toISOString()
  });

  db.prepare('UPDATE timeline_events SET client_feedback = ? WHERE id = ?').run(JSON.stringify(parsedFeedback), eventId);
  const updated = db.prepare('SELECT * FROM timeline_events WHERE id = ?').get(eventId);
  
  res.json({ event: { ...updated, client_feedback: parsedFeedback } });
});

export default router;
