import { Router } from 'express';
import db from '../db.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();

// GET /api/projects
router.get('/', authenticateToken, (req, res) => {
  // Get all projects the user is a member of
  const projects = db.prepare(`
    SELECT p.* 
    FROM projects p
    JOIN project_members pm ON p.id = pm.project_id
    WHERE pm.user_id = ?
    ORDER BY p.created_at DESC
  `).all(req.user.id);
  
  res.json({ projects });
});

// POST /api/projects (Devs only)
router.post('/', authenticateToken, requireRole('dev'), (req, res) => {
  const { name } = req.body;
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  if (!trimmedName) return res.status(400).json({ error: 'Project name is required' });

  const result = db.prepare('INSERT INTO projects (name, created_by) VALUES (?, ?)').run(trimmedName, req.user.id);
  const projectId = result.lastInsertRowid;
  
  // Add creator as member
  db.prepare('INSERT INTO project_members (project_id, user_id) VALUES (?, ?)').run(projectId, req.user.id);

  const project = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId);
  res.status(201).json({ project });
});

// GET /api/projects/:id/members (Any project member)
router.get('/:id/members', authenticateToken, (req, res) => {
  const projectId = parseInt(req.params.id, 10);
  if (!Number.isInteger(projectId) || projectId <= 0) {
    return res.status(400).json({ error: 'Invalid project ID' });
  }

  // Ensure user is part of this project
  const membership = db.prepare('SELECT * FROM project_members WHERE project_id = ? AND user_id = ?').get(projectId, req.user.id);
  if (!membership) {
    return res.status(403).json({ error: 'You are not a member of this project' });
  }

  const members = db.prepare(`
    SELECT u.id, u.name, u.email, u.role
    FROM users u
    JOIN project_members pm ON u.id = pm.user_id
    WHERE pm.project_id = ?
  `).all(projectId);

  res.json({ members });
});

// POST /api/projects/:id/members (Devs only can add members)
router.post('/:id/members', authenticateToken, requireRole('dev'), (req, res) => {
  const projectId = parseInt(req.params.id, 10);
  if (!Number.isInteger(projectId) || projectId <= 0) {
    return res.status(400).json({ error: 'Invalid project ID' });
  }
  const { emails, email } = req.body;

  // Support single email or array of emails
  const rawEmails = Array.isArray(emails) ? emails : (email ? [email] : []);
  const emailsToInvite = [...new Set(rawEmails.map(e => String(e).trim().toLowerCase()).filter(Boolean))];

  if (!emailsToInvite.length) {
    return res.status(400).json({ error: 'At least one email is required' });
  }

  // Ensure dev is part of this project
  const membership = db.prepare('SELECT * FROM project_members WHERE project_id = ? AND user_id = ?').get(projectId, req.user.id);
  if (!membership) {
    return res.status(403).json({ error: 'You are not a member of this project' });
  }

  const addedUsers = [];
  const notFound = [];

  const insertMember = db.prepare('INSERT OR IGNORE INTO project_members (project_id, user_id) VALUES (?, ?)');
  const findUser = db.prepare('SELECT id, name, email FROM users WHERE lower(email) = ?');

  // Insert in bulk using transaction
  db.transaction(() => {
    for (const e of emailsToInvite) {
      const user = findUser.get(e);
      if (user) {
        insertMember.run(projectId, user.id);
        addedUsers.push(user);
      } else {
        notFound.push(e);
      }
    }
  })();

  res.json({ 
    message: addedUsers.length > 0 ? 'Members processed' : 'No new members added', 
    added: addedUsers,
    notFound 
  });
});

// DELETE /api/projects/:id/members/:userId (Devs only can remove members)
router.delete('/:id/members/:userId', authenticateToken, requireRole('dev'), (req, res) => {
  const projectId = parseInt(req.params.id, 10);
  const targetUserId = parseInt(req.params.userId, 10);
  if (!Number.isInteger(projectId) || projectId <= 0 || !Number.isInteger(targetUserId) || targetUserId <= 0) {
    return res.status(400).json({ error: 'Invalid project or user ID' });
  }

  // Ensure dev is part of this project
  const membership = db.prepare('SELECT * FROM project_members WHERE project_id = ? AND user_id = ?').get(projectId, req.user.id);
  if (!membership) {
    return res.status(403).json({ error: 'You are not a member of this project' });
  }

  // Ensure dev is not removing the project owner
  const project = db.prepare('SELECT created_by FROM projects WHERE id = ?').get(projectId);
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }
  if (project.created_by === targetUserId) {
    return res.status(403).json({ error: 'Cannot remove the project owner' });
  }

  db.prepare('DELETE FROM project_members WHERE project_id = ? AND user_id = ?').run(projectId, targetUserId);
  res.json({ message: 'Member removed successfully' });
});

export default router;
