import { Router } from 'express';
import db from '../db.js';
import { authenticateToken, requireRole } from '../middleware/auth.js';

const router = Router();

function isSafeUrl(value) {
  if (!value) return true;
  if (typeof value !== 'string') return false;
  if (value.startsWith('/') && !value.startsWith('//')) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

// GET /api/profile/me — Get the authenticated developer's own profile
router.get('/me', authenticateToken, requireRole('dev'), (req, res) => {
  const profile = db.prepare(`
    SELECT dp.*, u.name, u.email 
    FROM developer_profiles dp
    JOIN users u ON u.id = dp.user_id
    WHERE dp.user_id = ?
  `).get(req.user.id);

  if (!profile) {
    // Return empty profile template if none exists yet
    const user = db.prepare('SELECT id, name, email FROM users WHERE id = ?').get(req.user.id);
    return res.json({
      profile: {
        user_id: req.user.id,
        name: user?.name || '',
        email: user?.email || '',
        headline: '',
        bio: '',
        skills: '[]',
        hourly_rate: '',
        availability: 'available',
        github_url: '',
        portfolio_url: '',
        contact_email: user?.email || '',
        avatar_url: '/dev-avatar.png',
        updated_at: null
      }
    });
  }

  res.json({ profile });
});

// PUT /api/profile/me — Create or update the authenticated developer's profile
router.put('/me', authenticateToken, requireRole('dev'), (req, res) => {
  const { headline, bio, skills, hourly_rate, availability, github_url, portfolio_url, contact_email, avatar_url } = req.body;

  // Validate availability
  if (availability && !['available', 'busy', 'unavailable'].includes(availability)) {
    return res.status(400).json({ error: 'Availability must be "available", "busy", or "unavailable"' });
  }

  // Validate skills is an array
  let skillsJson = '[]';
  if (skills) {
    if (!Array.isArray(skills)) {
      return res.status(400).json({ error: 'Skills must be an array of strings' });
    }
    skillsJson = JSON.stringify(skills);
  }

  if (!isSafeUrl(github_url) || !isSafeUrl(portfolio_url) || !isSafeUrl(avatar_url)) {
    return res.status(400).json({ error: 'URLs must start with http://, https://, or /' });
  }

  // Upsert profile
  db.prepare(`
    INSERT INTO developer_profiles (user_id, headline, bio, skills, hourly_rate, availability, github_url, portfolio_url, contact_email, avatar_url, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(user_id) DO UPDATE SET
      headline = excluded.headline,
      bio = excluded.bio,
      skills = excluded.skills,
      hourly_rate = excluded.hourly_rate,
      availability = excluded.availability,
      github_url = excluded.github_url,
      portfolio_url = excluded.portfolio_url,
      contact_email = excluded.contact_email,
      avatar_url = excluded.avatar_url,
      updated_at = CURRENT_TIMESTAMP
  `).run(
    req.user.id,
    headline || '',
    bio || '',
    skillsJson,
    hourly_rate || '',
    availability || 'available',
    github_url || '',
    portfolio_url || '',
    contact_email || '',
    avatar_url || '/dev-avatar.png'
  );

  // Return the updated profile
  const profile = db.prepare(`
    SELECT dp.*, u.name, u.email 
    FROM developer_profiles dp
    JOIN users u ON u.id = dp.user_id
    WHERE dp.user_id = ?
  `).get(req.user.id);

  res.json({ profile });
});

// GET /api/profile/:userId — Get a developer's public profile by user ID
router.get('/:userId', authenticateToken, (req, res) => {
  const userId = parseInt(req.params.userId, 10);
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({ error: 'Invalid user ID' });
  }

  // Only allow viewing developer profiles
  const targetUser = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(userId);
  if (!targetUser) {
    return res.status(404).json({ error: 'User not found' });
  }
  if (targetUser.role !== 'dev') {
    return res.status(400).json({ error: 'Profile is only available for developers' });
  }

  const profile = db.prepare(`
    SELECT dp.*, u.name, u.email 
    FROM developer_profiles dp
    JOIN users u ON u.id = dp.user_id
    WHERE dp.user_id = ?
  `).get(userId);

  if (!profile) {
    // Return minimal profile with user info
    return res.json({
      profile: {
        user_id: userId,
        name: targetUser.name,
        email: targetUser.email,
        headline: '',
        bio: '',
        skills: '[]',
        hourly_rate: '',
        availability: 'available',
        github_url: '',
        portfolio_url: '',
        contact_email: targetUser.email,
        avatar_url: '/dev-avatar.png',
        updated_at: null
      }
    });
  }

  res.json({ profile });
});

export default router;
